/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { SpanCover, SpanOrigin, TableConnectContext } from './table.connect.shared'
import type { TableApi, TableColumn, TableColumnBase, TableColumnSetting, TableHeaderCell, TablePressedKey, TableSchema, TableVisibleRow } from './table.types'
import {
  cascadeState,
  dataAttr,
  focusItem,
  hasCommandModifier,
  isDev,
  itemValue,
} from '@xihan-ui/core'
import { TABLE_EN_US } from '../locale/en-US'
import { pageForResize } from '../pagination/pagination.range'
import { assertCollectionVirtualizer } from '../shared/collection/virtual-collection'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { tableAnatomy } from './table.anatomy'
import { buildTableHeaderRows, orderColumnIds, resolveTableColumns, tableColumnAncestors, tableLeafColumns } from './table.columns'
import { tableBodyGetters } from './table.connect.body'
import { tableDragGetters } from './table.connect.drag'
import { tableExpandGetters } from './table.connect.expand'
import { tableFrameGetters } from './table.connect.frame'
import { tableHeaderGetters } from './table.connect.header'
import { tableRowGetters } from './table.connect.rows'
import { tableSelectionGetters } from './table.connect.selection'
import { spanSizeStyle } from './table.connect.shared'
import { tableToolbarGetters } from './table.connect.toolbar'
import { draggableColumnIds, rowReorderReason } from './table.drag'
import { tableCascades, tableSelectionMode } from './table.machine'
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

/** 这一列眼下的 px 宽度。偏好里的覆盖优先，两者都不是数字就返回 null。 */
function columnNumericWidth(
  override: string | number | undefined,
  defWidth: string | number | undefined,
): number | null {
  const raw = override ?? defWidth
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}

/** 数据驱动模式下没写宽度的数据列与序号列的伸缩基准，见 connectTable 里的 basisWidth。 */
const TABLE_DATA_COLUMN_BASIS = '8rem'
const TABLE_INDEX_COLUMN_BASIS = '4rem'

/** 表体用自滚视口的提醒只发一次。 */
let viewportScrollWarned = false

/** 把机器状态推导成表格的 api：先从 props 与 context 算出列、表头层、行序、选择、冻结、合并、拖动等派生事实，再交给各部件组生成属性。 */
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
  // 把表头格按（列 id、层号）建索引，列头据此查自己所在层的那一格
  for (const cell of headerRows.flat()) {
    const key = `${cell.id}\u0000${cell.level}`
    // 同一列同一层只认先出现的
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
  // 行表头：列的 rowHeader 是函数时按行问
  const isRowHeader = (def: TableColumnBase | undefined, rowId: string | undefined, footer: boolean): boolean => {
    const flag = def?.rowHeader
    // 不是函数：直接按布尔声明
    if (typeof flag !== 'function')
      return !!flag
    // 表尾格子没有数据行可问：按「表尾」处理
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
  // 行号 = 表头行数 + 可见序 + 1；数据行与详情行分开记，它们共用一个 id
  for (const row of visibleRows) {
    const index = headerRowCount + row.index + 1
    // 数据行同时记元信息，详情行只记行号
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
  // 树形表：序号走大纲编号（1 / 1.1 / 1.2）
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
  // 行序号：树形取大纲编号，平表取跨页连续的全局序号，不在可见数据行里时为空串
  const rowNumber = (rowId: string): string => {
    const outline = rowOutline.get(rowId)
    // 树形：用大纲编号
    if (outline)
      return outline
    const seq = rowPosition.get(rowId)
    // 不在可见数据行里：没有序号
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
    // 行首侧冻结列：从左往右累加宽度作为吸附偏移，遇到宽度未知的列，后面的偏移留空
    for (const def of columns) {
      // 不是行首侧冻结的列：跳过
      if (stickySideOf(def) !== 'start')
        continue
      // 前面的列宽都已知才记偏移
      if (acc != null)
        stickyInset.set(def.id, acc)
      acc = acc != null && insetWidth(def) != null ? acc + insetWidth(def)! : null
    }
    frozenStart = acc
    acc = 0
    // 行尾侧冻结列：从右往左累加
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
    // 行首侧最后一列与行尾侧第一列是紧挨滚动区的边界列
    if (startEdge)
      frozenEdges.add(startEdge.id)
    if (endEdge)
      frozenEdges.add(endEdge.id)
  }
  const scrollEdges = context.get('scrollEdges')
  // 冻结列的属性：没冻结只清掉标记；冻结的写侧别、是否边界列与吸附偏移
  const stickyAttrs = (def: TableColumnBase | undefined): Record<string, unknown> => {
    const side = stickySideOf(def)
    // 没冻结：不写偏移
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
  const spanKey = (rowId: string, columnId: string): string => `${rowId}\u0000${columnId}`
  const spanOrigins = new Map<string, SpanOrigin>()
  const spanCovers = new Map<string, SpanCover>()
  const cellSpan = prop('cellSpan')
  if (cellSpan) {
    // 数据行在可见序列里的位置；中间夹了详情行的两行不算相邻
    const runs: TableVisibleRow[][] = []
    let run: TableVisibleRow[] = []
    // 把可见数据行切成连续的段：夹着详情行的两行不算相邻
    for (const row of visibleRows) {
      // 数据行并入当前段，遇到详情行就结束当前段
      if (row.kind === 'data') {
        run.push(row)
      }
      else if (run.length) {
        runs.push(run)
        run = []
      }
    }
    // 收尾最后一段
    if (run.length)
      runs.push(run)
    let dataIndex = 0
    // 逐段逐格询问 cellSpan：起点记跨度，被盖住的格子记占位
    for (const segment of runs) {
      segment.forEach((row, r) => {
        const rowDef = rowDefById.get(row.id)
        const index = dataIndex + r
        columns.forEach((column, c) => {
          const key = spanKey(row.id, column.id)
          // 这一格已被前面的合并区盖住，或行定义找不到：不再询问
          if (spanCovers.has(key) || !rowDef)
            return
          const span = cellSpan({ row: rowDef, rowIndex: index, column, columnIndex: c })
          const rowSpan = Math.max(1, Math.min(Math.trunc(span?.rowSpan ?? 1) || 1, segment.length - r))
          const colSpan = Math.max(1, Math.min(Math.trunc(span?.colSpan ?? 1) || 1, columns.length - c))
          // 没有合并：不记
          if (rowSpan === 1 && colSpan === 1)
            return
          spanOrigins.set(key, { rowSpan, colSpan, rowIndex: dataRowIndex.get(row.id) ?? 0, columnId: column.id })
          // 标记合并区里除起点外的每一格；合并区最左一列的下面各行留占位保住宽度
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
  // 表尾合并：逐层逐格询问 footerCellSpan，记法同表体（纵向只在表尾行之间）
  if (footerCellSpan) {
    for (let level = 1; level <= footerRowCount; level++) {
      columns.forEach((column, c) => {
        const key = spanKey(footerSpanRow(level), column.id)
        // 这一格已被盖住：不再询问
        if (spanCovers.has(key))
          return
        const span = footerCellSpan({ level, column, columnIndex: c })
        const rowSpan = Math.max(1, Math.min(Math.trunc(span?.rowSpan ?? 1) || 1, footerRowCount - level + 1))
        const colSpan = Math.max(1, Math.min(Math.trunc(span?.colSpan ?? 1) || 1, columns.length - c))
        // 没有合并：不记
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
  // 量过行位才可能有接替：合并区起点行不在 DOM 里（只渲了一段）时，由区里第一条在场的行接替起点
  if (Object.keys(renderedRows).length > 0) {
    const rowIdAt = new Map<number, string>()
    // 数据行号 → 行 id
    for (const [id, index] of dataRowIndex) rowIdAt.set(index, id)
    for (const origin of spanOrigins.values()) {
      // 合并区只有一行，或起点行仍在场：不用接替
      if (origin.rowSpan < 2 || renderedRows[origin.rowIndex])
        continue
      // 从起点往下找第一条在场的行
      for (let index = origin.rowIndex + 1; index < origin.rowIndex + origin.rowSpan; index++) {
        const rowId = rowIdAt.get(index)
        // 这一行没渲出来：继续往下找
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
  // 某一格的合并信息：起点（含接替起点）给跨度，被盖住的标 covered，其余是 1×1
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
    // 往上收缩到最后一条已量到的行
    while (end > startRowIndex && !layout.rowBoxes[end])
      end--
    const last = layout.rowBoxes[end]
    // 起点行或终点行还没量到：先按普通格子排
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
    // 作者写了宽度，或不是数据驱动模式：照作者的；否则给数据驱动的统一基准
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
  // 列设置区的列定义：列 id 重复时取先出现的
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

  /** 把手长在单元格里，拿不到行元素，只能就地往上找最近的那个。 */
  const rowElOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.row.selector)

  // 把焦点交给某个行元素并上报焦点锚点；拿不到行 id 就不动
  const focusValue = (el: HTMLElement | null): void => {
    const next = itemValue(el)
    // 不是带行 id 的元素：不动
    if (next == null)
      return
    focusItem(el)
    send({ type: 'ROW.FOCUS', value: next })
  }

  /** 把焦点交给某个把手所在的那一行：把手自己 tabindex=-1，点它不该把焦点留在把手上。 */
  const focusOwnerRow = (el: HTMLElement): void => {
    focusValue(rowElOf(el))
  }

  // 按压通道：七个可按部件共用一个机器，真源是 context 里「正被按住的那一个」（按部件键记），各自合成一份
  // 跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 部件自身的禁用（行禁用、列不可排序、全选无基数）只有 connect 知道，随 PRESS.START 带给机器的 canPress 守卫
  const pressedKey = context.get('pressed')
  const press = (key: TablePressedKey, disabled: boolean): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressedKey === key,
    isPressed: () => context.get('pressed') === key,
    start: () => send({ type: 'PRESS.START', key, disabled }),
    end: () => send({ type: 'PRESS.END', key }),
  })

  /** 排序把手与全选把手共用：确认键要拦下默认行为。 */
  const isCommitKey = (event: KeyboardEvent): boolean =>
    (event.key === 'Enter' || event.key === ' ') && !hasCommandModifier(event)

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

  /** 详情行的 id：展开把手与行都靠它指向同一段详情内容。 */
  const detailId = (value: string): string => scope.partId(tableAnatomy.name, `expanded-row:${encodeURIComponent(value)}`)

  // 各部件组共读的上下文：上面推导出的事实与辅助原样交过去，部件组不再从 service 另行推导
  const ctx: TableConnectContext<T> = {
    service,
    normalize,
    context,
    prop,
    send,
    label,
    ids,
    columns,
    filterValue,
    headerRowCount,
    headerCells,
    headerCellFirst,
    columnIndex,
    columnOf,
    numericWidth,
    hasWidthOverride,
    basisWidth,
    spanColumnsStyle,
    sortDirection,
    sortPriority,
    toggleSortOf,
    frozenStyle,
    scrollEdges,
    stickyAttrs,
    sort,
    visibleRows,
    dataRows,
    nested,
    hierarchical,
    parentRows,
    metaIndex,
    dataRowIndex,
    detailRowIndex,
    rowPosition,
    rowSetSize,
    rowCount,
    footerRowCount,
    metaOf,
    isRowHeader,
    isRowDisabled,
    rowState,
    detailId,
    spanKey,
    spanOrigins,
    spanCovers,
    spanRelays,
    footerSpanRow,
    rowSpanStyle,
    cellHint,
    mode,
    selectionState,
    canSelectAll,
    isSelected,
    isIndeterminate,
    settingDefs,
    hiddenColumns,
    canToggleColumn,
    draggableColumns,
    draggingColumn,
    dropSide,
    rowReorderable,
    draggingRow,
    rowBlocked,
    rowDropSide,
    loop,
    cellMode,
    dir,
    focusedRow,
    focusedColumn,
    anchor,
    virtualizer,
    focusValue,
    focusOwnerRow,
    loading,
    stickyHeader,
    stickyFooter,
    isEmpty,
    showLoading,
    showEmpty,
    press,
    isCommitKey,
  }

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
    // 某一格的显示文字：只有数据驱动模式下才有记录，找不到列或记录时为空串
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

    // 部件的取属性函数按部件组分在 table.connect.<组>.ts 里，各组只读上面那份上下文
    ...tableFrameGetters(ctx),
    ...tableToolbarGetters(ctx),
    ...tableHeaderGetters(ctx),
    ...tableBodyGetters(ctx),
    ...tableRowGetters(ctx),
    ...tableSelectionGetters(ctx),
    ...tableExpandGetters(ctx),
    ...tableDragGetters(ctx),
  }
}
