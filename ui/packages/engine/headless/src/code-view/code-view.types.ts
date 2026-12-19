/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CodeToken, HighlighterPort, MachineSchema, PropTypes, Size } from '@xihan-ui/core'

/** 语言未知时的取值。 */
export const CODE_VIEW_FALLBACK_LANG = 'plaintext'

/** 行号槽宽度按位数分档，超过该位数一律按它计算。 */
export const CODE_VIEW_MAX_DIGITS = 7

/** parseLineRanges 一次最多展开的行号数，防止一个写错的区间导致整页计算过载。 */
export const CODE_VIEW_MAX_HIGHLIGHT_LINES = 10_000

/** 切分后的一行。 */
export interface CodeLine {
  /**
   * 该行的完整文本，不含结尾换行：逐行块级元素时浏览器在块边界本身补一个换行，
   * 文本中再保留一个会使框选复制得到双倍空行。
   * 无损契约：`lines.map(l => l.text).join('\n') === code`。
   */
  readonly text: string
  /** 该行被切开的记号片段；整段不着色时为空数组，此时按 text 原样渲染。 */
  readonly tokens: readonly CodeToken[]
}

export interface CodeViewClampedChangeDetails {
  clamped: boolean
}

/** 逐行取属性时的声明，index 是 0 基行下标。 */
export interface CodeViewLineProps {
  index: number
}

/**
 * 一个可折叠的语法块，两端都是 0 基行下标：start 是块头那一行（折叠后仍显示），
 * 其下 start + 1 到 end（含）这些行随折叠收起。
 */
export interface CodeViewFoldRegion {
  readonly start: number
  readonly end: number
}

export interface CodeViewFoldedChangeDetails {
  /** 折叠着的块，写块头的行号（受 startLine 影响），升序。 */
  folded: number[]
}

export interface CodeViewSchema extends MachineSchema {
  props: {
    code: string
    /** 围栏语言标注，空白一律落为 plaintext。 */
    lang?: string
    /** 文件名，渲染在 header 中；渲染之后它即为 pre 的可访问名。 */
    fileName?: string
    /**
     * 作者渲染了 file-name 部件时置真，由适配器统计而不是判断 fileName 是否有值。
     * 为假时 pre 用 translations.code 兜底：指向未渲染的 id 会使读屏读空。
     */
    labelled?: boolean
    /** 代码是否已闭合，未闭合时按行数预撑高度且默认不着色。 */
    complete?: boolean
    /** 长行自动换行，默认关闭（长行横向滚动）。 */
    wrap?: boolean
    /** 渲染行号槽。 */
    lineNumbers?: boolean
    /** 首行的行号，默认 1；摘录与 patch 片段需要使用。 */
    startLine?: number
    /** 要高亮的行号，写为 `'3,7-9'` 或行号数组；非法片段丢弃不报错。 */
    highlightLines?: string | readonly number[]
    /** 超过该行数才视为可折叠。 */
    clamp?: number
    /** 折叠态，纯受控：没有 defaultClamped，需要非受控时套用 collapsible。 */
    clamped?: boolean
    /**
     * 按缩进找出语法块，块头那一行的行首给一颗折叠钮，默认关闭。
     * 一行之下缩进更深的连续行（夹在中间的空行算在内）是它的块；与语言无关，
     * 花括号语言的收尾括号与块头同缩进，折叠后留在外面。
     */
    blockFolding?: boolean
    /** 折叠着的块，写块头的行号（受 startLine 影响）；受控。不是块头的行号忽略。 */
    folded?: readonly number[]
    /** 非受控时一开始就折叠着的块，写法同 folded。 */
    defaultFolded?: readonly number[]
    /** 语法块的折叠集合变化。 */
    onFoldedChange?: (details: CodeViewFoldedChangeDetails) => void
    /**
     * 着色实现。未提供时为纯文本，提供后也允许返回 null（语言未识别等），同样回退为纯文本。
     * 未闭合的块默认不着色，见 {@link highlightWhileStreaming}。
     */
    highlighter?: HighlighterPort
    /**
     * 块尚未闭合时也着色，默认 false。
     * 默认关闭是因为未闭合代码的词法本身不稳定：引号、括号随时会配对，
     * 每到一个 token 整块变一次色，比不着色更差。
     */
    highlightWhileStreaming?: boolean
    /** 尺寸：sm / md / lg。 */
    size?: Size
    translations?: Partial<CodeViewTranslations>
    /** 折叠态切换的意图回调；clamped 是纯受控的，是否落定由宿主决定。 */
    onClampedChange?: (details: CodeViewClampedChangeDetails) => void
  }
  context: {
    /**
     * 按压通道：折叠条被 Space / Enter 或触屏手指按住期间为 true，fold-trigger 投影 data-pressed。
     * 抬起、失焦、指针取消，或按住途中折叠条因不再可折叠而收起时撤下；与折叠态互相独立。
     */
    pressed: boolean
    /** 用户点开过的语法块，写块头的行号：块里的行从收起变回露出时播入场；挂载时就展开着的块不在其中。 */
    unfolded: number[]
    /** 折叠着的语法块，写块头的行号，升序。 */
    folded: readonly number[]
    /**
     * 行首折叠钮组的 Tab 停靠点：上一次聚焦的那颗钮所在块头的行号。
     * 为 null、或它已不再是可见的块头时，停靠点落在第一颗可见的钮上。
     */
    foldFocus: number | null
  }
  computed: Record<string, never>
  refs: Record<string, never>
  /** 单态：整段收起纯受控、着色与切行都是纯函数；机器承载按压通道与语法块的折叠集合。 */
  state: 'idle'
  event:
    /** 按压通道（shared/press）：折叠条被 Space / Enter 或触屏按住。 */
    | { type: 'PRESS.START' }
    /** 折叠条抬起、失焦或指针取消。 */
    | { type: 'PRESS.END' }
    /** 翻转一个语法块的折叠：line 是块头的行号。 */
    | { type: 'FOLD.TOGGLE', line: number }
    /** 焦点落到某颗行首折叠钮上，记下它作为这组钮的 Tab 停靠点。 */
    | { type: 'FOLD.FOCUS', line: number }
  tag: never
  guard: 'canPress'
  action: 'startPress' | 'endPress' | 'releaseWhenUnfoldable' | 'toggleFold' | 'setFoldFocus'
  effect: never
}

export type CodeViewProps = CodeViewSchema['props']

export interface CodeViewApi<T extends PropTypes = PropTypes> {
  lang: string
  /** 文件名；file-name 部件没写内容时显示它。 */
  fileName: string | undefined
  lineCount: number
  /** 逐行切分后的文本与记号片段。 */
  lines: readonly CodeLine[]
  /** 每行的行号，与 lines 同序。 */
  lineNumberAt: (index: number) => number
  /** 是否渲染行号槽；适配器据此决定是否创建该节点。 */
  lineNumbers: boolean
  /** 折叠可用：提供了正数 clamp 且行数确实超过它。 */
  foldable: boolean
  clamped: boolean
  /** 发出一次折叠意图；与当前态相同时不发。 */
  setClamped: (next: boolean) => void
  /** 按缩进找出的语法块，按块头先后排；blockFolding 关闭时为空。 */
  foldRegions: readonly CodeViewFoldRegion[]
  /** 折叠着的块，写块头的行号，升序；只含当下确实是块头的行号。 */
  folded: readonly number[]
  /** 该行是不是某个语法块的块头；适配器据此决定要不要在行首建折叠钮。 */
  isFoldStart: (index: number) => boolean
  /** 翻转一个语法块的折叠，line 是块头的行号；不是块头时不做事。 */
  toggleFold: (line: number) => void
  getLineFoldTriggerProps: (props: CodeViewLineProps) => T['button']
  getRootProps: () => T['element']
  getHeaderProps: () => T['element']
  getFileNameProps: () => T['element']
  getLangLabelProps: () => T['element']
  getPreProps: () => T['element']
  getCodeProps: () => T['element']
  getLineProps: (props: CodeViewLineProps) => T['element']
  getLineNumberProps: (props: CodeViewLineProps) => T['element']
  getLineContentProps: (props: CodeViewLineProps) => T['element']
  getTokenProps: (token: CodeToken) => T['element']
  getFoldTriggerProps: () => T['button']
}

export interface CodeViewTranslations {
  /** 没有文件名时 pre 的可访问名。 */
  code: string
  /** 展开按钮的可访问名。 */
  expand: string
  /** 收起按钮的可访问名。 */
  collapse: string
  /**
   * 行首折叠钮的可访问名，first / last 是这个块折叠后收起的首末行号；
   * 名字不随开合变，开合由 aria-expanded 表达。
   */
  foldBlock: (first: number, last: number) => string
}

/** 缩进里的一个制表符按几列算。 */
const FOLD_TAB_SIZE = 4

/** 一行的缩进列数；空行与纯空白行返回 -1，它们不开块也不收块。 */
function indentOf(text: string): number {
  let columns = 0
  // 逐字符数前导空白，遇到第一个非空白字符就返回已数到的列数
  for (const char of text) {
    // 空格占一列，Tab 补到下一个 4 列的整数倍
    if (char === ' ')
      columns += 1
    else if (char === '\t')
      columns += FOLD_TAB_SIZE - (columns % FOLD_TAB_SIZE)
    else
      return columns
  }
  return -1
}

/**
 * 按缩进找出可折叠的语法块：一行之下紧接着出现缩进更深的非空行，这一行就是块头，
 * 块延伸到缩进回落到不深于块头之前的最后一个非空行（块尾的空行不算进去）。
 * 单趟完成，块按块头先后排；块之间只会嵌套，不会交错。
 */
export function findCodeViewFoldRegions(texts: readonly string[]): readonly CodeViewFoldRegion[] {
  const regions: CodeViewFoldRegion[] = []
  const open: { start: number, indent: number }[] = []
  let lastFilled = -1
  // 收掉缩进不浅于 indent 的未收块：块尾取最后一个非空行，块头之后没有内容的不成块
  const closeDeeperThan = (indent: number): void => {
    // 栈顶的块缩进不浅于当前行：它到这里结束
    while (open.length > 0 && open[open.length - 1]!.indent >= indent) {
      const head = open.pop()!
      // 块头之后确有内容才记下
      if (lastFilled > head.start)
        regions.push({ start: head.start, end: lastFilled })
    }
  }
  texts.forEach((text, index) => {
    const indent = indentOf(text)
    // 空行与纯空白行：不开块也不收块
    if (indent < 0)
      return
    closeDeeperThan(indent)
    open.push({ start: index, indent })
    lastFilled = index
  })
  closeDeeperThan(0)
  return regions.sort((a, b) => a.start - b.start)
}

/** 按 \n 切分统计代码行数：空串为 1 行，结尾换行多计一行。 */
export function countCodeViewLines(code: string): number {
  return code.split('\n').length
}

/**
 * 折叠是否可用：提供了正数 clamp 且行数确实超过它。
 * connect 与机器的按压守卫共用同一份判据，折叠条是否在场只有一处答案。
 */
export function isCodeViewFoldable(code: string, clamp: number | undefined): boolean {
  // 没给夹行阈值或不是正数：不可折叠
  if (!Number.isFinite(clamp) || clamp! <= 0)
    return false
  return countCodeViewLines(code) > Math.floor(clamp!)
}

/**
 * 把 `'3,7-9'` 这类写法或行号数组归一为升序去重的行号表。
 * 非法片段一律丢弃不报错：一个高亮参数写错不应导致代码无法渲染。
 * 展开总数上限为 {@link CODE_VIEW_MAX_HIGHLIGHT_LINES}。
 */
export function parseLineRanges(spec: string | readonly number[] | undefined): readonly number[] {
  // 没写：没有高亮行
  if (spec === undefined)
    return []

  const out = new Set<number>()
  // 收一个行号：非正整数丢弃；总数到上限返回 false，叫调用方停手
  const take = (n: number): boolean => {
    // 合法行号才收
    if (Number.isInteger(n) && n > 0)
      out.add(n)
    return out.size < CODE_VIEW_MAX_HIGHLIGHT_LINES
  }

  // 行号数组：逐个收，到上限就停
  if (typeof spec !== 'string') {
    // 逐个收
    for (const n of spec) {
      // 到上限：停止
      if (!take(n))
        break
    }
    return [...out].sort((a, b) => a - b)
  }

  // 逗号分隔的片段，如 '3,7-9'
  for (const piece of spec.split(',')) {
    const text = piece.trim()
    // 空片段：跳过
    if (text === '')
      continue
    const range = /^(\d+)-(\d+)$/.exec(text)
    // 不是区间：当单个行号收，不是数字的丢弃
    if (range === null) {
      const single = /^\d+$/.test(text) ? Number(text) : Number.NaN
      // 到上限：停止
      if (!take(single))
        break
      continue
    }
    const from = Number(range[1])
    const to = Number(range[2])
    // 倒着写的区间当没写
    if (from > to)
      continue
    let full = true
    // 展开区间逐个收
    for (let n = from; n <= to; n++) {
      // 到上限：停止展开
      if (!take(n)) {
        full = false
        break
      }
    }
    // 区间没展完就到了上限：后面的片段也不再看
    if (!full)
      break
  }
  return [...out].sort((a, b) => a - b)
}

/**
 * 把整段代码与它的记号流切分为逐行结构。
 *
 * 词法器是单趟不回溯的，一个记号可以横跨多行（未闭合的字符串与块注释即是如此），
 * 因此一个记号一个 span 的渲染方式无法切分出行：行号与高亮行必须在这里计算。
 * 行文本一律取自 `code` 本身，记号流不足时用 plain 片段补齐，无损契约不受着色实现影响。
 */
export function splitCodeLines(code: string, tokens: readonly CodeToken[] = []): readonly CodeLine[] {
  const texts = code.split('\n')
  // 没有着色结果：每行只有纯文本
  if (tokens.length === 0)
    return texts.map(text => ({ text, tokens: [] }))

  let cursor = 0
  let offset = 0

  /** 从记号流上消费 n 个字符；collect 为假时只前进不收集片段，用于消费行尾换行。 */
  const take = (n: number, collect: boolean): { frags: CodeToken[], taken: number } => {
    const frags: CodeToken[] = []
    let taken = 0
    // 消费 n 个字符：一个记号不够就接着取下一个
    while (taken < n && cursor < tokens.length) {
      const token = tokens[cursor]!
      const rest = token.text.length - offset
      const want = n - taken
      // 当前记号剩下的不超过还要的：整段取走，换下一个记号
      if (rest <= want) {
        // 要收集且还有剩余：收下这一段
        if (collect && rest > 0)
          frags.push({ text: token.text.slice(offset), kind: token.kind })
        taken += rest
        cursor++
        offset = 0
      }
      else {
        // 当前记号只取一部分：记下偏移，下一行接着取
        if (collect)
          frags.push({ text: token.text.slice(offset, offset + want), kind: token.kind })
        offset += want
        taken = n
      }
    }
    return { frags, taken }
  }

  const lines: CodeLine[] = []
  // 逐行从记号流上切
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i]!
    const { frags, taken } = take(text.length, true)
    // 记号流不够长：用 plain 片段补齐
    if (taken < text.length)
      frags.push({ text: text.slice(taken), kind: 'plain' })
    lines.push({ text, tokens: frags })
    // 行与行之间的换行符只前进不收集（最后一行后面没有）
    if (i < texts.length - 1)
      take(1, false)
  }
  return lines
}
