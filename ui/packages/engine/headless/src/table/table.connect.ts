/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 table 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { MeasuredRow } from './table.drag'
import type { TableApi, TableColumn, TableColumnBase, TableColumnSetting, TableHeaderCell, TablePressedKey, TableSchema, TableVisibleRow } from './table.types'
import {
  cascadeState,
  contains,
  createPressTracker,
  dataAttr,
  focusItem,
  focusSafely,
  getTabbables,
  isComposingEvent,
  isDev,
  isItemDisabled,
  ITEM_VALUE_ATTR,
  itemQuerySelector,
  itemValue,
  navigateItems,
  navIntentFromKey,
  queryItems,
  warn,
} from '@xihan-ui/core'
import { TABLE_EN_US } from '../locale/en-US'
import { pageForResize } from '../pagination/pagination.range'
import { flatMoveIntentFromKey } from '../shared/drag'
import { isEditableTarget } from '../shared/editable-target'
import { resolveTranslations } from '../shared/translations'
import { assertCollectionVirtualizer, virtualCollectionTarget } from '../shared/virtual-collection'
import { VISUALLY_HIDDEN_STYLE } from '../shared/visually-hidden'
import { tableAnatomy, tableRowQuery } from './table.anatomy'
import { buildTableHeaderRows, orderColumnIds, resolveTableColumns, tableColumnAncestors, tableLeafColumns } from './table.columns'
import { columnDragRects, columnMoveCommand, columnMoveIntentFromKey, draggableColumnIds, rowGroupRects, rowReorderReason, tableRowMoveCommand, treeRowIntentFromKey } from './table.drag'
import { TABLE_COLUMN_LARGE_STEP, TABLE_COLUMN_MIN_WIDTH, TABLE_COLUMN_STEP, tableCascades, tableSelectionMode } from './table.machine'
import { TABLE_DEFAULT_PAGE_SIZE, tableCellText, tableDataViewOf } from './table.pipeline'
import {
  expandableTableRows,
  flattenTableRows,
  tableCascadeRoots,
  tableCascadeSelectableLeaves,
  tableRowSelected,
  tableSelectableRowIds,
  tableSelectionIds,
  tableSelectionState,
} from './table.rows'
import { tableSortDirectionOf, tableSortIndexOf } from './table.sort'

const parts = tableAnatomy.build()

/** 列宽：数字按 px，字符串原样交给 CSS。 */
function columnSize(width: string | number | undefined): string | undefined {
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
function columnSizeStyle(def: TableColumnBase | undefined, pinned: boolean, width: string | number | undefined = def?.width): Record<string, unknown> {
  const style: Record<string, unknown> = {}
  const size = columnSize(width)
  if (size)
    Object.assign(style, pinned ? { inlineSize: size, flexGrow: 0, flexShrink: 0 } : { inlineSize: size })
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
function spanSizeStyle(
  defs: readonly (TableColumnBase | undefined)[],
  widthOf: (def: TableColumnBase | undefined) => string | number | undefined,
  pinnedOf: (def: TableColumnBase | undefined) => boolean,
): Record<string, unknown> {
  const sizes = defs.map(def => columnSize(widthOf(def)))
  const grow = defs.reduce((n, def) => n + (pinnedOf(def) ? 0 : 1), 0)
  const style: Record<string, unknown> = { flexGrow: grow, flexShrink: grow }
  if (sizes.every(size => size != null))
    style.inlineSize = sizes.length === 1 ? sizes[0] : `calc(${sizes.join(' + ')})`
  const sum = (pick: (def: TableColumnBase | undefined) => number | undefined): number | undefined => {
    const values = defs.map(pick)
    return values.every(value => value != null) ? values.reduce<number>((total, value) => total + (value ?? 0), 0) : undefined
  }
  const min = sum(def => def?.minWidth)
  const max = sum(def => def?.maxWidth)
  if (min != null)
    style.minInlineSize = `${min}px`
  if (max != null)
    style.maxInlineSize = `${max}px`
  return style
}

/**
 * 量出这一行里全部列此刻的宽度。
 *
 * 从表头格往上找到它所在的那一行再往下查，而不是从 root 查：详情行与脚注行里也有格子，
 * 以行为界才只拿到列标题这一排。
 */
function measureColumns(header: HTMLElement): Record<string, number> {
  const row = header.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? header.parentElement
  const out: Record<string, number> = {}
  if (!row)
    return out
  for (const el of row.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="column-header"]')) {
    const id = el.getAttribute(ITEM_VALUE_ATTR)
    if (id)
      out[id] = el.getBoundingClientRect().width
  }
  return out
}

/**
 * 量出可见行此刻的纵向位置。事件处理器里碰 DOM 是允许的，渲染期才不许。
 *
 * 数据行与详情行一起量，并块归 rowGroupRects：不并的话拖过展开着的行时落点会来回跳。
 * 收起的详情行带 data-state=closed，跳过——它不占版面，量出来是一条零高的假行。
 */
function measureRowGroups(body: HTMLElement): MeasuredRow[] {
  const out: MeasuredRow[] = []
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

/** 这一列眼下的 px 宽度。偏好里的覆盖优先，两者都不是数字就返回 null。 */
function columnNumericWidth(
  override: string | number | undefined,
  defWidth: string | number | undefined,
): number | null {
  const raw = override ?? defWidth
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}

/** 改宽把手上的方向键：往行尾侧推是加宽。rtl 下左右两键对调，语义恒是「加宽 / 收窄」。 */
function resizeStepFromKey(key: string, rtl: boolean): number | null {
  if (key === 'ArrowRight')
    return rtl ? -1 : 1
  if (key === 'ArrowLeft')
    return rtl ? 1 : -1
  return null
}

/** 数据驱动模式下没写宽度的数据列与序号列的伸缩基准，见 connectTable 里的 basisWidth。 */
const TABLE_DATA_COLUMN_BASIS = '8rem'
const TABLE_INDEX_COLUMN_BASIS = '4rem'

/** 压线判定的容差（px），与文本截断同一个数：滚动宽度与可视宽度各自取整，恰好放得下的一行会差出 1 来。 */
const TRUNCATE_EDGE_TOLERANCE = 1

/**
 * 截断格子此刻的全文：真被裁掉了才给，连续空白压成一个空格（原生提示照 HTML 的排版规则念）；没被裁掉或没有字时为 null。
 * 只在指针移进来那一下的事件处理里量一次，不挂观察器：一张表几百格各盯一份尺寸不值当。
 */
function truncatedText(el: HTMLElement): string | null {
  if (el.scrollWidth <= el.clientWidth + TRUNCATE_EDGE_TOLERANCE)
    return null
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  return text || null
}

/** 表体用自滚视口的提醒只发一次。 */
let viewportScrollWarned = false

export function connectTable<T extends PropTypes>(
  service: Service<TableSchema>,
  normalize: NormalizeProps<T>,
): TableApi<T> {
  const { context, prop, send, scope } = service
  // 分组列只在表头占格：生效列、列号、列偏好与设置区都只认叶子列
  const authorTree = prop('columns') ?? []
  const authorColumns = tableLeafColumns(authorTree)
  // 数据驱动模式：当前页的行由 data 推出，排序、筛选与切页都在数据管线里算好了，之后的一切照手写结构的路子走
  const dataView = tableDataViewOf(service)
  const rows = dataView?.rows ?? prop('rows') ?? []
  const filterValue = context.get('filterValue')
  // 前缀列插在最前面并占住列号：不占的话右侧所有列的 aria-colindex 会整体串位。
  // 数据列按列偏好排过序、藏过、覆盖过宽与冻结
  const columnPreference = context.get('columnPreference')
  const columns: TableColumn[] = resolveTableColumns(
    authorColumns,
    prop('prefixColumns') ?? [],
    columnPreference,
  )
  // 表头逐层排好：没有分组时只有一行
  const headerRows = buildTableHeaderRows(columns, tableColumnAncestors(authorTree))
  const headerRowCount = headerRows.length
  const headerCells = new Map<string, TableHeaderCell>()
  const headerCellFirst = new Map<string, TableHeaderCell>()
  for (const cell of headerRows.flat()) {
    const key = `${cell.id}\u0000${cell.level}`
    if (!headerCells.has(key))
      headerCells.set(key, cell)
    // 省略 level 时：叶子列取它起始的那一格，分组取它出现的第一处
    if (!cell.covered && !headerCellFirst.has(cell.id))
      headerCellFirst.set(cell.id, cell)
  }
  const layout = context.get('layout')
  const sort = context.get('sort')
  const selection = context.get('selection')
  const expandedValue = context.get('expandedValue')
  const focusedRow = context.get('focusedRow')
  const focusedColumn = context.get('focusedColumn')
  // 单元格级导航：格子也是焦点落点，锚点是一行或一格
  const navigation = prop('navigation') === 'cell' ? 'cell' : 'row'
  const cellMode = navigation === 'cell'
  const mode = tableSelectionMode(prop('selectionMode'))
  const loading = !!prop('loading')
  const stickyHeader = !!prop('stickyHeader')
  const stickyFooter = !!prop('stickyFooter')
  const footerRowCount = Math.max(0, Math.trunc(prop('footerRows') ?? 0) || 0)
  const dir = prop('dir') ?? 'ltr'
  const numericWidth = (id: string, def: TableColumnBase | undefined): number | null =>
    columnNumericWidth(context.get('columnPreference').widths?.[id], def?.width)
  /** 这一列的宽度是不是用户改出来的。 */
  const hasWidthOverride = (id: string): boolean => context.get('columnPreference').widths?.[id] != null
  const label = resolveTranslations(TABLE_EN_US, prop('translations'))
  // 可拖的那一段列。谁能拖、落点算在谁身上、键盘能挪到哪儿，三处同一份口径
  const draggableColumns = draggableColumnIds(columns)
  const draggingColumn = context.get('draggingColumn')
  const dropTarget = context.get('dropTarget')
  /** 这一列此刻是不是落点，是的话落在它的哪一侧。 */
  const dropSide = (id: string): 'before' | 'after' | undefined =>
    draggingColumn != null && dropTarget?.targetValue === id && dropTarget.position !== 'inside'
      ? dropTarget.position
      : undefined
  // 表格不回绕：上键停在首行、下键停在末行
  const loop = prop('loop') ?? false
  const ids = scope.ids('table', 'caption')

  // 声明了 tree，或有行带 parentId，就是树形：子行与详情行是两套互斥的展开语义
  const nested = !!prop('tree') || rows.some(row => row.parentId != null)

  // 摊平与索引都是 (rows, 展开集合) 的纯函数；connect 在 Vue 的 render 期求值，此时 DOM 尚不存在。
  const visibleRows = flattenTableRows(rows, expandedValue)
  const dataRows = visibleRows.filter(row => row.kind === 'data')
  /** 行表头：列标的是函数时按行问，入参是行定义与它在可见数据行里的序号；表尾格子不问、按行表头处理。 */
  const rowDefById = new Map(rows.map(row => [row.id, row]))
  /** 有子行的行：展开的是子行，不产出详情行。父行不存在的子行按根行处理，不算。 */
  const parentRows = new Set(rows.flatMap(row => row.parentId != null && rowDefById.has(row.parentId) ? [row.parentId] : []))
  const dataRowOrder = new Map(dataRows.map((row, index) => [row.id, index]))
  const isRowHeader = (def: TableColumnBase | undefined, rowId: string | undefined, footer: boolean): boolean => {
    const flag = def?.rowHeader
    if (typeof flag !== 'function')
      return !!flag
    if (rowId == null)
      return footer
    const row = rowDefById.get(rowId)
    const index = dataRowOrder.get(rowId)
    return row != null && index != null && flag(row, index)
  }
  const metaIndex = new Map<string, TableVisibleRow>()
  // 行号：表头占了第 1 行，可见序往后顺推。数据行与它的详情行共用 id，分开两张表存
  const dataRowIndex = new Map<string, number>()
  const detailRowIndex = new Map<string, number>()
  for (const row of visibleRows) {
    const index = headerRowCount + row.index + 1
    if (row.kind === 'data') {
      metaIndex.set(row.id, row)
      dataRowIndex.set(row.id, index)
    }
    else {
      detailRowIndex.set(row.id, index)
    }
  }

  // 行能展开出另一行，这正是 treegrid 与 grid 的分界；一行都展不开的表格是平的，仍报 grid。
  // 子行与详情行都算「展得开」
  const hierarchical = rows.some(row => row.expandable) || nested
  // 层级序号：数据行都是第一层，序号按可见的数据行排
  const rowPosition = new Map<string, number>()
  dataRows.forEach((row, i) => rowPosition.set(row.id, i + 1))
  // 树形的大纲编号（1 / 1.1 / 1.2）。平表不填，序号走分页全局序号那一支——
  // 平表的「第几条」应当跨页连续，而大纲编号是页内的层级位置，两者不是一回事
  const rowOutline = new Map<string, string>()
  if (nested) {
    for (const row of dataRows)
      rowOutline.set(row.id, row.outline)
  }
  const rowSetSize = dataRows.length

  // 接了 Virtualizer：方向键按完整行序走，DOM 里只有窗口那一段
  const virtualizer = prop('virtualizer')
  assertCollectionVirtualizer('Table', virtualizer, dataRows.length, true)
  // 表体里的视口自己滚：表头与冻结列落在另一个滚动面上，列宽一溢出就和行错开；只在开发模式提醒一次
  if (isDev() && !viewportScrollWarned && virtualizer?.scrollContainer === 'viewport') {
    viewportScrollWarned = true
    console.warn('[xh:table] 表体的虚拟滚动由视口自己滚，横向溢出、冻结列与吸顶表头会和行错开。给 Virtualizer 写 scrollContainer="ancestor"，让表格根节点自己滚')
  }

  const rowReorderable = !!prop('rowReorderable')
  const draggingRow = context.get('draggingRow')
  /**
   * 行拖不动的原因。排序与树形在渲染期就知道；虚拟滚动要按下量过才知道，
   * 那一条由机器在按下失败时记下来。
   */
  const rowBlocked = rowReorderable
    // 判据是 nested（有行声明了 parentId）而不是 hierarchical——后者把「有可展开的行」
    // 也算进去了，而展开出的详情行是跟着数据行一起搬的，不妨碍换位
    // cell 初值是 undefined，这里连同收成 null：api 上写的是 | null
    ? (rowReorderReason(sort.length) ?? (virtualizer ? 'virtualized' : null) ?? context.get('rowReorderBlocked') ?? null)
    : null
  /**
   * 这一行此刻是不是落点，落在它的哪一档。
   * 前后两档是插到这一行的上下沿，inside 是落进这一行里面、认它当父。
   */
  const rowDropSide = (id: string): 'before' | 'after' | 'inside' | undefined =>
    draggingRow != null && dropTarget?.targetValue === id ? dropTarget.position : undefined

  const columnIndex = new Map<string, number>()
  const columnIndexDefs = new Map<string, TableColumnBase>()
  columns.forEach((column, i) => {
    // 列 id 重复时以先出现的为准，取列号是确定的
    if (columnIndexDefs.has(column.id))
      return
    columnIndexDefs.set(column.id, column)
    columnIndex.set(column.id, i + 1)
  })

  /**
   * 这一行显示什么序号。
   *
   * 平表用分页全局序号，翻到第二页不会又从 1 开始；page / pageSize 都不给时
   * 退回可见序。树形的大纲编号另行接管（见 rowOutline）。数据驱动模式开了分页时按夹好的页码与生效的每页条数算。
   */
  const paginated = !!dataView && !!prop('pagination')
  const remote = !!dataView && !!prop('remote')
  const pageNo = paginated ? dataView.page : Math.max(1, Math.trunc(prop('page') ?? 1))
  const perPage = paginated ? dataView.pageSize : Math.max(0, Math.trunc(prop('pageSize') ?? 0))
  const pageSizeOptions = paginated ? (prop('pageSizeOptions') ?? null) : null
  const cellHint = context.get('cellHint')
  const rowNumber = (rowId: string): string => {
    const outline = rowOutline.get(rowId)
    if (outline)
      return outline
    const seq = rowPosition.get(rowId)
    if (seq == null)
      return ''
    return String((pageNo - 1) * perPage + seq)
  }

  const selectableIds = tableSelectableRowIds(rows)
  // 级联：父行勾没勾、半没半选由它的子孙算出来，对外值只是收敛后的那一份
  const cascaded = tableCascades(prop('cascade'), mode, rows)
    ? cascadeState(tableCascadeRoots(rows), tableSelectionIds(selection, selectableIds))
    : null
  // 级联下全选的基数是够得着的叶行：禁用子树冻结着，它的父行永远勾不满
  const selectionState = cascaded
    ? tableSelectionState([...cascaded.checked], tableCascadeSelectableLeaves(rows))
    : tableSelectionState(selection, selectableIds)
  // 全选把手只在复选下生效
  const canSelectAll = mode === 'multiple'
  const isEmpty = prop('empty') ?? dataRows.length === 0
  // 两个状态节点常挂且互斥，只在表体为空时显形
  const showLoading = loading && isEmpty
  const showEmpty = !loading && isEmpty
  const rowCount = headerRowCount + visibleRows.length + footerRowCount

  const metaOf = (value: string): TableVisibleRow | undefined => metaIndex.get(value)
  const columnOf = (value: string): TableColumnBase | undefined => columnIndexDefs.get(value)

  // 吸附列：同侧多列时按列宽累加偏移。行首侧从左往右加、行尾侧从右往左加；
  // 宽度不是数字的列取挂载后实测的列头宽度，还没量到时那一侧从这列起暂时退回贴边（偏移留空，皮肤按 0 处理）
  const insetWidth = (def: TableColumnBase): number | undefined =>
    typeof def.width === 'number' ? def.width : layout.columnWidths[def.id]
  const stickySideOf = (def: TableColumnBase | undefined): 'start' | 'end' | undefined =>
    def?.sticky === true ? 'start' : def?.sticky === 'start' || def?.sticky === 'end' ? def.sticky : undefined
  const stickyInset = new Map<string, number>()
  // 两侧冻结列的总宽：滚动容器按它留出滚动内距，滚进来的格子落在冻结列之外；有一列宽度还没量到时那一侧先不留
  let frozenStart: number | null = 0
  let frozenEnd: number | null = 0
  {
    let acc: number | null = 0
    for (const def of columns) {
      if (stickySideOf(def) !== 'start')
        continue
      if (acc != null)
        stickyInset.set(def.id, acc)
      acc = acc != null && insetWidth(def) != null ? acc + insetWidth(def)! : null
    }
    frozenStart = acc
    acc = 0
    for (let i = columns.length - 1; i >= 0; i--) {
      const def = columns[i]!
      if (stickySideOf(def) !== 'end')
        continue
      if (acc != null)
        stickyInset.set(def.id, acc)
      acc = acc != null && insetWidth(def) != null ? acc + insetWidth(def)! : null
    }
    frozenEnd = acc
  }
  const frozenStyle: Record<string, string> = {
    ...(frozenStart ? { '--xh-_table-frozen-start': `${frozenStart}px` } : {}),
    ...(frozenEnd ? { '--xh-_table-frozen-end': `${frozenEnd}px` } : {}),
  }
  // 紧挨滚动区的那两列：行首一侧最靠后的冻结列、行尾一侧最靠前的冻结列。边界提示只画在它们身上
  const frozenEdges = new Set<string>()
  {
    const startEdge = columns.filter(def => stickySideOf(def) === 'start').at(-1)
    const endEdge = columns.find(def => stickySideOf(def) === 'end')
    if (startEdge)
      frozenEdges.add(startEdge.id)
    if (endEdge)
      frozenEdges.add(endEdge.id)
  }
  const scrollEdges = context.get('scrollEdges')
  const stickyAttrs = (def: TableColumnBase | undefined): Record<string, unknown> => {
    const side = stickySideOf(def)
    if (!side)
      return { 'data-frozen': undefined }
    const inset = def ? stickyInset.get(def.id) : undefined
    return {
      'data-frozen': side,
      'data-frozen-edge': dataAttr(!!def && frozenEdges.has(def.id)),
      ...(inset != null && inset > 0 ? { style: { '--xh-table-sticky-inset': `${inset}px` } } : {}),
    }
  }
  /**
   * 单元格合并：逐格问 cellSpan，记下起点的跨度与被合并掉的格子。
   * 合并只在可见数据行之间，遇到展开的详情行截断；横向不越过最后一列。
   * 被合并掉的格子分两种：与起点同一行的（横向跨过的）不渲染，下面行里的在合并区最左那一列留占位，
   * 占位带着合并区的宽度，其余列同样不渲染。
   */
  interface SpanOrigin { rowSpan: number, colSpan: number, rowIndex: number, columnId: string }
  interface SpanCover { origin: string, spacer: boolean, colSpan: number, columnIndex: number }
  const spanKey = (rowId: string, columnId: string): string => `${rowId}\u0000${columnId}`
  const spanOrigins = new Map<string, SpanOrigin>()
  const spanCovers = new Map<string, SpanCover>()
  const cellSpan = prop('cellSpan')
  if (cellSpan) {
    // 数据行在可见序列里的位置；中间夹了详情行的两行不算相邻
    const runs: TableVisibleRow[][] = []
    let run: TableVisibleRow[] = []
    for (const row of visibleRows) {
      if (row.kind === 'data') {
        run.push(row)
      }
      else if (run.length) {
        runs.push(run)
        run = []
      }
    }
    if (run.length)
      runs.push(run)
    let dataIndex = 0
    for (const segment of runs) {
      segment.forEach((row, r) => {
        const rowDef = rowDefById.get(row.id)
        const index = dataIndex + r
        columns.forEach((column, c) => {
          const key = spanKey(row.id, column.id)
          if (spanCovers.has(key) || !rowDef)
            return
          const span = cellSpan({ row: rowDef, rowIndex: index, column, columnIndex: c })
          const rowSpan = Math.max(1, Math.min(Math.trunc(span?.rowSpan ?? 1) || 1, segment.length - r))
          const colSpan = Math.max(1, Math.min(Math.trunc(span?.colSpan ?? 1) || 1, columns.length - c))
          if (rowSpan === 1 && colSpan === 1)
            return
          spanOrigins.set(key, { rowSpan, colSpan, rowIndex: dataRowIndex.get(row.id) ?? 0, columnId: column.id })
          for (let dr = 0; dr < rowSpan; dr++) {
            for (let dc = 0; dc < colSpan; dc++) {
              if (dr === 0 && dc === 0)
                continue
              const target = segment[r + dr]!
              const col = columns[c + dc]!
              spanCovers.set(spanKey(target.id, col.id), { origin: key, spacer: dr > 0 && dc === 0, colSpan, columnIndex: c })
            }
          }
        })
      })
      dataIndex += segment.length
    }
  }
  /**
   * 表尾单元格合并：逐格问 footerCellSpan，记法与表体相同，行身份是第几行表尾。
   * 纵向只在表尾行之间，横向不越过最后一列。
   */
  const footerSpanRow = (level: number): string => `\u0001footer:${level}`
  const footerCellSpan = prop('footerCellSpan')
  if (footerCellSpan) {
    for (let level = 1; level <= footerRowCount; level++) {
      columns.forEach((column, c) => {
        const key = spanKey(footerSpanRow(level), column.id)
        if (spanCovers.has(key))
          return
        const span = footerCellSpan({ level, column, columnIndex: c })
        const rowSpan = Math.max(1, Math.min(Math.trunc(span?.rowSpan ?? 1) || 1, footerRowCount - level + 1))
        const colSpan = Math.max(1, Math.min(Math.trunc(span?.colSpan ?? 1) || 1, columns.length - c))
        if (rowSpan === 1 && colSpan === 1)
          return
        spanOrigins.set(key, { rowSpan, colSpan, rowIndex: headerRowCount + visibleRows.length + level, columnId: column.id })
        for (let dr = 0; dr < rowSpan; dr++) {
          for (let dc = 0; dc < colSpan; dc++) {
            if (dr === 0 && dc === 0)
              continue
            spanCovers.set(spanKey(footerSpanRow(level + dr), columns[c + dc]!.id), { origin: key, spacer: dr > 0 && dc === 0, colSpan, columnIndex: c })
          }
        }
      })
    }
  }
  /**
   * 实测过行位之后，只渲了一段行（接了虚拟滚动，或宿主只渲了一页）时：起点行不在 DOM 里的合并区，
   * 由区里第一条在场的行接替起点，跨度是从它往下剩下的行数。还没量过时不接替，全部在场时没有可接替的。
   */
  const renderedRows = layout.rowBoxes
  const spanRelays = new Map<string, SpanOrigin>()
  if (Object.keys(renderedRows).length > 0) {
    const rowIdAt = new Map<number, string>()
    for (const [id, index] of dataRowIndex) rowIdAt.set(index, id)
    for (const origin of spanOrigins.values()) {
      if (origin.rowSpan < 2 || renderedRows[origin.rowIndex])
        continue
      for (let index = origin.rowIndex + 1; index < origin.rowIndex + origin.rowSpan; index++) {
        const rowId = rowIdAt.get(index)
        if (!renderedRows[index] || rowId == null)
          continue
        spanRelays.set(spanKey(rowId, origin.columnId), {
          ...origin,
          rowSpan: origin.rowIndex + origin.rowSpan - index,
          rowIndex: index,
        })
        break
      }
    }
  }
  const cellSpanOf = (rowId: string, columnId: string): { rowSpan: number, colSpan: number, covered: boolean } => {
    const key = spanKey(rowId, columnId)
    const origin = spanRelays.get(key) ?? spanOrigins.get(key)
    return origin
      ? { rowSpan: origin.rowSpan, colSpan: origin.colSpan, covered: false }
      : { rowSpan: 1, colSpan: 1, covered: spanCovers.has(key) }
  }

  /**
   * 纵向合并格的高度：从起点行的内容盒上沿铺到合并区里最后一条在场的行的内容盒下沿；多出自己那一行的部分用负的
   * 下外边距让回去，自己那一行的高度因此不被它撑高。行位还没量到时不写，合并格先按普通格子排。
   */
  const rowSpanStyle = (startRowIndex: number, rowSpan: number): Record<string, string> => {
    const first = layout.rowBoxes[startRowIndex]
    let end = startRowIndex + rowSpan - 1
    while (end > startRowIndex && !layout.rowBoxes[end])
      end--
    const last = layout.rowBoxes[end]
    if (!first || !last)
      return {}
    return {
      '--xh-_table-span-block': `${Math.max(0, last.bottom - first.top)}px`,
      '--xh-_table-span-overhang': `${Math.max(0, last.bottom - first.bottom)}px`,
    }
  }
  /**
   * 伸缩的基准宽度。每一行是一个各自伸缩的 flex 行，没写宽度的列按内容定基准时，列头（多了排序钮与筛选钮）
   * 与各行格子的基准不一样，整列就对不齐。数据驱动模式下这些钮是表格自己铺的，作者无从规避：没写宽度的数据列
   * 以 TABLE_DATA_COLUMN_BASIS、序号列以 TABLE_INDEX_COLUMN_BASIS 为基准，各行同一个，再照常一起伸缩。
   * 选择列与展开列每一行装的都是同一颗把手，按内容定基准也对得齐；手写结构照旧按内容定基准。
   */
  const basisWidth = (def: TableColumnBase | undefined): string | number | undefined => {
    if (def?.width != null || !dataView)
      return def?.width
    const kind = (def as TableColumn | undefined)?.kind
    return kind === 'data' ? TABLE_DATA_COLUMN_BASIS : kind === 'index' ? TABLE_INDEX_COLUMN_BASIS : undefined
  }
  /** 横跨几列的格子（分组表头、合并单元格、下面行里的占位）：宽度按跨过的各列相加。 */
  const spanColumnsStyle = (startIndex: number, colSpan: number): Record<string, unknown> =>
    spanSizeStyle(
      columns.slice(startIndex, startIndex + colSpan),
      basisWidth,
      def => (def ? hasWidthOverride(def.id) : false),
    )

  const isSelected = (value: string): boolean => (cascaded ? cascaded.checked.has(value) : tableRowSelected(selection, value))
  /** 级联下部分子孙勾中的父行：把手画半选。行本身仍报 aria-selected=false——row 角色没有 mixed 这一档。 */
  const isIndeterminate = (value: string): boolean => cascaded?.indeterminate.has(value) ?? false
  const isExpanded = (value: string): boolean => !!metaOf(value)?.expanded
  const isRowDisabled = (value: string): boolean => !!metaOf(value)?.disabled
  const sortDirection = (value: string): 'asc' | 'desc' | null => tableSortDirectionOf(sort, value)
  const sortPriority = (value: string): number => tableSortIndexOf(sort, value)

  // 列设置区那一份：只收作者定义的列（前缀列是结构性的，不归用户调），按偏好排过序，
  // 藏起来的也在其中——生效列把它们滤掉了，而设置区正是把它们放回来的地方
  const settingDefs = new Map<string, TableColumnBase>()
  for (const column of authorColumns) {
    // 列 id 重复时以先出现的为准，与列号索引同一口径
    if (!settingDefs.has(column.id))
      settingDefs.set(column.id, column)
  }
  const hiddenColumns = new Set(columnPreference.hidden ?? [])
  const settingIds = orderColumnIds([...settingDefs.keys()], columnPreference.order)
  const shownColumnCount = settingIds.reduce((n, id) => hiddenColumns.has(id) ? n : n + 1, 0)
  /**
   * 这一列的显隐还能不能改。
   *
   * 只剩最后一列显示着时不许再藏：全藏起来的表是一张没有列的网格，
   * 而设置区里的把手都长在列上，用户从那里再也点不出任何一个把手把列放回来。
   */
  const canToggleColumn = (id: string): boolean =>
    settingDefs.has(id) && (hiddenColumns.has(id) || shownColumnCount > 1)
  const columnSettings: TableColumnSetting[] = settingIds.map((id, index) => {
    const def = settingDefs.get(id)!
    const width = columnPreference.widths?.[id] ?? def.width
    const sticky = columnPreference.sticky?.[id] ?? def.sticky
    return {
      id,
      label: def.label,
      index,
      hidden: hiddenColumns.has(id),
      ...(sticky === undefined ? {} : { sticky }),
      ...(width === undefined ? {} : { width }),
      sortable: !!def.sortable,
      resizable: !!def.resizable,
      reorderable: !!def.reorderable,
      sortDirection: sortDirection(id),
      sortPriority: sortPriority(id),
      toggleable: canToggleColumn(id),
    }
  })

  // 行级 roving 的唯一锚点：焦点在表体里跟焦点走，否则落在可见序里首个选中的数据行。
  // 取可见序而非选中集合的第一个，后者可能是不在本页的 id
  const anchor = focusedRow ?? dataRows.find(row => isSelected(row.id))?.id ?? null

  /**
   * 数据行元素，按可见序排列，只在事件那一刻读活 DOM。
   * 容器取 body 而不是 root：表头行与脚注行同样写成 row 部件，以 root 为容器会把它们也算进来。
   */
  const rowEls = (body: HTMLElement): HTMLElement[] => {
    const byValue = new Map<string, HTMLElement>()
    for (const el of queryItems(body, tableRowQuery)) {
      const value = itemValue(el)
      if (value != null && !byValue.has(value))
        byValue.set(value, el)
    }
    return dataRows
      .map(row => byValue.get(row.id))
      .filter((el): el is HTMLElement => el != null)
  }

  /** 把手长在单元格里，拿不到行元素，只能就地往上找最近的那个。 */
  const rowElOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.row.selector)

  const focusValue = (el: HTMLElement | null): void => {
    const next = itemValue(el)
    if (next == null)
      return
    focusItem(el)
    send({ type: 'ROW.FOCUS', value: next })
  }

  /**
   * 方向键落点：起点用锚点，终点在可见数据行上算，禁用行自动跳过。
   * 接了 Virtualizer 时按完整行序求落点：窗口外的行不在 DOM 里，先记下锚点、让它把那一行滚进来再交焦点。
   */
  const focusBy = (body: HTMLElement, intent: NavIntent): void => {
    if (virtualizer) {
      const target = virtualCollectionTarget(dataRows, anchor, intent, { value: row => row.id, disabled: row => row.disabled, loop })
      if (!target)
        return
      send({ type: 'ROW.FOCUS', value: target.value })
      virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(tableRowQuery) })
      return
    }
    focusValue(navigateItems(rowEls(body), anchor, intent, { loop }))
  }

  /** 把焦点交给某个把手所在的那一行：把手自己 tabindex=-1，点它不该把焦点留在把手上。 */
  const focusOwnerRow = (el: HTMLElement): void => {
    focusValue(rowElOf(el))
  }

  /** 一行里能落焦的格子，按 DOM 序：被合并掉、藏起来的不算，嵌套表格里的格子不算。 */
  const cellEls = (rowEl: HTMLElement): HTMLElement[] =>
    [...rowEl.querySelectorAll<HTMLElement>(parts.cell.selector)]
      .filter(el => el.closest(parts.row.selector) === rowEl && !el.hidden && !el.hasAttribute('data-covered'))

  /** 某一列的格子选择器：虚拟滚动把行滚进窗口后，按它在那一行里找落点。 */
  const cellSelector = (column: string): string => `${parts.cell.selector}[${ITEM_VALUE_ATTR}=${JSON.stringify(column)}]`

  /**
   * 格子上的上下键与 Ctrl + Home / End：在可见数据行上走（禁用行跳过），落到同一列。
   * 目标行里这一列没有能落焦的格子（被合并掉了）时落到那一行上。
   */
  const focusColumnBy = (body: HTMLElement, from: string, column: string, intent: NavIntent): void => {
    if (virtualizer) {
      const target = virtualCollectionTarget(dataRows, from, intent, { value: row => row.id, disabled: row => row.disabled, loop })
      if (!target)
        return
      send({ type: 'CELL.FOCUS', row: target.value, column })
      virtualizer.focusIndex(target.index, { align: 'auto', selector: cellSelector(column) })
      return
    }
    const rowEl = navigateItems(rowEls(body), from, intent, { loop })
    if (!rowEl)
      return
    const cell = cellEls(rowEl).find(el => el.getAttribute(ITEM_VALUE_ATTR) === column)
    if (cell)
      focusItem(cell)
    else
      focusValue(rowEl)
  }

  /** 焦点交给某一行：虚拟滚动下先让它滚进窗口。 */
  const focusRowById = (body: HTMLElement, id: string): void => {
    if (virtualizer) {
      const index = dataRows.findIndex(row => row.id === id)
      if (index < 0)
        return
      send({ type: 'ROW.FOCUS', value: id })
      virtualizer.focusIndex(index, { align: 'auto', selector: itemQuerySelector(tableRowQuery) })
      return
    }
    focusValue(rowEls(body).find(el => itemValue(el) === id) ?? null)
  }

  /**
   * navigation 为 cell 时先过这一道。返回 true 表示这次按键已有着落，表体的行级处理不再接手。
   *
   * - 焦点在格内控件上（格内编辑）：按键都归控件，只认 Esc 与 F2，退回格子；
   * - 焦点在格子上：左右键在格子之间走（首格再按左键回到行），上下键走同一列，Home / End 到本行首末格，
   *   Ctrl + Home / End 到本列首末行；Enter 或 F2 进到格内第一个可聚焦的控件，没有控件时 Enter 触发行主操作；
   * - 焦点在行上：已展开或不可展开时右键进到首格、左键回到父行，Ctrl + Home / End 到首末行，展开 / 收起照旧。
   * 选中（Space）、Alt + 方向键换位与改层级、Ctrl + A 不在这里，照旧由行级处理接手。
   */
  const cellKeyDown = (event: KeyboardEvent): boolean => {
    const body = event.currentTarget as HTMLElement
    const target = event.target as HTMLElement | null
    const rowEl = target?.closest<HTMLElement>(parts.row.selector) ?? null
    if (!rowEl || !contains(body, rowEl))
      return false
    const rowId = itemValue(rowEl)
    const row = rowId != null ? metaOf(rowId) : undefined
    if (rowId == null || !row)
      return false
    const cellEl = target!.closest<HTMLElement>(parts.cell.selector)
    const onCell = cellEl != null && cellEl.closest(parts.row.selector) === rowEl
    const command = event.ctrlKey || event.metaKey
    const bare = !command && !event.altKey && !event.shiftKey

    if (onCell && target !== cellEl) {
      // 格内控件自己用掉了 Esc（比如收起它的下拉）就不退出编辑
      if ((event.key === 'Escape' || event.key === 'F2') && bare && !event.defaultPrevented) {
        event.preventDefault()
        focusItem(cellEl)
      }
      // 编辑中 Tab / Shift + Tab 只在这一格的控件之间走，到头回绕；控件自己用掉了 Tab 的不管
      if (event.key === 'Tab' && !command && !event.altKey && !event.defaultPrevented) {
        const widgets = getTabbables(cellEl).filter(el => el !== cellEl)
        if (widgets.length) {
          event.preventDefault()
          const at = widgets.findIndex(el => el === target || el.contains(target))
          const step = event.shiftKey ? -1 : 1
          const next = at === -1 ? (event.shiftKey ? widgets.length - 1 : 0) : (at + step + widgets.length) % widgets.length
          focusSafely(widgets[next])
        }
      }
      return true
    }

    // rtl 下左右键整体对调：往里去的方向恒是「下一格 / 展开」
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const edge = event.key === 'Home' ? 'first' : event.key === 'End' ? 'last' : null

    if (!onCell) {
      if (target !== rowEl)
        return false
      if (edge && command && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        focusBy(body, edge)
        return true
      }
      if (!bare)
        return false
      if (event.key === forward && !(row.expandable && !row.expanded && !row.disabled)) {
        const first = cellEls(rowEl)[0]
        if (!first)
          return false
        event.preventDefault()
        focusItem(first)
        return true
      }
      if (event.key === backward && !(row.expandable && row.expanded && !row.disabled)) {
        const parent = row.parentId
        if (parent == null || !metaOf(parent))
          return false
        event.preventDefault()
        focusRowById(body, parent)
        return true
      }
      return false
    }

    const column = cellEl.getAttribute(ITEM_VALUE_ATTR)
    if (column == null)
      return false
    if (edge && command && !event.altKey && !event.shiftKey) {
      event.preventDefault()
      focusColumnBy(body, rowId, column, edge)
      return true
    }
    if (!bare)
      return false
    const cells = cellEls(rowEl)
    const at = cells.indexOf(cellEl)
    switch (event.key) {
      case forward:
        // 已在末格就停住，键照样吞掉：不然页面会横向滚一截
        event.preventDefault()
        focusItem(cells[at + 1] ?? null)
        return true
      case backward:
        event.preventDefault()
        if (at > 0)
          focusItem(cells[at - 1]!)
        else
          focusValue(rowEl)
        return true
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault()
        focusColumnBy(body, rowId, column, event.key === 'ArrowDown' ? 'next' : 'prev')
        return true
      case 'Home':
      case 'End':
        event.preventDefault()
        focusItem((event.key === 'Home' ? cells[0] : cells.at(-1)) ?? null)
        return true
      case 'Enter':
      case 'F2': {
        // 格内控件平时锁在 Tab 序列之外：先放开这一格，再取第一个控件
        const lock = service.refs.get('cellWidgets')
        const widget = (lock ? lock.release(cellEl) : getTabbables(cellEl).filter(el => el !== cellEl))[0]
        if (widget) {
          event.preventDefault()
          focusSafely(widget)
          return true
        }
        lock?.relock()
        // 格内没有控件：Enter 是这一格的行主操作，F2 无事可做
        if (event.key === 'Enter' && !row.disabled) {
          event.preventDefault()
          if (!event.repeat)
            prop('onAction')?.({ value: rowId, column })
        }
        return true
      }
      default:
        return false
    }
  }

  // 按压通道：七个可按部件共用一个机器，真源是 context 里「正被按住的那一个」（按部件键记），各自合成一份
  // 跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 部件自身的禁用（行禁用、列不可排序、全选无基数）只有 connect 知道，随 PRESS.START 带给机器的 canPress 守卫
  const pressedKey = context.get('pressed')
  const press = (key: TablePressedKey, disabled: boolean): PressHandlers & { 'data-pressed': '' | undefined } => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === key,
      onChange: down => send(down ? { type: 'PRESS.START', key, disabled } : { type: 'PRESS.END', key }),
    })
    return {
      'data-pressed': dataAttr(pressedKey === key),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    }
  }

  /**
   * 行的按压只认落在行自己（含普通格子）上的事件：行选 / 展开把手各有自己的按压面，作者放进格子里的
   * 控件按下去是要点它们，不是要按这一行。
   */
  const onRowItself = <E extends Event>(handler: (event: E) => void) => (event: E): void => {
    const target = event.target as HTMLElement | null
    if (target?.closest(`input,textarea,select,button,a,[contenteditable],[role="button"],[role="checkbox"],${parts['row-select-trigger'].selector},${parts['expand-trigger'].selector}`))
      return
    handler(event)
  }

  /** 排序把手与全选把手共用：确认键要拦下默认行为。 */
  const isCommitKey = (event: KeyboardEvent): boolean =>
    (event.key === 'Enter' || event.key === ' ') && !event.ctrlKey && !event.metaKey && !event.altKey

  const toggleSortOf = (value: string, append: boolean): void => {
    send({ type: 'SORT.TOGGLE', value, append })
  }

  /** 行系部件（row / row-select-trigger / expand-trigger）共用的状态标记，样式层各处一致。 */
  const rowState = (value: string): Record<string, string | undefined> => {
    const meta = metaOf(value)
    return {
      'data-selected': dataAttr(isSelected(value)),
      'data-disabled': dataAttr(isRowDisabled(value)),
      // 焦点所在与选中互相独立：可以停在一个没被选中的行上
      'data-highlighted': dataAttr(focusedRow === value),
      // 不可展开的行没有开合可言，给一个 closed 会让皮肤画出一个永远转不动的箭头
      'data-state': meta?.expandable ? (meta.expanded ? 'open' : 'closed') : undefined,
    }
  }

  /** 列系部件（column-header / sort-trigger）共用的排序标记。 */
  const sortState = (value: string): Record<string, string | number | undefined> => {
    const direction = sortDirection(value)
    return {
      'data-sort': direction ?? undefined,
      // 优先级只在参与排序时给：多字段排序的序号是皮肤画角标的依据
      'data-sort-index': direction ? sortPriority(value) : undefined,
    }
  }

  /** 详情行的 id：展开把手与行都靠它指向同一段详情内容。 */
  const detailId = (value: string): string => scope.partId(tableAnatomy.name, `expanded-row:${encodeURIComponent(value)}`)

  return {
    columns,
    draggableColumns,
    rowReorderDisabledReason: rowBlocked,
    dropTarget,
    announcement: context.get('announcement'),
    columnPreference,
    columnSettings,
    setColumnHidden: (columnId, hidden) => send({ type: 'COLUMN_PREF.PATCH', columnId, hidden }),
    setColumnSticky: (columnId, sticky) => send({ type: 'COLUMN_PREF.PATCH', columnId, sticky }),
    moveColumn: (columnId, toIndex) => send({ type: 'COLUMN_PREF.PATCH', columnId, toIndex }),
    setColumnWidth: (columnId, width) => send({ type: 'COLUMN_PREF.PATCH', columnId, width }),
    setColumnPreference: next => send({ type: 'COLUMN_PREF.SET', value: next }),
    rowNumber,
    rows,
    visibleRows,
    sort,
    dataDriven: dataView != null,
    remote,
    records: dataView?.records ?? [],
    recordCount: dataView?.count ?? dataRows.length,
    recordOf: rowId => dataView?.byId.get(rowId),
    cellText: (rowId, columnId) => {
      const record = dataView?.byId.get(rowId)
      const def = authorColumns.find(column => column.id === columnId)
      return record && def ? tableCellText(record, def) : ''
    },
    filterValue,
    setFilter: (columnId, values) => send({ type: 'FILTER.SET', column: columnId, value: values }),
    paginated,
    page: pageNo,
    pageSize: perPage,
    pageCount: paginated ? dataView.pageCount : 1,
    pageSizeOptions,
    setPage: page => send({ type: 'PAGE.SET', value: page }),
    // 换档的新页码按此刻生效的页码与每页条数换算：改档前的第一条仍留在页内，与分页组件同一种算法
    setPageSize: pageSize => send({ type: 'PAGE_SIZE.SET', value: pageSize, page: pageForResize(pageNo, perPage || TABLE_DEFAULT_PAGE_SIZE, pageSize) }),
    translations: label,
    selection,
    selectionState,
    selectionMode: mode,
    expandedValue,
    focusedRow,
    focusedColumn: cellMode ? focusedColumn : null,
    navigation,
    loading,
    empty: isEmpty,
    rowCount,
    footerRowCount,
    columnCount: columns.length,
    headerRows,
    headerRowCount,
    cellSpanOf,
    isSelected,
    isExpanded,
    sortDirection,
    sortPriority,
    setSort: next => send({ type: 'SORT.SET', value: next }),
    toggleSort: (value, options) => toggleSortOf(value, !!options?.append),
    setSelection: next => send({ type: 'SELECTION.SET', value: next }),
    selectRow: (value, options) => send({ type: 'ROW.SELECT', value, extend: options?.extend }),
    toggleSelectAll: () => send({ type: 'SELECTION.ALL_TOGGLE' }),
    setExpandedValue: next => send({ type: 'EXPANDED.SET', value: next }),
    expandAll: () => send({ type: 'EXPANDED.SET', value: [...expandedValue, ...expandableTableRows(rows)] }),
    collapseAll: () => send({ type: 'EXPANDED.SET', value: [] }),
    expandRow: value => send({ type: 'ROW.EXPAND', value }),
    collapseRow: value => send({ type: 'ROW.COLLAPSE', value }),
    toggleExpandRow: value => send({ type: 'ROW.EXPAND_TOGGLE', value }),

    // root 用 grid 系而不是 role=table：role=table 不接受 aria-selected 这类交互语义。
    // 有可展开的行时报 treegrid：行上的 aria-expanded 只在 treegrid 里成立，
    // 展开出来的详情行也正是这一行的下一层行
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'role': hierarchical ? 'treegrid' : 'grid',
      // 只在 caption 在场时引用它；没有 caption 时名字由作者写在根上
      'aria-labelledby': prop('captioned') ? ids.caption : undefined,
      'aria-rowcount': rowCount,
      // 一列都没声明时不报列数
      'aria-colcount': columns.length || undefined,
      // 复选与否必须显式说，省略只是没说
      'aria-multiselectable': mode === 'multiple' ? 'true' : 'false',
      // 加载态的播报归它：两个状态节点自己不带 role，见 getLoadingProps
      'aria-busy': loading ? 'true' : undefined,
      'data-size': prop('size'),
      'data-loading': dataAttr(loading),
      'data-empty': dataAttr(isEmpty),
      'data-fixed': dataAttr(stickyHeader),
      'data-striped': dataAttr(!!prop('striped')),
      'data-variant': prop('variant') ?? 'outline',
      'data-split': dataAttr(!!prop('split')),
      // 横向滚动贴着哪一端：皮肤据此只在确有内容被压住的那一侧画冻结列的边界。
      // 只在有冻结列时才跟踪，没有时恒报两端都贴着
      'data-at-min-horizontal': dataAttr(scrollEdges.atStart),
      'data-at-max-horizontal': dataAttr(scrollEdges.atEnd),
      ...(Object.keys(frozenStyle).length > 0 ? { style: frozenStyle } : {}),
    }),

    getCaptionProps: () => normalize.element({
      ...parts.caption.attrs,
      id: ids.caption,
    }),

    // 工具条摆在 root 之外（root 是 grid 系角色，子节点只能是 row 与 rowgroup）。
    // 不给 role：这条带要不要 role=toolbar 连同那套方向键 roving 归作者，要就往里放一个 Toolbar；
    // 名字无条件发，否则它对读屏只是页面上一堆散落的钮
    getToolbarProps: () => normalize.element({
      ...parts.toolbar.attrs,
      'aria-label': label.toolbar,
      'data-size': prop('size'),
    }),

    // 列设置区：一列一行，渲什么照 columnSettings 走。
    // 给 role=group 而不是 list：行里放的是把手不是文本条目，读屏该念的是这一组控件的名字
    getColumnListProps: () => normalize.element({
      ...parts['column-list'].attrs,
      'role': 'group',
      'aria-label': label.columnList,
      'data-size': prop('size'),
    }),

    getColumnVisibilityTriggerProps: (column) => {
      const def = settingDefs.get(column.value)
      const hidden = hiddenColumns.has(column.value)
      const toggleable = canToggleColumn(column.value)
      const pressing = press(`column-visibility:${column.value}`, !toggleable)
      return normalize.element({
        ...parts['column-visibility-trigger'].attrs,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        ...pressing,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出这是个能勾的东西
        'role': 'checkbox',
        // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'outline',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        // 勾着＝这一列显示着。名字里说的也是「显示某列」，两者同向
        'aria-checked': hidden ? 'false' : 'true',
        'aria-label': label.columnVisibility(def?.label ?? column.value),
        // 角色节点是普通元素而非原生控件，禁用后仍要能被聚焦
        'aria-disabled': toggleable ? 'false' : 'true',
        // 设置区不是 roving 集合：一列一个 Tab 位，Tab 一路走下去即可逐列开关
        'tabindex': 0,
        'data-state': hidden ? 'unchecked' : 'checked',
        // 方框里的勾由勾选标记配方画，常驻、按状态淡变
        'data-xh-check-mark': hidden ? 'unchecked' : 'checked',
        'data-xh-check-mark-profile': 'box',
        'data-disabled': dataAttr(!toggleable),
        'onClick': () => {
          if (toggleable)
            send({ type: 'COLUMN_PREF.PATCH', columnId: column.value, hidden: !hidden })
        },
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          if (!isCommitKey(event) || !toggleable)
            return
          // 作者写成 <button> 时按键会被再合成一次 click，拦下默认行为，否则同一次按键切两回
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'COLUMN_PREF.PATCH', columnId: column.value, hidden: !hidden })
        },
      })
    },

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      'role': 'rowgroup',
      // 吸顶只落标记，钉住的实现归皮肤
      'data-fixed': dataAttr(stickyHeader),
    }),

    // 键盘全在 body 上收口，行只管声明自己。
    // 收口点选 body 而不是 root，否则 root 的兜底 Tab 位会让表头把手被跳过。
    getBodyProps: () => normalize.element({
      ...parts.body.attrs,
      'role': 'rowgroup',
      // 子行的进退场接上之前的首帧，已有的行直接呈现、不播进场
      'data-instant': dataAttr(!context.get('rowMotionTracked')),
      // 焦点在表体外时容器兜底进 Tab 序列，由 onFocus 转投给行。
      // 判据用 focusedRow 而非 anchor：anchor 可能指向已删掉或不在本页的行，那时无人认领 tabindex=0
      'tabindex': focusedRow == null ? 0 : -1,
      'data-empty': dataAttr(isEmpty),
      'onKeyDown': (event: KeyboardEvent) => {
        // 输入法组合中的按键是给候选框的，不是给表格的
        if (isComposingEvent(event))
          return
        if (cellMode && cellKeyDown(event))
          return
        // 落在可编辑控件上的按键归那个控件
        if (isEditableTarget(event.target))
          return
        const body = event.currentTarget as HTMLElement
        const command = event.ctrlKey || event.metaKey

        // Ctrl/Cmd + A 全选。单选与不可选的表格不接这个键，让它回落到浏览器的全选
        if (command && !event.altKey && (event.key === 'a' || event.key === 'A')) {
          if (mode !== 'multiple')
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'SELECTION.ALL_TOGGLE' })
          return
        }

        // Alt + 上下键换行位。一按就是一次已过守卫的完整提交，不进拖动态——
        // 裸方向键是导航、Space 是选中、左右键是展开收起，模态拾起在这里无处落脚
        if (event.altKey && !command && focusedRow != null && !isRowDisabled(focusedRow)) {
          // 行是纵向排的；轴之外的键不归换位管
          // 树形表多认左右键：改一层缩进。平表没有层级，那两个键放行给页面
          const intent = nested
            ? treeRowIntentFromKey(event.key, dir === 'rtl')
            : flatMoveIntentFromKey(event.key, 'vertical')
          if (intent) {
            // 没打开换位就不归表格管，这个组合键放行给页面——
            // 与另外三处（列、树、标签）同一个写法
            if (!rowReorderable)
              return
            // Alt + 方向键在部分浏览器是前进后退，认了就得挡住。
            // 降级时照样挡：键是认下了的，只是这张表此刻搬不动
            event.preventDefault()
            if (rowBlocked == null) {
              const target = tableRowMoveCommand(visibleRows, focusedRow, intent)
              if (target)
                send({ type: 'ROW.MOVE_BY', rowId: focusedRow, target })
            }
            return
          }
        }

        // 其余带 Ctrl/Cmd/Alt 的组合一律不归表格管（Ctrl+Home 之类归浏览器与读屏）
        if (command || event.altKey)
          return

        // 上下键与 Home/End 走可见数据行；轴固定 vertical，左右键另有展开/收起语义
        const intent = navIntentFromKey(event, { axis: 'vertical' })
        if (intent) {
          event.preventDefault()
          focusBy(body, intent)
          return
        }

        const row = focusedRow != null ? metaOf(focusedRow) : undefined
        if (!row)
          return

        // Enter 触发行主操作：只认焦点停在行上，落在行内控件上的 Enter 归那个控件
        if (event.key === 'Enter') {
          const target = event.target as HTMLElement | null
          if (!target?.matches(parts.row.selector) || itemValue(target) !== row.id || row.disabled)
            return
          event.preventDefault()
          if (!event.repeat)
            prop('onAction')?.({ value: row.id, column: null })
          return
        }

        // rtl 下左右键整体对调：展开永远是"往里去"的那个方向
        const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
        const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'

        if (event.key === forward) {
          // 不可展开、已展开或禁用的行改不了展开态，这个键放行给页面
          if (!row.expandable || row.expanded || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.EXPAND', value: row.id })
          return
        }

        if (event.key === backward) {
          if (!row.expandable || !row.expanded || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.COLLAPSE', value: row.id })
          return
        }

        if (event.key === ' ') {
          // 选不动就不吞这个键：Space 必须放行给页面滚动
          if (mode === 'none' || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.SELECT', value: row.id, extend: event.shiftKey })
        }
      },
      'onFocus': (event: FocusEvent) => {
        const body = event.currentTarget as HTMLElement
        // 只接管从表体外进来的焦点：体内 Shift+Tab 往外退时转投会把人困在表格里
        if (contains(body, event.relatedTarget as Node | null))
          return
        const list = rowEls(body)
        // 焦点进入表体落在选中行上；不可停留时退回首个可停留行，两路都取不到则留在容器上
        const selected = list.find((el) => {
          const value = itemValue(el)
          return value != null && isSelected(value) && !isItemDisabled(el)
        })
        // 落点行自己的 onFocus 会把锚点接过去
        focusItem(selected ?? navigateItems(list, null, 'first'))
      },
      'onFocusOut': (event: FocusEvent) => {
        const body = event.currentTarget as HTMLElement
        if (contains(body, event.relatedTarget as Node | null))
          return
        send({ type: 'TABLE.BLUR' })
      },
    }),

    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'role': 'rowgroup',
      // 吸底只落标记，钉住的实现归皮肤
      'data-fixed': dataAttr(stickyFooter),
    }),

    // 表头行不进方向键序列，也不认领 Tab 位；表头里的排序与全选把手各自占位
    getHeaderRowProps: header => normalize.element({
      ...parts.row.attrs,
      'role': 'row',
      // 多级表头逐层占行号：第几行表头就是第几行
      'aria-rowindex': Math.max(1, Math.min(Math.trunc(header?.level ?? 1) || 1, headerRowCount)),
      'data-section': 'header',
    }),

    getFooterRowProps: (footer) => {
      // 行号空间是按 footerRows 算的。渲了表尾行却没声明行数，或层号越过了行数，报出去会与别的行撞号；
      // 此时宁可不报行号，也不给一个错的
      const level = Math.trunc(footer?.level ?? 1) || 1
      const counted = level >= 1 && level <= footerRowCount
      warn(counted, `table: 第 ${level} 行表尾超出了 footerRows（${footerRowCount}），这一行不会报 aria-rowindex`)
      return normalize.element({
        ...parts.row.attrs,
        'role': 'row',
        // 表尾排在行号空间的最后几行，第几行表尾按 level 往后数
        'aria-rowindex': counted ? headerRowCount + visibleRows.length + level : undefined,
        'data-section': 'footer',
      })
    },

    getRowProps: (row) => {
      const meta = metaOf(row.value)
      const selectable = mode !== 'none'
      // 按压只记事实：Space 的选中语义仍由冒泡到 body 的处理器承担；禁用行不进
      const pressing = press(`row:${row.value}`, isRowDisabled(row.value))
      return normalize.element({
        ...parts.row.attrs,
        ...rowState(row.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active。
        // 行里的两颗把手与作者放进格子的控件各有自己的按压面：落在它们身上的按下与按键冒泡上来不算行的
        ...pressing,
        'onKeyDown': onRowItself(pressing.onKeyDown),
        'onKeyUp': onRowItself(pressing.onKeyUp),
        'onPointerUp': onRowItself(pressing.onPointerUp),
        'onPointerCancel': onRowItself(pressing.onPointerCancel),
        // 表体行走 Collection Item 的 page 语境（页内持久集合）：悬停 / 高亮 / 按下面与选中面（品牌淡底 +
        // 淡底前景）由家族按 aria-selected / aria-disabled 给出；标记由行首的勾选把手承担，行不投影子槽。
        // 表头 / 脚注行不投影：它们不是可选中的条目
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'page',
        // 导航、选中与展开都以此为行身份
        [ITEM_VALUE_ATTR]: row.value,
        'role': 'row',
        // 行号的事实源是 rows 加展开集合，不是 DOM 顺序；不在 rows 里的行不报行号
        'aria-rowindex': dataRowIndex.get(row.value),
        // 选择关停时不写 aria-selected：省略是不可选，false 是可选但没选中
        'aria-selected': selectable ? (isSelected(row.value) ? 'true' : 'false') : undefined,
        // 不可展开的行不报 aria-expanded，那是能展开却没展开的意思
        'aria-expanded': meta?.expandable ? (meta.expanded ? 'true' : 'false') : undefined,
        // aria-controls 只指向详情行：树形表的父行展开出的是子行，没有可指的那一行
        'aria-controls': meta?.expandable && !parentRows.has(row.value) ? detailId(row.value) : undefined,
        // treegrid 的层级不体现在 DOM 嵌套上，只能逐行报出来：数据行都在第一层
        'aria-level': hierarchical ? (metaIndex.get(row.value)?.level ?? 1) : undefined,
        // 层级三件套按摊平结果给：写死 1 的话树形表格所有行都报第一层
        'aria-posinset': hierarchical ? (metaIndex.get(row.value)?.posInSet ?? rowPosition.get(row.value)) : undefined,
        'aria-setsize': hierarchical ? (metaIndex.get(row.value)?.setSize ?? rowSetSize) : undefined,
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': isRowDisabled(row.value) ? 'true' : 'false',
        // roving tabindex：整张表只有锚点留在 Tab 序列内；单元格级导航时锚点落在格子上，行就退出
        'tabindex': anchor === row.value && !(cellMode && focusedColumn != null) ? 0 : -1,
        'data-section': 'body',
        'data-dragging': dataAttr(draggingRow === row.value),
        'data-drop': rowDropSide(row.value),
        'data-draggable': dataAttr(rowReorderable && rowBlocked == null && !isRowDisabled(row.value)),
        // 焦点是事实不是许可：禁用行被点到也记锚点，方向键才知道从哪儿起步。
        // 单元格级导航时只认落在行自己身上的焦点：React 的 onFocus 会冒泡，格子落焦不能把锚点拉回行
        'onFocus': (event: FocusEvent) => {
          if (cellMode && event.target !== event.currentTarget)
            return
          send({ type: 'ROW.FOCUS', value: row.value })
        },
        // 行主操作：点中的那一格给出列 id。行内控件与把手各有自己的点击，拖动松手的那一次不算
        'onClick': onRowItself((event: MouseEvent) => {
          if (service.refs.get('swallowClick')) {
            service.refs.set('swallowClick', false)
            return
          }
          const target = event.target as HTMLElement | null
          if (event.button !== 0 || isRowDisabled(row.value) || target?.closest(parts['row-drag-trigger'].selector))
            return
          const rowEl = event.currentTarget as HTMLElement
          const cell = target?.closest<HTMLElement>(parts.cell.selector)
          const column = cell && cell.closest(parts.row.selector) === rowEl ? cell.getAttribute(ITEM_VALUE_ATTR) : null
          prop('onAction')?.({ value: row.value, column })
        }),
        // 整行都是拖动源，没有把手。按在行里的交互控件上不起拖：
        // 那些地方按下去是要点它们，不是要搬这一行。触屏按下进按压通道，与起拖两路互不相干
        'onPointerDown': (event: PointerEvent) => {
          service.refs.set('swallowClick', false)
          onRowItself(pressing.onPointerDown)(event)
          // 只认主键：右键要弹上下文菜单，中键是自动滚动。
          // 触屏也不认：拖行是纵向的，而纵向手势在按下那一刻就归了浏览器滚动，
          // touch-action 事后改不回来。触屏那一路走 row-drag-trigger 把手。
          // 禁用的行不是拖动源：它自己动不了，别人仍可以落在它前后
          if (!rowReorderable || isRowDisabled(row.value)
            || event.button !== 0 || event.pointerType === 'touch') {
            return
          }
          // 排序链与树形在渲染期就知道；虚拟滚动那一条要量过才知道，
          // 所以它不进这道守卫——否则判过一次就再也没有重新测量的机会
          if (rowReorderReason(sort.length) != null)
            return
          const target = event.target as HTMLElement | null
          if (target?.closest('input,textarea,select,button,a,[contenteditable],[role="button"],[role="checkbox"]'))
            return
          const el = event.currentTarget as HTMLElement | null
          const body = el?.closest<HTMLElement>('[data-scope="table"][data-part="body"]')
          if (!body)
            return
          const rects = rowGroupRects(measureRowGroups(body))
          // 量到的行数与数据行数对不上 = 宿主只渲了一段，窗口外的行没有矩形。
          // 无条件写回：这一下量出来能拖，就把上一次记下的原因清掉
          const blocked = rects.length !== dataRows.length ? 'virtualized' : null
          send({ type: 'ROW.REORDER_BLOCKED', reason: blocked })
          if (blocked)
            return
          send({
            type: 'ROW_DRAG.START',
            rowId: row.value,
            rects,
            originY: event.clientY,
            pointerId: event.pointerId,
            source: el,
          })
        },

      })
    },

    getColumnHeaderProps: (column) => {
      const cell = column.level != null
        ? headerCells.get(`${column.value}\u0000${column.level}`)
        : headerCellFirst.get(column.value)
      // 被上层的叶子列纵向跨过的占位：保住那一列的宽度与冻结，对读屏隐藏
      if (cell?.covered) {
        const def = columnOf(column.value)
        const sticky = stickyAttrs(def)
        const sizeStyle = columnSizeStyle(def, hasWidthOverride(column.value), basisWidth(def))
        return normalize.element({
          ...parts['column-header'].attrs,
          [ITEM_VALUE_ATTR]: column.value,
          'aria-hidden': true,
          'data-covered': dataAttr(true),
          ...sticky,
          ...(Object.keys(sizeStyle).length ? { style: { ...sticky.style as Record<string, unknown>, ...sizeStyle } } : {}),
        })
      }
      // 分组格：横跨它的叶子列，不排序、不改宽、不冻结
      if (cell && !cell.leaf) {
        return normalize.element({
          ...parts['column-header'].attrs,
          [ITEM_VALUE_ATTR]: column.value,
          'role': 'columnheader',
          'aria-colindex': cell.colIndex,
          'aria-colspan': cell.colSpan > 1 ? cell.colSpan : undefined,
          'data-group': dataAttr(true),
          'style': spanColumnsStyle(cell.colIndex - 1, cell.colSpan),
        })
      }
      const def = columnOf(column.value)
      // 较浅的叶子列纵向跨到最后一行表头
      const headerSpan = cell && cell.rowSpan > 1 ? cell.rowSpan : undefined
      const sortable = !!def?.sortable
      const direction = sortDirection(column.value)
      const sizeStyle = columnSizeStyle(def, hasWidthOverride(column.value), basisWidth(def))
      const sticky = stickyAttrs(def)
      return normalize.element({
        ...parts['column-header'].attrs,
        ...sortState(column.value),
        [ITEM_VALUE_ATTR]: column.value,
        'role': 'columnheader',
        'aria-colindex': columnIndex.get(column.value),
        'aria-rowspan': headerSpan,
        'data-row-span': dataAttr(!!headerSpan),
        // 可排序但没在排的列报 none，不可排序的列不写 aria-sort
        'aria-sort': sortable
          ? (direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none')
          : undefined,
        'data-sortable': dataAttr(sortable),
        // 这一列正在筛：皮肤据此把列头里的筛选钮换成品牌色
        'data-filtered': dataAttr((filterValue[column.value]?.length ?? 0) > 0),
        // 拖动中：被拖的那一列自己降透明度，落点那一列画指示线。
        // 两个属性都不带位移——被拖的列原地不动，冻结列的吸附才不会被祖先 transform 打死
        'data-dragging': dataAttr(draggingColumn === column.value),
        'data-drop': dropSide(column.value),
        'data-align': def?.align,
        ...sticky,
        // 列宽由连接层写进内联 inline-size：那条轴归它，皮肤不再声明；吸附偏移与纵向合并的高度与它同住一个 style
        ...(() => {
          const style = {
            ...sticky.style as Record<string, unknown>,
            ...sizeStyle,
            ...(headerSpan && cell ? rowSpanStyle(cell.level, headerSpan) : {}),
          }
          return Object.keys(style).length ? { style } : {}
        })(),
      })
    },

    // 列名装在自己的部件里而不是裸文本：列头是 flex 行，裸文本是匿名 flex item，min-inline-size 为 auto
    // （nowrap 文本的 min-content）缩不下去，窄列上会把定尺的把手连同 auto 外边距一起挤出列头盒；
    // 皮肤给不了匿名项 min-inline-size: 0 / text-overflow，只有真实节点才能收窄出省略号。无状态，只投部件属性
    getColumnLabelProps: () => normalize.element({
      ...parts['column-label'].attrs,
    }),

    getCellProps: (cell) => {
      const def = columnOf(cell.value)
      const sticky = stickyAttrs(def)
      // 合并区按行身份查：表体格子是行 id，表尾格子是第几行表尾
      const spanRow = cell.row ?? (cell.footer != null ? footerSpanRow(Math.trunc(cell.footer) || 1) : undefined)
      const relay = cell.row != null ? spanRelays.get(spanKey(cell.row, cell.value)) : undefined
      const cover = relay ? undefined : spanRow != null ? spanCovers.get(spanKey(spanRow, cell.value)) : undefined
      // 被合并掉的格子：同一行里横向跨过的不渲染；下面行里合并区最左那一列留占位保住宽度，其余不渲染
      if (cover) {
        return normalize.element({
          ...parts.cell.attrs,
          [ITEM_VALUE_ATTR]: cell.value,
          'aria-hidden': true,
          'data-covered': dataAttr(true),
          'hidden': cover.spacer ? undefined : true,
          ...sticky,
          'style': { ...sticky.style as Record<string, unknown>, ...spanColumnsStyle(cover.columnIndex, cover.colSpan) },
        })
      }
      const origin = relay ?? (spanRow != null ? spanOrigins.get(spanKey(spanRow, cell.value)) : undefined)
      // 跨列数只在真的跨了列时报，1 是默认值；合并区算出来的与作者写的取大者
      const spanCols = Math.max(cell.colSpan ?? 1, origin?.colSpan ?? 1)
      const colSpan = spanCols > 1 ? spanCols : undefined
      const rowSpan = origin && origin.rowSpan > 1 ? origin.rowSpan : undefined
      // 宽度跟报给读屏的跨列数走：作者写的 colSpan（详情行整行铺开）同样按跨过的列相加，
      // 只按起点列算会把整行内容关进那一列的定宽里
      const startIndex = columnIndex.get(cell.value)
      const sizeStyle = colSpan && startIndex != null
        ? spanColumnsStyle(startIndex - 1, colSpan)
        : columnSizeStyle(def, hasWidthOverride(cell.value), basisWidth(def))
      const spanStyle = rowSpan && origin ? rowSpanStyle(origin.rowIndex, rowSpan) : {}
      // 截断格子：表体按行、表尾按第几行表尾认这一格，原生提示只写给指针停着、字又被裁掉的那一格
      const hintKey = def?.truncate && spanRow != null ? spanKey(spanRow, cell.value) : undefined
      const truncateProps = hintKey === undefined
        ? {}
        : {
            'data-truncate': dataAttr(true),
            ...(cellHint?.cell === hintKey ? { title: cellHint.text } : {}),
            // 触屏没有悬停提示可出，不为它量
            'onPointerEnter': (event: PointerEvent) => {
              const el = event.currentTarget as HTMLElement | null
              if (!el || event.pointerType === 'touch')
                return
              const text = truncatedText(el)
              send({ type: 'CELL.HINT', value: text == null ? null : { cell: hintKey, text } })
            },
            'onPointerLeave': () => {
              if (context.get('cellHint')?.cell === hintKey)
                send({ type: 'CELL.HINT', value: null })
            },
          }
      return normalize.element({
        ...parts.cell.attrs,
        // 列身份与表头格发同一份：少了它，使用者按列写的样式只命中表头，
        // 同一列在表头与表体分到的余量就不一样，列边界跟着错开
        [ITEM_VALUE_ATTR]: cell.value,
        // 行表头列的格子报 rowheader：读屏念某一格时连着念出这一行的表头
        'role': isRowHeader(def, cell.row, cell.footer != null) ? 'rowheader' : 'gridcell',
        'aria-colindex': columnIndex.get(cell.value),
        'aria-colspan': colSpan,
        'aria-rowspan': rowSpan,
        'data-row-span': dataAttr(!!rowSpan),
        // 表头与脚注的格子不给 row，也就没有选中/禁用可言
        'data-selected': cell.row != null ? dataAttr(isSelected(cell.row)) : undefined,
        'data-disabled': cell.row != null ? dataAttr(isRowDisabled(cell.row)) : undefined,
        // 单元格级导航：表体格子是焦点落点，roving 只留锚点格在 Tab 序列内。格内控件落焦也记成这一格
        ...(cellMode && cell.row != null && cell.footer == null
          ? {
              tabindex: focusedRow === cell.row && focusedColumn === cell.value ? 0 : -1,
              // 每次落焦都记一次，不与现有锚点比对
              onFocusIn: () => send({ type: 'CELL.FOCUS', row: cell.row!, column: cell.value }),
            }
          : {}),
        // 与表头格同发：指示线要贯穿整张表，只画在列头上会看不出落到哪儿
        'data-dragging': dataAttr(draggingColumn === cell.value),
        'data-drop': dropSide(cell.value),
        'data-align': def?.align,
        ...truncateProps,
        ...sticky,
        ...(Object.keys(sizeStyle).length || Object.keys(spanStyle).length
          ? { style: { ...sticky.style as Record<string, unknown>, ...sizeStyle, ...spanStyle } }
          : {}),
      })
    },

    // 全选把手是三态的唯一载体；它不属于 roving 行组，自己占一个 Tab 位。
    // 名字无条件发：这一格默认没有内容，行内那颗把手又退出了可及树，
    // 缺了它读屏在整张表里找不到任何能操作选择的东西
    getSelectAllTriggerProps: () => {
      const pressing = press('select-all', !canSelectAll)
      return normalize.element({
        ...parts['select-all-trigger'].attrs,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；没有全选基数时不进
        ...pressing,
        'role': 'checkbox',
        // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'outline',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'aria-label': label.selectAll,
        'aria-checked': selectionState === 'checked' ? 'true' : selectionState === 'indeterminate' ? 'mixed' : 'false',
        // 角色节点是普通元素而非原生控件，禁用后仍要能被聚焦
        'aria-disabled': canSelectAll ? 'false' : 'true',
        'tabindex': 0,
        'data-state': selectionState,
        // 方框里的勾与半选杠由勾选标记配方画，常驻、按状态淡变
        'data-xh-check-mark': selectionState,
        'data-xh-check-mark-profile': 'box',
        'data-disabled': dataAttr(!canSelectAll),
        'onClick': () => {
          if (canSelectAll)
            send({ type: 'SELECTION.ALL_TOGGLE' })
        },
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          if (!isCommitKey(event) || !canSelectAll)
            return
          // 作者写成 <button> 时按键会被再合成一次 click，拦下默认行为，否则同一次按键切两回
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'SELECTION.ALL_TOGGLE' })
        },
      })
    },

    // 行内的两个把手退出可及树、不占 Tab 位：行自己已报 aria-selected 与 aria-expanded，
    // 每行多一个 Tab 位会让行级 roving 失效；键盘那一路由 Space 与左右方向键承担
    getRowSelectTriggerProps: row => normalize.element({
      ...parts['row-select-trigger'].attrs,
      ...rowState(row.value),
      'data-indeterminate': dataAttr(isIndeterminate(row.value)),
      // 把手不占 Tab 位，按压面主要为触屏而设；选择关停或行禁用时不进
      ...press(`row-select:${row.value}`, mode === 'none' || isRowDisabled(row.value)),
      // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'outline',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      // 方框里的勾由勾选标记配方画，常驻、按行的选中淡变（行的 data-state 另有展开的含义）
      // 级联下部分子行勾中的父行画半选横杠，与全选把手同一枚
      'data-xh-check-mark': isSelected(row.value) ? 'checked' : isIndeterminate(row.value) ? 'indeterminate' : 'unchecked',
      'data-xh-check-mark-profile': 'box',
      'aria-hidden': true,
      'tabindex': -1,
      'onClick': (event: MouseEvent) => {
        if (mode === 'none' || isRowDisabled(row.value))
          return
        // tabindex=-1 的节点是点得到焦点的：不显式接管，焦点会停在这个 aria-hidden 的把手上
        focusOwnerRow(event.currentTarget as HTMLElement)
        send({ type: 'ROW.SELECT', value: row.value, extend: event.shiftKey })
      },
    }),

    getColumnResizeTriggerProps: (column) => {
      const def = columnOf(column.value)
      // 可聚焦的 separator 是个 widget，读屏要一个数值。算不出 px 宽度（列宽写成
      // 百分比这类）就不认可改宽——键盘本来也动不了它，只让指针拖会留下一个
      // 读屏读不出、键盘够不着的半残控件
      const width = numericWidth(column.value, def)
      const resizable = !!def?.resizable && width != null
      const active = context.get('resizingColumn') === column.value
      return normalize.element({
        ...parts['column-resize-trigger'].attrs,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出能操作
        'role': 'separator',
        // 分隔条自身是竖的：它把左右两列分开
        'aria-orientation': 'vertical',
        'aria-label': label.columnResize(def?.label ?? column.value),
        'aria-valuenow': width ?? undefined,
        'aria-valuemin': resizable ? (def?.minWidth ?? TABLE_COLUMN_MIN_WIDTH) : undefined,
        'aria-valuemax': resizable ? def?.maxWidth : undefined,
        // 改宽把手自己占一个 Tab 位，不属于表体的 roving 行组；不可改宽的列退出 Tab 序列
        'tabindex': resizable ? 0 : -1,
        'aria-disabled': resizable ? 'false' : 'true',
        'data-disabled': dataAttr(!resizable),
        'data-resizing': dataAttr(active),
        // 不关掉这一轴的默认手势，触屏上手指一划就被系统收走（pointercancel）
        'style': { touchAction: resizable ? 'none' : undefined },
        'onPointerDown': (event: PointerEvent) => {
          // 只认主键：右键要弹上下文菜单，中键是自动滚动
          if (!resizable || event.button !== 0)
            return
          // 量一次真实列宽：列定义里的 width 可能没写、也可能是百分比这类算不出 px 的写法。
          // 事件处理器里碰 DOM 是允许的，渲染期才不许
          const trigger = event.currentTarget as HTMLElement | null
          const header = trigger?.closest<HTMLElement>('[data-scope="table"][data-part="column-header"]')
          if (!header)
            return
          event.preventDefault()
          send({
            type: 'COLUMN_RESIZE.START',
            columnId: column.value,
            startWidth: header.getBoundingClientRect().width,
            originX: event.clientX,
            snapshot: measureColumns(header),
          })
        },
        'onKeyDown': (event: KeyboardEvent) => {
          if (!resizable)
            return
          // 带 Ctrl/Cmd/Alt 的组合一律不归改宽管（Alt+方向键之类归浏览器与读屏）。
          // Shift 不在此列：它是大步，见下
          if (event.ctrlKey || event.metaKey || event.altKey)
            return
          const step = resizeStepFromKey(event.key, dir === 'rtl')
          if (step == null)
            return
          event.preventDefault()
          send({ type: 'COLUMN_RESIZE.STEP', columnId: column.value, delta: step * (event.shiftKey ? TABLE_COLUMN_LARGE_STEP : TABLE_COLUMN_STEP) })
        },
      })
    },

    getRowDragTriggerProps: (row) => {
      const draggable = rowReorderable && rowBlocked == null
      return normalize.element({
        ...parts['row-drag-trigger'].attrs,
        [ITEM_VALUE_ATTR]: row.value,
        // 把手对读屏隐藏、也不占 Tab 位：键盘那一路由表体上的 Alt + 上下键承担
        'aria-hidden': true,
        'tabindex': -1,
        'data-disabled': dataAttr(!draggable),
        'data-dragging': dataAttr(draggingRow === row.value),
        // 手势从按下那一刻就归拖动。这一小块地方因此不再跟着表格滚，
        // 换来的是触屏上拖得动——整行起手在触屏上做不到这件事
        'style': { touchAction: draggable ? 'none' : undefined },
        'onPointerDown': (event: PointerEvent) => {
          // 不看 rowBlocked：虚拟滚动那一条要量过才知道，把它放进守卫
          // 就等于判过一次再也回不来
          if (!rowReorderable || isRowDisabled(row.value) || event.button !== 0)
            return
          if (rowReorderReason(sort.length) != null)
            return
          const el = event.currentTarget as HTMLElement | null
          const body = el?.closest<HTMLElement>('[data-scope="table"][data-part="body"]')
          if (!body)
            return
          const rects = rowGroupRects(measureRowGroups(body))
          // 无条件写回：这一下量出来能拖，就把上一次记下的原因清掉
          const blocked = rects.length !== dataRows.length ? 'virtualized' : null
          send({ type: 'ROW.REORDER_BLOCKED', reason: blocked })
          if (blocked)
            return
          event.preventDefault()
          // tabindex=-1 的节点是点得到焦点的：不显式接管，焦点会停在这个 aria-hidden 的把手上。
          // 同一行里另外两个把手（选择、展开）也是这么做的
          focusOwnerRow(event.currentTarget as HTMLElement)
          send({
            type: 'ROW_DRAG.START',
            rowId: row.value,
            rects,
            originY: event.clientY,
            pointerId: event.pointerId,
            // 拖动源取把手所属的那一行：把手跟着行一起挪
            source: el?.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? null,
            // 把手是专门的拖动入口，意图无歧义：按下即拖，不等激活距离
            activate: true,
          })
        },
      })
    },

    getColumnDragTriggerProps: (column) => {
      const def = columnOf(column.value)
      // 可拖的判据由 draggableColumnIds 一处说了算：声明了 reorderable、不是冻结列、
      // 且与本列同处最长的那一段。不在段里的列产出一个报不可用的把手，
      // 而不是干脆不渲——列头的构成随拖动状态变会让 Tab 序列在拖动中跳动
      const draggable = draggableColumns.includes(column.value)
      return normalize.element({
        ...parts['column-drag-trigger'].attrs,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出能按
        'role': 'button',
        'aria-label': label.columnDrag(def?.label ?? column.value),
        // 与同一个列头里的改宽把手（role=separator）区分开：两个都答方向键，
        // 一个改宽一个换位，读屏得能说清按的是哪一个
        'aria-roledescription': label.columnDragRoleDescription,
        // 拖拽把手自己占一个 Tab 位，不属于表体的 roving 行组；不可拖的列退出 Tab 序列
        'tabindex': draggable ? 0 : -1,
        'aria-disabled': draggable ? 'false' : 'true',
        'data-disabled': dataAttr(!draggable),
        'data-dragging': dataAttr(draggingColumn === column.value),
        // 不关掉这一轴的默认手势，触屏上手指一划就被系统收走（pointercancel）
        'style': { touchAction: draggable ? 'none' : undefined },
        'onPointerDown': (event: PointerEvent) => {
          // 只认主键：右键要弹上下文菜单，中键是自动滚动
          if (!draggable || event.button !== 0)
            return
          const trigger = event.currentTarget as HTMLElement | null
          const header = trigger?.closest<HTMLElement>('[data-scope="table"][data-part="column-header"]')
          const row = header?.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? header?.parentElement
          if (!row)
            return
          // 量一次可拖列此刻的横向位置。事件处理器里碰 DOM 是允许的，渲染期才不许。
          // 快照全程不重量：重量会让「让位之后再判落点」自激振荡
          const boxes = new Map<string, { start: number, size: number }>()
          for (const el of row.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="column-header"]')) {
            const id = el.getAttribute(ITEM_VALUE_ATTR)
            if (id) {
              const rect = el.getBoundingClientRect()
              boxes.set(id, { start: rect.left, size: rect.width })
            }
          }
          event.preventDefault()
          send({
            type: 'COLUMN_DRAG.START',
            columnId: column.value,
            rects: columnDragRects(columns, id => boxes.get(id) ?? null),
            originX: event.clientX,
            pointerId: event.pointerId,
            // 拖动源取列头本身：把手是它的孩子，跟着它一起挪
            source: header ?? null,
          })
        },
        'onKeyDown': (event: KeyboardEvent) => {
          if (!draggable)
            return
          // 带 Ctrl/Cmd/Alt 的组合一律不归换位管（Alt+方向键之类归浏览器与读屏）
          if (event.ctrlKey || event.metaKey || event.altKey)
            return
          const intent = columnMoveIntentFromKey(event.key, dir === 'rtl')
          if (intent == null)
            return
          event.preventDefault()
          const target = columnMoveCommand(draggableColumns, column.value, intent)
          // 已经在段首/段末：挡住默认行为但不发事件，也不回绕——回绕会让人以为按坏了
          if (target)
            send({ type: 'COLUMN.MOVE_BY', columnId: column.value, target })
        },
      })
    },

    /**
     * 拖动过程只说给读屏听。
     *
     * 它必须渲在 root **之外**：root 是 role=grid，grid 的子节点只能是 row 与 rowgroup，
     * 塞一个活动区域进去是 aria-required-children（critical）——不带 role 也一样，
     * 无角色但带全局 aria 属性的节点照样被算进 owned。两个适配器都把它渲成 root 的兄弟。
     *
     * 也必须在拖动开始之前就在 DOM 上——读屏不播报后插入的节点。
     */
    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'role': 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'style': VISUALLY_HIDDEN_STYLE,
    }),

    getSortTriggerProps: (column) => {
      const def = columnOf(column.value)
      const sortable = !!def?.sortable
      const pressing = press(`sort:${column.value}`, !sortable)
      return normalize.element({
        ...parts['sort-trigger'].attrs,
        ...sortState(column.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        ...pressing,
        // 显式给角色：作者常写成 <span>，读屏听不出能按。
        // 当前排序方向由祖先 column-header 的 aria-sort 报出，不在这儿重复
        'role': 'button',
        // 钮不包列名：列名留在 column-header 上，钮里只有一枚箭头，名字得自己说清是给哪一列排序
        'aria-label': label.sort(def?.label ?? column.value),
        // 独立的定尺图标钮：接 Action Control icon 档、ghost 形态，与展开箭头同款——
        // 面与 0.97 按压由家族给，边长由皮肤钉在指示符档；悬停 / 按下面按表头 host 槽下发的淡底阶梯走
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        // 排序把手不属于 roving 行组，自己占一个 Tab 位；不可排序的列退出 Tab 序列
        'tabindex': sortable ? 0 : -1,
        'aria-disabled': sortable ? 'false' : 'true',
        'data-disabled': dataAttr(!sortable),
        // 按住 Shift 点是"追加到排序链"，裸点是"整条链换成这一列"
        'onClick': (event: MouseEvent) => {
          if (sortable)
            toggleSortOf(column.value, event.shiftKey)
        },
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          if (!isCommitKey(event) || !sortable)
            return
          event.preventDefault()
          toggleSortOf(column.value, event.shiftKey)
        },
      })
    },

    getExpandTriggerProps: row => normalize.element({
      ...parts['expand-trigger'].attrs,
      ...rowState(row.value),
      // 把手不占 Tab 位，按压面主要为触屏而设；不可展开或行禁用时不进
      ...press(`expand:${row.value}`, !metaOf(row.value)?.expandable || isRowDisabled(row.value)),
      // 定尺图标钮：接 Action Control icon 档、ghost 形态，面与按压由家族给，边长由皮肤钉在指示符档
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'aria-hidden': true,
      'tabindex': -1,
      'onClick': (event: MouseEvent) => {
        if (!metaOf(row.value)?.expandable || isRowDisabled(row.value))
          return
        focusOwnerRow(event.currentTarget as HTMLElement)
        send({ type: 'ROW.EXPAND_TOGGLE', value: row.value })
      },
    }),

    getExpandedRowProps: (row) => {
      const meta = metaOf(row.value)
      return normalize.element({
        ...parts['expanded-row'].attrs,
        'id': detailId(row.value),
        'role': 'row',
        // 详情行占一个真实行号：展开一行会把它后面所有行整体后移一位
        'aria-rowindex': detailRowIndex.get(row.value),
        // 详情行是所属数据行的下一层，且那一层只有它自己
        // 详情行恒是它所属数据行的下一层，独占一格
        'aria-level': hierarchical ? (metaIndex.get(row.value)?.level ?? 1) + 1 : undefined,
        'aria-posinset': hierarchical ? 1 : undefined,
        'aria-setsize': hierarchical ? 1 : undefined,
        // 收起只翻这一位，不卸载作者节点，详情里的输入框与滚动位置得留着
        'data-state': meta?.expanded ? 'open' : 'closed',
        // 详情行跟着所属数据行一起标：落点判定把两者算作一整块
        'data-dragging': dataAttr(draggingRow === row.value),
      })
    },

    // 两个状态节点不带 role：grid 系角色的子节点只能是 row 与 rowgroup；
    // 加载态的播报由 root 的 aria-busy 承担。节点常挂，只靠 hidden 显隐。
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'hidden': !showEmpty || undefined,
    }),

    // 只在还没有行时露面：环走加载环配方，随 data-loading 淡入并转；已有行时的重新取数不换成占位，
    // 表体原样留着、照常可操作，只由 root 报 aria-busy
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(showLoading),
      'hidden': !showLoading || undefined,
    }),

    // 取下一页的入口：摆在表尾，还有没有下一页归作者判定；这里只焊死取数在途点不动。
    // 它是铺满一行的独立动作条目（load-more trigger）：接 Action Control 的 row 档、ghost 形态，
    // 宽度由容器给、高度随内容、按下只换面不缩放；悬停 / 按下 / 禁用面与粗指针热区由家族给，档位随 size
    getLoadMoreTriggerProps: () => normalize.button({
      ...parts['load-more-trigger'].attrs,
      // Space / Enter 与触屏按住投影 data-pressed；取数在途原生 disabled，机器守卫同步不进
      ...press('load-more', loading),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'row',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      'disabled': loading || undefined,
      'data-loading': dataAttr(loading),
    }),
  }
}
