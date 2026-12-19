/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RenderContext } from './context'
import type { LinkDef } from './refs'
import type { RenderedBlock, RenderOpts, StreamRenderer, StreamRendererOptions } from './types'
import { blockKind, fenceBody, fenceLang, isFenceClosed, mathBody } from './blocks'
import { unescapeBackslash } from './escape'
import { cheapHash } from './hash'
import { blockDefinitions, normalizeLabel, splitDefinitions } from './refs'
import { renderBlockHtml } from './render'
import { topLevelRanges } from './scan'
import { tolerateTail } from './tail'
import { LIVE_BLOCK_KEY } from './types'

/** 超过这个长度的标签查不到定义，不必收。 */
const MAX_LABEL = 999

/** 一个已冻结的块：渲染结果连同重渲要用的源码。 */
interface FrozenBlock {
  readonly src: string
  block: RenderedBlock
  /** 在这一块里首次出现的脚注标签：重渲时它们的角标仍要带回链找的 id。 */
  readonly firstRefs: ReadonlySet<string>
}

/** 一块渲染所需的共享状态：定义表、扩展开关与脚注编号。 */
type BlockState = Omit<RenderContext, 'inlines'>

/** 只有 code 与 math 两种块带正文原文，其余块的 html 就是全部产出。 */
function blockSource(kind: 'markdown' | 'code' | 'math', src: string): string | undefined {
  // 代码块取围栏正文
  if (kind === 'code')
    return fenceBody(src)
  return kind === 'math' ? mathBody(src) : undefined
}

/**
 * 渲一块。live 为真是还在生长的最后一块：行尾没写完的行内标记先按闭合处理（见 tail.ts），
 * 块的种类与正文原文仍按原文算。
 */
function renderBlock(src: string, state: BlockState, key: string, complete: boolean, live = false): RenderedBlock {
  const kind = blockKind(src)
  const lang = kind === 'code' ? fenceLang(src) : undefined
  const ctx: RenderContext = { ...state, inlines: [] }
  const html = renderBlockHtml(live ? tolerateTail(src) : src, ctx)
  const block: RenderedBlock = { key, kind, html, complete, lang, source: blockSource(kind, src) }
  return ctx.inlines.length === 0 ? block : { ...block, inlines: ctx.inlines }
}

/** 取块正文里每一对方括号的内容，即这块可能拿去查定义表的标签。 */
function refLabels(src: string): ReadonlySet<string> {
  const body = splitDefinitions(src).rest
  const labels = new Set<string>()
  const opens: number[] = []
  // 扫出每一对方括号的内容
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    // 反斜杠转义下一个字符：连同它跳过
    if (ch === '\\') {
      i++
      continue
    }
    // 左方括号入栈
    if (ch === '[') {
      opens.push(i)
      continue
    }
    // 不是右方括号：跳过
    if (ch !== ']')
      continue
    const open = opens.pop()
    // 配成一对且不超长度上限才记下
    if (open !== undefined && i - open - 1 <= MAX_LABEL)
      labels.add(normalizeLabel(unescapeBackslash(body.slice(open + 1, i))))
  }
  return labels
}

/**
 * 流式 Markdown 渲染器。
 *
 * 增量的做法是「冻结前缀」：文本只会往后长，尾部留一块前瞻余量之后，前面的块内容此生不会再变。
 * 每次只解析没冻结的那一截，冻结块直接从缓存里拿——不这么做的话，每来一个 token 就要把
 * 整篇重解析重渲一遍，长回复到后面会肉眼可见地卡。
 *
 * 例外只有引用定义：定义写在引用它的块后面时，冻结块的链接目标会变。这时只把用到那个标签的
 * 冻结块就地重渲一遍，其余的照旧不动。
 *
 * 全文若不是上一轮全文的延长（宿主换了一整段、或者重放了另一条消息），整个缓存连同定义表一起
 * 作废重来。宁可白扔一次缓存，也不能拿另一条消息的块或者链接目标糊在这条上。
 */
export function createStreamRenderer(options: StreamRendererOptions = {}): StreamRenderer {
  const bareLinks = options.bareLinks !== false
  const idPrefix = options.idPrefix ?? 'md-'
  let frozen: FrozenBlock[] = []
  let frozenLineCount = 0
  /** 标签到引用了它的冻结块下标。 */
  let frozenByLabel = new Map<string, number[]>()
  let defs = new Map<string, LinkDef>()
  /** 冻结块里分出去的脚注序号与出过角标的标签；尾段每轮在它们的副本上接着分。 */
  let footnotes = new Map<string, number>()
  let referenced = new Set<string>()
  /** 上一轮的全文与它带的结束标记。 */
  let lastText = ''
  let lastEnded = false
  let disposed = false

  /** 清空所有缓存，回到刚创建的状态。 */
  const reset = (): void => {
    frozen = []
    frozenLineCount = 0
    frozenByLabel = new Map()
    defs = new Map()
    footnotes = new Map()
    referenced = new Set()
  }

  /** 冻结块共用的渲染状态：脚注编号直接记进冻结表。 */
  const frozenState = (): BlockState => ({ defs, bareLinks, idPrefix, footnotes, referenced })

  /**
   * 收下这一轮尾段里的引用定义，返回每个标签在收之前的取值。
   * 同一标签在本轮出现多次时按出现顺序覆盖，记下的是最早那一份。
   */
  const absorbDefs = (sources: readonly string[]): ReadonlyMap<string, LinkDef | undefined> => {
    const before = new Map<string, LinkDef | undefined>()
    // 只收这一轮已定型的块里的定义
    for (const src of sources) {
      // 一个块开头可以连着写好几条定义
      for (const [label, def] of blockDefinitions(src)) {
        // 同一标签本轮第一次出现时，记下收之前的取值
        if (!before.has(label))
          before.set(label, defs.get(label))
        defs.set(label, def)
      }
    }
    return before
  }

  /** 把取值变了的标签所涉及的冻结块就地重渲，key 保持不变。 */
  const refreshFrozen = (before: ReadonlyMap<string, LinkDef | undefined>): void => {
    // 遍历本轮取值有变化的标签
    for (const [label, prev] of before) {
      const targets = frozenByLabel.get(label)
      // 没有冻结块用到这个标签
      if (targets === undefined)
        continue
      const now = defs.get(label)!
      // 取值其实没变：不用重渲
      if (prev !== undefined && prev.dest === now.dest && prev.title === now.title)
        continue
      // 重渲所有用到这个标签的冻结块
      for (const index of targets) {
        const entry = frozen[index]!
        // 这块首次引用的脚注重渲时仍是首次引用，不能因为标签已经记过就丢掉回链 id
        const seen = new Set([...referenced].filter(label => !entry.firstRefs.has(label)))
        entry.block = renderBlock(entry.src, { ...frozenState(), referenced: seen }, entry.block.key, true)
      }
    }
  }

  /** 冻结一个块，并记下它引用到的标签。 */
  const freeze = (src: string): void => {
    const index = frozen.length
    // 登记这块用到的每个标签，以后定义变了好找到它
    for (const label of refLabels(src)) {
      const targets = frozenByLabel.get(label)
      // 这个标签第一次被用到
      if (targets === undefined)
        frozenByLabel.set(label, [index])
      else
        targets.push(index)
    }
    const before = new Set(referenced)
    const block = renderBlock(src, frozenState(), `${index}:${cheapHash(src)}`, true)
    frozen.push({ src, block, firstRefs: new Set([...referenced].filter(label => !before.has(label))) })
  }

  /** 渲染一轮：只解析冻结线之后的尾段，旧块直接取缓存，返回全部块的产出。 */
  const run = (lines: readonly string[], ended: boolean): readonly RenderedBlock[] => {
    const tail = lines.slice(frozenLineCount).join('\n')
    // 尾段没有内容：只返回冻结块
    if (tail.trim() === '')
      return frozen.map(entry => entry.block)

    const ranges = topLevelRanges(tail)
    // 尾段里切不出块：同样只返回冻结块
    if (ranges.length === 0)
      return frozen.map(entry => entry.block)

    // ranges 的行号相对这一轮 tail 的起点，循环里绝不能动这个基准——
    // 边冻边改 frozenLineCount 会让后面几块的切片全部漂位
    const base = frozenLineCount
    const srcAt = (index: number): string => {
      const range = ranges[index]!
      return lines.slice(base + range.startLine, base + range.endLine).join('\n')
    }

    // 先收齐定义再渲染，本轮靠前的块才查得到靠后的定义；还在生长的最后一块不收
    const settledCount = ended ? ranges.length : ranges.length - 1
    const settled: string[] = []
    // 流还没结束时，最后一块还在生长，不算定型
    for (let i = 0; i < settledCount; i++) settled.push(srcAt(i))
    refreshFrozen(absorbDefs(settled))

    // 尾部保留不冻的块数：流中留两块，流结束留一块
    const keep = ended ? 1 : 2
    const freezeCount = Math.max(ranges.length - keep, 0)

    // 后面至少还有两块才冻：定这块边界所依据的那一行必定已经收完。
    // 要冻的块必定在 settled 里，切片不用再拼一遍
    for (let i = 0; i < freezeCount; i++) freeze(settled[i]!)

    // 推进到下一块的起点而不是上一块的终点：中间那些空行得跟着一起冻，
    // 否则下一轮解析会从半空的位置开始，块边界就对不上了
    if (freezeCount > 0)
      frozenLineCount = base + ranges[freezeCount]!.startLine

    // 冻结线之后的块每轮重渲，边界还可能被后续行改写；脚注编号在冻结表的副本上接着分
    const out: RenderedBlock[] = frozen.map(entry => entry.block)
    const state: BlockState = { defs, bareLinks, idPrefix, footnotes: new Map(footnotes), referenced: new Set(referenced) }
    // 冻结线之后的块逐个重渲
    for (let i = freezeCount; i < ranges.length; i++) {
      const src = srcAt(i)
      // 流没结束时的最后一块仍在生长
      const live = i === ranges.length - 1 && !ended
      // 围栏一闭合这块就不会再变了，消费方可以立刻上高亮，不必等整个流结束
      // 已定型的块、或围栏已闭合的代码块都算完整
      const complete = !live || (blockKind(src) === 'code' && isFenceClosed(src))
      out.push(renderBlock(src, state, live ? LIVE_BLOCK_KEY : `${out.length}:${cheapHash(src)}`, complete, live))
    }
    return out
  }

  return {
    // 渲染全文：先判断是不是上一轮的延长，是就复用缓存，不是就清空重来
    render(fullText: string, opts: RenderOpts = {}): readonly RenderedBlock[] {
      // 已销毁：不再产出
      if (disposed)
        return []
      const text = fullText.replace(/\r\n?/g, '\n')
      const ended = opts.ended === true
      // 这一轮不是上一轮的延长，或者上一轮已经收尾而文本又变了，都当成换了一条消息。
      // 没冻结块也没定义时无缓存可作废，跳过这趟前缀比对
      const cached = frozen.length > 0 || defs.size > 0
      // 有缓存但全文不是上一轮的延长，或上一轮已收尾而文本又变了：当成换了一条消息
      if (cached && (!text.startsWith(lastText) || (lastEnded && text !== lastText)))
        reset()
      lastText = text
      lastEnded = ended
      return run(text.split('\n'), ended)
    },

    // 销毁：之后 render 一律返回空，缓存清空
    dispose() {
      disposed = true
      lastText = ''
      lastEnded = false
      reset()
    },
  }
}
