/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MarkdownBlock, MarkdownInlineMount, MarkdownStreamApi, MarkdownStreamProps, MarkdownStreamTranslations } from '@xihan-ui/headless'
import { connectMarkdownStream, markdownBlockHtml, markdownStreamAnatomy, markdownStreamMeta, queryMarkdownInlines, trackMarkdownStreamCaret } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

// 属性缺席翻成 undefined，缺省值由 connect 给出
const BLOCK_SELECTOR = markdownStreamAnatomy.build().block.selector

/**
 * `<xh-markdown-stream>`：Light-DOM 行为宿主，无状态机：wire 时计算 connectMarkdownStream
 * 的产出，接到作者编写的角色节点上，并把块列表铺进 content 角色节点。
 *
 * 块由数据铺设，作者无法编写 N 个节点，因此 content 部件的内容由本元素接管。
 * 逐 key 比对复用：key 未变的块只改内容不重建节点：整表重铺会把已定型的块连同用户
 * 正在拖动的选区一起清除，而稳定 key 正是为了避免这一点。
 *
 * markdown 块铺设已消毒的 html；代码块与公式块只铺设原文，需要交给代码组件或公式引擎时
 * 由作者监听块节点自行接管。
 *
 * 正文里的行内引用与行内公式在 html 里是占位节点（带 data-md-inline），新铺出来一个就派发一次
 * `inline-mount`，detail 给出占位节点、所在块与挂点内容；作者往占位节点里放引用角标或公式引擎的产物。
 * 角标要接到外层 `<xh-citation>` 上时写成 `data-xh-part="trigger"` 并声明 `data-xh-part-owner="citation"`，
 * 外层引用元素即认领它。
 *
 * @fires inline-mount - 新铺出一个行内挂点的占位节点；detail 为 `{ key, element, block, index, inline }`
 * @customElement xh-markdown-stream
 * @attr {'off'|'polite'|'assertive'} announce - 播报档位：off（默认）/ polite / assertive
 * @attr {boolean} streaming - 正文是否仍在增长，只写 data-streaming
 * @attr {boolean} caret - 是否绘制流式光标，缺席时绘制，写 caret="false" 关闭
 * @attr {string} size - 尺寸：sm / md / lg
 * @csspart root - 外壳，承载 data-state / data-streaming；流式时承载 data-caret（光标挂在这里），没有块时承载 data-empty
 * @csspart content - 正文包裹层，内容由本元素铺设
 * @csspart block - 一个顶层块，承载 data-kind / data-live / data-complete
 * @csspart live-region - 视觉隐藏的原子播报区，一段回复完成时朗读一句
 */
export class XhMarkdownStreamElement extends XhElement {
  static override partContract = { anatomy: markdownStreamAnatomy, meta: markdownStreamMeta }

  // 描述符逐个写全，不用对象展开，CEM 分析器的 lit 插件读不了展开元素的名字
  static override properties = {
    streaming: { converter: BOOLEAN_CONVERTER },
    announce: { converter: STRING_CONVERTER },
    caret: { converter: BOOLEAN_CONVERTER },
    size: { converter: STRING_CONVERTER },
    // 数组与对象值走不了 HTML 属性，只作为 property 暴露
    blocks: { attribute: false },
    translations: { attribute: false },
  }

  declare streaming?: boolean
  declare announce?: MarkdownStreamProps['announce']
  declare caret?: boolean
  declare size?: MarkdownStreamProps['size']
  /** 已渲染的块列表，由宿主调用 createStreamRenderer().render() 得到。 */
  declare blocks?: readonly MarkdownBlock[]
  declare translations?: Partial<MarkdownStreamTranslations>

  /** 上一轮铺出来的块节点，按 key 索引。 */
  readonly #nodes = new Map<string, HTMLElement>()
  /** 每个块节点上一轮铺进去的内容。 */
  readonly #painted = new WeakMap<HTMLElement, string>()
  /** 接着流式光标的外壳与释放函数：外壳节点换了就重接。 */
  #caretRoot: HTMLElement | null = null
  #releaseCaret: (() => void) | undefined

  /** 把元素上的 property 整理成连接层的视图属性。 */
  private viewProps(): MarkdownStreamProps {
    return {
      blocks: this.blocks ?? [],
      streaming: this.streaming,
      announce: this.announce,
      caret: this.caret,
      size: this.size,
      translations: this.translations,
    }
  }

  /** 每次刷新：连接 api，写根与内容属性，跟踪流式光标，更新播报区，再铺块。 */
  protected wire(): void {
    const api = connectMarkdownStream(this.configured('markdown-stream', this.viewProps()), wcNormalize)

    this.put('root', api.getRootProps())
    this.put('content', api.getContentProps())

    // 流式光标挂在外壳上，跟着正文贴到最后一个字后面
    const root = this.getPart('root')
    // 外壳节点换了：释放旧光标跟踪，对新节点重建
    if (root !== this.#caretRoot) {
      this.#releaseCaret?.()
      this.#caretRoot = root
      this.#releaseCaret = root ? trackMarkdownStreamCaret(root) : undefined
    }

    const live = this.getPart('live-region')
    // 作者写了播报区：写属性和当前播报文字
    if (live) {
      this.spreader.spread(live, api.getLiveRegionProps())
      live.textContent = api.announcement ?? ''
    }

    this.#paint(api)
  }

  /** 离开文档时释放光标跟踪。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#releaseCaret?.()
    this.#releaseCaret = undefined
    this.#caretRoot = null
  }

  /** 逐 key 比对铺块：key 相同复用节点、只更新内容，key 消失的移除，新 key 追加。 */
  #paint(api: MarkdownStreamApi): void {
    const host = this.getPart('content')
    // 作者没写内容容器：清掉节点缓存，无块可铺
    if (!host) {
      this.#nodes.clear()
      return
    }

    const doc = host.ownerDocument
    const seen = new Set<string>()
    /** 这一轮重铺了 html 的块节点：它们里面的占位节点是新的。 */
    const mounted: HTMLElement[] = []
    let cursor: ChildNode | null = host.firstChild

    // 对每个块：复用同 key 的节点，位置不对才挪，内容变了才重铺
    for (const block of api.blocks) {
      seen.add(block.key)
      let node = this.#nodes.get(block.key)
      // 新出现的块：建节点并登记
      if (!node) {
        node = doc.createElement('div')
        this.#nodes.set(block.key, node)
      }
      // 位置对不上才搬，对得上就原地不动：搬动节点同样会丢选区
      if (cursor !== node)
        host.insertBefore(node, cursor)
      else
        cursor = node.nextSibling

      this.spreader.spread(node, api.getBlockProps({ block }))
      const html = markdownBlockHtml(block)
      // 与上一轮铺的比，而不是与节点此刻的内容比：作者往占位节点里挂了引用角标或公式，
      // 节点内容已经不是铺进去的那份，拿它比会把作者的节点整块冲掉
      const painted = html ?? block.source ?? ''
      // 与上一轮铺的内容相同：不动，保住选区与作者挂进去的节点
      if (this.#painted.get(node) === painted)
        continue
      this.#painted.set(node, painted)
      if (html === undefined) {
        // 代码与公式块没人接管就把原文当正文显示
        node.textContent = painted
        continue
      }
      node.innerHTML = html
      mounted.push(node)
    }

    // 清理已经不在列表里的块节点
    for (const [key, node] of this.#nodes) {
      // 这一块还在：保留
      if (seen.has(key))
        continue
      node.remove()
      this.#nodes.delete(key)
    }

    // 新铺出来的占位节点逐个报给作者，由作者往里挂引用角标或公式引擎的产物。
    // 排到接线之后的微任务里报：作者挂进去的角标常归外层 xh-citation 管，外层此刻可能正在接线、
    // 对这一刻的节点变动充耳不闻，挪到它接完之后才接得住
    if (mounted.length > 0) {
      const fresh = queryMarkdownInlines(host, api.blocks)
        .filter(mount => mounted.includes(mount.element.closest<HTMLElement>(BLOCK_SELECTOR)!))
      queueMicrotask(() => {
        // 对新铺出来的占位节点逐个派发 inline-mount 事件
        for (const mount of fresh) {
          // 节点在微任务排队期间被移走：不再报
          if (mount.element.isConnected)
            emitEvent<MarkdownInlineMount>(this, 'inline-mount', mount)
        }
      })
    }
  }
}
