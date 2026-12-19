/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的共享上下文：主 connect 建好、各部件组共读的状态与辅助，以及几组共用的列宽与量行纯函数。

import type { Direction, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { CollectionVirtualizer } from '../virtualizer'
import type { MeasuredRow } from './table.drag'
import type {
  TableCellHint,
  TableColumn,
  TableColumnBase,
  TableFilterValue,
  TableHeaderCell,
  TablePressedKey,
  TableRowReorderReason,
  TableSchema,
  TableScrollEdges,
  TableSelectionMode,
  TableSelectionState,
  TableSortDescriptor,
  TableTranslations,
  TableVisibleRow,
} from './table.types'
import { ITEM_VALUE_ATTR } from '@xihan-ui/core'

/** 合并区的起点：跨几行几列、起点所在的行号与列 id。 */
export interface SpanOrigin { rowSpan: number, colSpan: number, rowIndex: number, columnId: string }
/** 被合并掉的格子：归哪个起点、是不是下面行里留下的占位、合并区的宽度与最左那一列。 */
export interface SpanCover { origin: string, spacer: boolean, colSpan: number, columnIndex: number }

/**
 * 各部件组共读的上下文，由 connectTable 在每次求值时建一份。
 *
 * 成员与 connectTable 里的同名派生值一一对应，含义见那里的说明；部件组只读不写，
 * 也不再从 service 另行推导，同一次求值里各组看到的是同一份事实。
 */
export interface TableConnectContext<T extends PropTypes> {
  // service 与适配器给的规范化函数
  service: Service<TableSchema>
  normalize: NormalizeProps<T>
  context: Service<TableSchema>['context']
  prop: Service<TableSchema>['prop']
  send: Service<TableSchema>['send']
  label: TableTranslations
  ids: Readonly<Record<'caption', string>>

  // 列、表头与列号
  columns: TableColumn[]
  filterValue: TableFilterValue
  headerRowCount: number
  headerCells: Map<string, TableHeaderCell>
  headerCellFirst: Map<string, TableHeaderCell>
  columnIndex: Map<string, number>
  columnOf: (value: string) => TableColumnBase | undefined
  numericWidth: (id: string, def: TableColumnBase | undefined) => number | null
  hasWidthOverride: (id: string) => boolean
  basisWidth: (def: TableColumnBase | undefined) => string | number | undefined
  spanColumnsStyle: (startIndex: number, colSpan: number) => Record<string, unknown>
  sortDirection: (value: string) => 'asc' | 'desc' | null
  sortPriority: (value: string) => number
  toggleSortOf: (value: string, append: boolean) => void

  // 冻结列与横向滚动
  frozenStyle: Record<string, string>
  scrollEdges: TableScrollEdges
  stickyAttrs: (def: TableColumnBase | undefined) => Record<string, unknown>

  // 行、层级与行号
  sort: TableSortDescriptor[]
  visibleRows: TableVisibleRow[]
  dataRows: TableVisibleRow[]
  nested: boolean
  hierarchical: boolean
  parentRows: Set<string>
  metaIndex: Map<string, TableVisibleRow>
  dataRowIndex: Map<string, number>
  detailRowIndex: Map<string, number>
  rowPosition: Map<string, number>
  rowSetSize: number
  rowCount: number
  footerRowCount: number
  metaOf: (value: string) => TableVisibleRow | undefined
  isRowHeader: (def: TableColumnBase | undefined, rowId: string | undefined, footer: boolean) => boolean
  isRowDisabled: (value: string) => boolean
  rowState: (value: string) => Record<string, string | undefined>
  detailId: (value: string) => string

  // 单元格合并、纵向合并格的高度与截断提示
  spanKey: (rowId: string, columnId: string) => string
  spanOrigins: Map<string, SpanOrigin>
  spanCovers: Map<string, SpanCover>
  spanRelays: Map<string, SpanOrigin>
  footerSpanRow: (level: number) => string
  rowSpanStyle: (startRowIndex: number, rowSpan: number) => Record<string, string>
  cellHint: TableCellHint | null

  // 选择
  mode: TableSelectionMode
  selectionState: TableSelectionState
  canSelectAll: boolean
  isSelected: (value: string) => boolean
  isIndeterminate: (value: string) => boolean

  // 列设置区
  settingDefs: Map<string, TableColumnBase>
  hiddenColumns: Set<string>
  canToggleColumn: (id: string) => boolean

  // 拖动换位
  draggableColumns: string[]
  draggingColumn: string | null
  dropSide: (id: string) => 'before' | 'after' | undefined
  rowReorderable: boolean
  draggingRow: string | null
  rowBlocked: TableRowReorderReason | null
  rowDropSide: (id: string) => 'before' | 'after' | 'inside' | undefined

  // 焦点与导航
  loop: boolean
  cellMode: boolean
  dir: Direction
  focusedRow: string | null
  focusedColumn: string | null
  anchor: string | null
  virtualizer: CollectionVirtualizer | undefined
  focusValue: (el: HTMLElement | null) => void
  focusOwnerRow: (el: HTMLElement) => void

  // 表格级状态
  loading: boolean
  stickyHeader: boolean
  stickyFooter: boolean
  isEmpty: boolean
  showLoading: boolean
  showEmpty: boolean

  // 按压通道与确认键
  press: (key: TablePressedKey, disabled: boolean) => PressHandlers & { 'data-pressed': '' | undefined }
  isCommitKey: (event: KeyboardEvent) => boolean
}

/** 列宽：数字按 px，字符串原样交给 CSS。 */
function columnSize(width: string | number | undefined): string | undefined {
  // 没写宽度：交给 CSS 按内容与伸缩定
  if (width == null)
    return undefined
  return typeof width === 'number' ? `${width}px` : width
}

/**
 * 列宽的内联样式。
 *
 * 单元格默认是 `flex: 1 1 auto`，只给一列写死宽度会让其余列重新分配剩余空间——
 * 拖一列、整排跟着动。因此**被用户改过的列要钉死**：flex 不再参与分配，
 * 那一列就只听内联宽度的。
 *
 * 只钉偏好里的列。作者在 `columns` 里写的 `width` 保持原样可伸缩，既有表格不受影响。
 * 作者写的 `minWidth` / `maxWidth` 同时管布局：伸缩分剩余空间时不越过这两条，
 * 三者写成同一个数就是一列定宽。
 */
export function columnSizeStyle(def: TableColumnBase | undefined, pinned: boolean, width: string | number | undefined = def?.width): Record<string, unknown> {
  const style: Record<string, unknown> = {}
  const size = columnSize(width)
  // 有宽度：被用户改过的列钉死不再伸缩，否则只给基准宽度
  if (size)
    Object.assign(style, pinned ? { inlineSize: size, flexGrow: 0, flexShrink: 0 } : { inlineSize: size })
  // 作者写的最小 / 最大宽度同时约束伸缩
  if (def?.minWidth != null)
    style.minInlineSize = `${def.minWidth}px`
  if (def?.maxWidth != null)
    style.maxInlineSize = `${def.maxWidth}px`
  return style
}

/**
 * 合并格（横跨几列的分组表头、横向合并的单元格）的宽度：跨过的各列宽度相加，伸缩系数也相加，
 * 与它下面那几列各自伸缩之后的总宽对得上。有一列没写宽度就只按伸缩系数分，宽度交给内容。
 * 上下限同理：跨过的每一列都写了才相加，有一列没写就不给合并格设这一条。
 */
export function spanSizeStyle(
  defs: readonly (TableColumnBase | undefined)[],
  widthOf: (def: TableColumnBase | undefined) => string | number | undefined,
  pinnedOf: (def: TableColumnBase | undefined) => boolean,
): Record<string, unknown> {
  const sizes = defs.map(def => columnSize(widthOf(def)))
  const grow = defs.reduce((n, def) => n + (pinnedOf(def) ? 0 : 1), 0)
  const style: Record<string, unknown> = { flexGrow: grow, flexShrink: grow }
  // 跨过的每一列都有宽度才相加成 calc；有一列没写就只按伸缩系数分
  if (sizes.every(size => size != null))
    style.inlineSize = sizes.length === 1 ? sizes[0] : `calc(${sizes.join(' + ')})`
  const sum = (pick: (def: TableColumnBase | undefined) => number | undefined): number | undefined => {
    const values = defs.map(pick)
    return values.every(value => value != null) ? values.reduce<number>((total, value) => total + (value ?? 0), 0) : undefined
  }
  const min = sum(def => def?.minWidth)
  const max = sum(def => def?.maxWidth)
  // 上下限同理：跨过的每一列都写了才给
  if (min != null)
    style.minInlineSize = `${min}px`
  if (max != null)
    style.maxInlineSize = `${max}px`
  return style
}

/**
 * 量出可见行此刻的纵向位置。事件处理器里碰 DOM 是允许的，渲染期才不许。
 *
 * 数据行与详情行一起量，并块归 rowGroupRects：不并的话拖过展开着的行时落点会来回跳。
 * 收起的详情行带 data-state=closed，跳过——它不占版面，量出来是一条零高的假行。
 */
export function measureRowGroups(body: HTMLElement): MeasuredRow[] {
  const out: MeasuredRow[] = []
  // 量每个数据行与详情行此刻的纵向位置
  for (const node of body.querySelectorAll<HTMLElement>(
    '[data-scope="table"][data-part="row"],[data-scope="table"][data-part="expanded-row"]',
  )) {
    // 只认直接归这个表体的行：详情行里可以嵌另一张完整的表，
    // 把它的行也量进来会让行数对不上，整张外层表被误判成「只渲了一段」
    if (node.parentElement?.closest('[data-scope="table"][data-part="body"]') !== body)
      continue
    // 收起的那一枝连同里面的一切都不占版面。查祖先而不是只看自己：
    // 收起态落在详情行上时，写在它里面的行自己并不带这个状态。
    // 作者自己给行加的 hidden 一并跳过
    if (node.closest('[hidden]') || node.closest('[data-scope="table"][data-part="expanded-row"][data-state="closed"]'))
      continue
    const rect = node.getBoundingClientRect()
    out.push({
      value: node.getAttribute(ITEM_VALUE_ATTR) ?? '',
      kind: node.getAttribute('data-part') === 'row' ? 'data' : 'expanded',
      start: rect.top,
      size: rect.height,
    })
  }
  return out
}
