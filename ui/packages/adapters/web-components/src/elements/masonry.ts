/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MasonryColumns, MasonryProps } from '@xihan-ui/headless'
import { connectMasonry, distributeMasonry, masonryAnatomy, masonryMeta, resolveMasonryColumns } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

/** 断点对象形态的列数，从 MasonryColumns 上取，不在这里另抄一份档位清单。 */
type ColumnsByBreakpoint = Exclude<MasonryColumns, number>

// 属性缺席翻成 undefined，缺省值由 connect 与落格算法决定。

/**
 * 列数写整数即各档同一个列数（`columns="3"`），写 JSON 对象即逐档的列数
 * （`columns='{"base":1,"md":3}'`）。无法解析为对象时视为未写：传入一个不完整的对象，
 * 缺失的档会静默退回默认列数，而作者无法察觉是哪里写错了。
 */
const COLUMNS_CONVERTER = {
  // 列数属性：整数是各档同一个列数，JSON 对象是逐档列数，其余写法视为没写
  fromAttribute: (v: string | null) => {
    // 属性缺席：交给默认列数
    if (v === null)
      return undefined
    // 不是对象写法：按整数列数解析
    if (!v.trimStart().startsWith('{'))
      return Number(v)
    // 对象写法：JSON 解析，解析失败或不是普通对象就当没写
    try {
      const parsed: unknown = JSON.parse(v)
      return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as ColumnsByBreakpoint)
        : undefined
    }
    catch {
      return undefined
    }
  },
}

/**
 * `<xh-masonry>`：Light-DOM 行为宿主，无状态机。作者写一个 root、若干 column 空容器，
 * 以及一批 item；元素测量容器宽度与每一项的高度，计算各项落在第几列，再把项移入对应的列。
 *
 * 列由作者编写，因为元素不生成结构：按最宽档位需要的列数写足 column 节点，
 * 当前档位用不到的列会被收起。项写在 root 中即可，无论位置都会被移入列中，
 * 因此 column 节点必须是空容器，不在其中另放内容。
 *
 * 项的先后取首次见到的顺序：静态标记即作者书写的顺序；运行期新增的项排在末尾，
 * 需要精确插入中间时整块重建这批项。
 *
 * 浏览器没有 ResizeObserver 时只在每次接线时测量，之后不再跟随尺寸变化。
 *
 * @customElement xh-masonry
 * @attr {number|string} columns - 列数，未提供时按三列；写 JSON 对象则逐档提供列数（base / sm / md / lg / xl），按容器自身宽度换档
 * @attr {'xs'|'sm'|'md'|'lg'|'xl'} gap - 列与列、项与项之间的间距档位，逐档对应一个间距令牌
 * @attr {boolean} sequential - 按文档序逐列填充，未提供时最短列优先
 * @csspart root - 排布容器，承载 data-gap / data-sequential
 * @csspart column - 一列，承载 data-index；须是空容器，项由元素移入
 * @csspart item - 一项，承载 data-index（作者书写的原序）与 data-column（落在第几列）
 */
export class XhMasonryElement extends XhElement {
  static override partContract = { anatomy: masonryAnatomy, meta: masonryMeta }

  // 描述符逐个写全，CEM 分析器读不了对象展开
  static override properties = {
    columns: { converter: COLUMNS_CONVERTER },
    gap: { converter: STRING_CONVERTER },
    sequential: { converter: BOOLEAN_CONVERTER },
  }

  declare columns?: MasonryColumns
  declare gap?: MasonryProps['gap']
  declare sequential?: boolean

  /** 每一项首次被看到时的序号，重排后 DOM 序等于列序，原序只剩它认得出来。 */
  private readonly seen = new WeakMap<HTMLElement, number>()
  private nextSeq = 0

  private observer: ResizeObserver | null = null
  /** 当前挂着尺寸观察器的节点，与新一轮比对后才决定要不要重挂。 */
  private observed: readonly HTMLElement[] = []

  /** 连接进文档时建尺寸观察器，尺寸变了就请求重新接线。 */
  override connectedCallback(): void {
    super.connectedCallback()
    const win = this.ownerDocument.defaultView
    // 无布局环境没有 ResizeObserver：只在每次接线那一刻量，之后不跟随尺寸变化
    if (!this.observer && win && typeof win.ResizeObserver === 'function')
      this.observer = new win.ResizeObserver(() => this.requestUpdate())
  }

  /** 离开文档时停掉尺寸观察器并清空观察名单。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.observer?.disconnect()
    this.observer = null
    this.observed = []
  }

  /** 按首次见到的先后排好当前在场的项。 */
  private orderedItems(): HTMLElement[] {
    const items = this.getParts('item')
    // 第一次见到的项记下先后序号，之后顺序以它为准
    for (const el of items) {
      // 新出现的项：分配序号
      if (!this.seen.has(el))
        this.seen.set(el, this.nextSeq++)
    }
    return [...items].sort((a, b) => this.seen.get(a)! - this.seen.get(b)!)
  }

  /** 把项按落格结果搬进各列。位置已经对的节点原地不动，免得每次接线都产生一堆变更记录。 */
  private place(columns: readonly HTMLElement[], items: readonly HTMLElement[], assign: readonly number[]): void {
    const cursors = columns.map(() => 0)
    items.forEach((el, index) => {
      const which = assign[index]
      // 没有落格结果：不搬
      if (which == null)
        return
      const column = columns[which]
      // 对应的列不存在：不搬
      if (!column)
        return
      const at = cursors[which]!
      // 位置不对才搬，对得上就原地不动
      if (column.children[at] !== el)
        column.insertBefore(el, column.children[at] ?? null)
      cursors[which] = at + 1
    })
  }

  /** 把尺寸观察器挂到这一批节点上。节点没变就不重挂：重挂会白白多跑一轮回调。 */
  private observeSizes(nodes: readonly HTMLElement[]): void {
    // 没有观察器（无布局环境）：不观察
    if (!this.observer)
      return
    const changed = nodes.length !== this.observed.length || nodes.some((el, i) => el !== this.observed[i])
    // 节点没变：不重挂
    if (!changed)
      return
    this.observer.disconnect()
    // 容器与每一项都要观察，项高变化才会触发重排
    for (const el of nodes) this.observer.observe(el)
    this.observed = [...nodes]
  }

  /** 每次刷新：按档位算列数、量高度、给各项分配列，把属性写到作者节点上并搬进各列。 */
  protected wire(): void {
    const root = this.getPart('root')
    // 作者没写根部件：无事可做
    if (!root)
      return

    const columnEls = this.getParts('column')
    // 读响应式 property，不回读 DOM 特性
    const api = connectMasonry({
      columns: this.columns,
      gap: this.gap,
      sequential: this.sequential,
    } satisfies MasonryProps, wcNormalize)
    this.spreader.spread(root, api.getRootProps())
    // 作者没写列节点：无处可放，只写根属性
    if (!columnEls.length)
      return

    // 作者写的列数是上限：元素不生成结构，档位要更多列时也只能用手上这几个
    const columnCount = Math.min(
      columnEls.length,
      resolveMasonryColumns(this.columns, root.getBoundingClientRect().width),
    )
    const items = this.orderedItems()
    // 项已经在列里时，搬到另一列不改它的宽度，量到的高度对搬动前后都成立。
    // 头一回接线时项还堆在 root 上，量到的是按内容宽度撑出来的高度；搬进列后尺寸变了，
    // 尺寸观察器会再拉一轮接线，那一轮量到的才是最终版面。
    const heights = items.map(el => el.getBoundingClientRect().height)
    const assign = distributeMasonry(heights, columnCount, this.sequential ?? false)

    this.getParts('column').forEach((el, index) => {
      this.spreader.spread(el, api.getColumnProps({ index }))
      // 当前档位用不上的那几列收起来，否则空列照样等分掉一份宽度
      this.setPartHidden(el, index >= columnCount)
    })
    items.forEach((el, index) => {
      this.spreader.spread(el, api.getItemProps({ index, column: assign[index]! }))
    })

    this.place(columnEls.slice(0, columnCount), items, assign)
    this.observeSizes([root, ...items])
  }
}
