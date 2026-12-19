/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 数据驱动模式：给了 data 时，当前页的记录、行定义与筛过的总条数都由这里算出。
// 筛选、排序与切页都是 (data, 列定义, 排序链, 筛选值, 页码) 的纯函数；机器与 connect 都经 tableRowDefs 取行，
// 结果按这几样输入的身份缓存一份：两次求值之间都没换时直接拿上一份，一万条不必每次重排。
// 远程模式下这三步归服务端：data 原样就是这一页，总条数取宿主报的 recordCount，这里只算页数与夹页码。

import type { ContextFacade, PropFn } from '@xihan-ui/core'
import type { TableColumnBase, TableFilterValue, TableRecord, TableRowDef, TableSchema, TableSortDescriptor } from './table.types'
import { tableLeafColumns } from './table.columns'
import { flattenTableRows } from './table.rows'

/** 数据驱动模式开了分页时缺省的每页条数，与分页组件同一个数。 */
export const TABLE_DEFAULT_PAGE_SIZE = 10

const EMPTY_COLUMNS: readonly TableColumnBase[] = []
const EMPTY_ROWS: readonly TableRowDef[] = []

/** 数据驱动模式算出来的一页。 */
export interface TableDataView {
  /** 当前页的记录：筛过、排过序，开了分页时只有这一页。 */
  readonly records: readonly TableRecord[]
  /** 与 records 一一对应的行定义。 */
  readonly rows: readonly TableRowDef[]
  /** 筛过之后的总条数。 */
  readonly count: number
  /** 夹到有效范围的页码；不分页时恒为 1。 */
  readonly page: number
  /** 总页数，至少 1；不分页时恒为 1。 */
  readonly pageCount: number
  /** 生效的每页条数，至少 1；不分页时为 0。 */
  readonly pageSize: number
  /** 行 id → 记录，整份 data 的（不止当前页）。 */
  readonly byId: ReadonlyMap<string, TableRecord>
}

/** 一列读记录里的哪个字段：没写 field 即列 id，写了 null 是不读字段的列。 */
export function tableColumnField(column: Pick<TableColumnBase, 'id' | 'field'>): string | null {
  return column.field === undefined ? column.id : column.field
}

/** 取一列在记录里的值；不读字段的列恒为 undefined。 */
export function tableColumnValue(record: TableRecord, column: Pick<TableColumnBase, 'id' | 'field'>): unknown {
  const field = tableColumnField(column)
  return field == null ? undefined : record[field]
}

/** 格子里显示的文字：列的 format 优先，没有就把字段值转成字符串，空值显示为空。 */
export function tableCellText(record: TableRecord, column: TableColumnBase): string {
  const value = tableColumnValue(record, column)
  // 列给了 format：用它出文字
  if (column.format)
    return column.format(value, record)
  return value == null ? '' : String(value)
}

/** 记录的行 id：rowKey 是函数就问它，是字段名就取那个字段；取不到时退回它在 data 里的下标。 */
function rowIdOf(record: TableRecord, index: number, rowKey: TableSchema['props']['rowKey']): string {
  // rowKey 是函数：问它取行 id
  if (typeof rowKey === 'function')
    return rowKey(record)
  const raw = record[rowKey ?? 'id']
  return raw == null ? String(index) : String(raw)
}

const isEmpty = (value: unknown): boolean => value == null || value === ''

let collator: Intl.Collator | null = null

/**
 * 两个字段值比大小（升序）：数字与日期按大小，布尔按 false 在前，其余按字符串比，数字串按数值序。
 * 空值不在这里比：调用方把它们恒排在最后。
 */
export function tableCompareValues(a: unknown, b: unknown): number {
  // 数字、日期、布尔按值比；其余按字符串比（数字串按数值序）
  if (typeof a === 'number' && typeof b === 'number')
    return a - b
  if (a instanceof Date && b instanceof Date)
    return a.getTime() - b.getTime()
  if (typeof a === 'boolean' && typeof b === 'boolean')
    return Number(a) - Number(b)
  collator ??= new Intl.Collator(undefined, { numeric: true })
  return collator.compare(String(a), String(b))
}

/** 这一列有没有命中勾选的筛选值。 */
function matchesFilter(record: TableRecord, column: TableColumnBase, values: readonly string[]): boolean {
  // 列自带 filter：交给它判
  if (column.filter)
    return column.filter(record, values)
  const value = tableColumnValue(record, column)
  // 字段值是数组：任一项命中勾选值即算命中
  if (Array.isArray(value))
    return value.some(item => values.includes(String(item)))
  return values.includes(value == null ? '' : String(value))
}

/** 按排序链比两条记录：链上逐环比，前一环分出高下就不看后面；没声明 sortable 的列不参与。 */
function compareRecords(a: TableRecord, b: TableRecord, chain: readonly { column: TableColumnBase, desc: boolean }[]): number {
  // 按排序链逐环比，前一环分出高下就不看后面
  for (const { column, desc } of chain) {
    let diff: number
    // 列自带 compare：用它比
    if (column.compare) {
      diff = column.compare(a, b)
    }
    else {
      const left = tableColumnValue(a, column)
      const right = tableColumnValue(b, column)
      // 空值无论升降都排最后：倒过来排时不能把它们翻到最前面
      if (isEmpty(left) || isEmpty(right)) {
        // 一边为空：空值无论升降都排最后；两边都空这一环算平
        if (isEmpty(left) !== isEmpty(right))
          return isEmpty(left) ? 1 : -1
        continue
      }
      diff = tableCompareValues(left, right)
    }
    // 这一环分出高下：降序取反
    if (diff !== 0)
      return desc ? -diff : diff
  }
  return 0
}

export interface TableDataInput {
  readonly data: readonly TableRecord[]
  /** 作者给的列定义（可带分组），筛选与排序只认叶子列。 */
  readonly columns: readonly TableColumnBase[]
  readonly rowKey?: TableSchema['props']['rowKey']
  readonly sort: readonly TableSortDescriptor[]
  readonly filterValue: TableFilterValue
  readonly paginate: boolean
  readonly page: number
  readonly pageSize: number
  /** 远程模式：不筛、不排、不切，data 原样就是这一页。缺省 false。 */
  readonly remote?: boolean
  /** 远程模式下宿主报的总条数；缺省取 data 的条数。本地模式不读。 */
  readonly recordCount?: number
}

/** 远程模式的总条数：宿主报的非负整数，没报（或报得不成数）时取这一页的条数。 */
function remoteCount(recordCount: number | undefined, fallback: number): number {
  return recordCount != null && Number.isFinite(recordCount) ? Math.max(0, Math.trunc(recordCount)) : fallback
}

/** 筛、排、切一页。纯函数，不缓存；机器与 connect 经 tableDataViewOf 取带缓存的那一份。 */
export function computeTableDataView(input: TableDataInput): TableDataView {
  const keyed = input.data.map((record, index) => ({ record, id: rowIdOf(record, index, input.rowKey) }))
  const byId = new Map(keyed.map(entry => [entry.id, entry.record]))
  // 远程模式：data 已经是服务端处理好的这一页，不再自己筛、排、切
  if (input.remote)
    return pagedView(keyed, remoteCount(input.recordCount, keyed.length), input, byId, false)

  // 本地模式三步：按勾选值筛选（每一列都要命中）→ 按排序链稳定排序 → 切页
  const leaves = tableLeafColumns(input.columns)
  const byColumn = new Map(leaves.map(column => [column.id, column]))
  const filters = Object.entries(input.filterValue).flatMap(([id, values]) => {
    const column = byColumn.get(id)
    return column && values.length > 0 ? [{ column, values }] : []
  })
  const filtered = filters.length === 0
    ? keyed
    : keyed.filter(entry => filters.every(({ column, values }) => matchesFilter(entry.record, column, values)))

  const chain = input.sort.flatMap((descriptor) => {
    const column = byColumn.get(descriptor.id)
    return column?.sortable ? [{ column, desc: descriptor.direction === 'desc' }] : []
  })
  // 排序是稳定的：比不出高下的保持 data 里的先后
  const sorted = chain.length === 0 ? filtered : [...filtered].sort((a, b) => compareRecords(a.record, b.record, chain))
  return pagedView(sorted, sorted.length, input, byId, true)
}

interface KeyedRecord {
  readonly record: TableRecord
  readonly id: string
}

/**
 * 开了分页时算页数、夹页码；slice 为真时按页切出这一页（本地模式），为假时 entries 原样就是这一页（远程模式）。
 * 页数按 count 算，至少 1 页。
 */
function pagedView(
  entries: readonly KeyedRecord[],
  count: number,
  input: Pick<TableDataInput, 'paginate' | 'page' | 'pageSize'>,
  byId: ReadonlyMap<string, TableRecord>,
  slice: boolean,
): TableDataView {
  let page = 1
  let pageCount = 1
  let pageSize = 0
  let paged = entries
  // 开了分页才算页数、夹页码
  if (input.paginate) {
    pageSize = Math.max(1, Math.trunc(input.pageSize) || TABLE_DEFAULT_PAGE_SIZE)
    pageCount = Math.max(1, Math.ceil(count / pageSize))
    page = Math.min(Math.max(1, Math.trunc(input.page) || 1), pageCount)
    // 本地模式才切片；远程模式 entries 本身就是这一页
    if (slice)
      paged = entries.slice((page - 1) * pageSize, page * pageSize)
  }
  return {
    records: paged.map(entry => entry.record),
    rows: paged.map(entry => ({ id: entry.id })),
    count,
    page,
    pageCount,
    pageSize,
    byId,
  }
}

interface CacheEntry {
  readonly input: Omit<TableDataInput, 'data'>
  readonly view: TableDataView
}

/** 按 data 的身份各记最后一份：同一份 data 喂给几张表时互不挤掉。 */
const cache = new WeakMap<readonly TableRecord[], CacheEntry>()

/** 比较除 data 外的输入引用是否都没变。 */
function sameInput(a: Omit<TableDataInput, 'data'>, b: Omit<TableDataInput, 'data'>): boolean {
  return a.columns === b.columns && a.rowKey === b.rowKey && a.sort === b.sort && a.filterValue === b.filterValue
    && a.paginate === b.paginate && a.page === b.page && a.pageSize === b.pageSize
    && a.remote === b.remote && a.recordCount === b.recordCount
}

type DataSource = Readonly<{ prop: PropFn<TableSchema>, context: Pick<ContextFacade<TableSchema>, 'get'> }>

/** 数据驱动模式这一刻的那一页；没给 data 时为 null。 */
export function tableDataViewOf({ prop, context }: DataSource): TableDataView | null {
  const data = prop('data')
  // 没给 data：不是数据驱动模式
  if (!data)
    return null
  const input: Omit<TableDataInput, 'data'> = {
    columns: prop('columns') ?? EMPTY_COLUMNS,
    rowKey: prop('rowKey'),
    sort: context.get('sort'),
    filterValue: context.get('filterValue'),
    paginate: !!prop('pagination'),
    page: context.get('page'),
    pageSize: context.get('pageSize'),
    remote: !!prop('remote'),
    recordCount: prop('recordCount'),
  }
  const hit = cache.get(data)
  // 同一份 data 且输入没变：直接用缓存
  if (hit && sameInput(hit.input, input))
    return hit.view
  const view = computeTableDataView({ ...input, data })
  cache.set(data, { input, view })
  return view
}

/** 行定义的唯一取法：数据驱动模式由 data 推出当前页的行，否则就是 rows。 */
export function tableRowDefs(source: DataSource): readonly TableRowDef[] {
  return tableDataViewOf(source)?.rows ?? source.prop('rows') ?? EMPTY_ROWS
}

/**
 * 可见数据行的条数，标准结构开了虚拟化时 Virtualizer 的 count 取它。
 * 不经 connect 求值：connect 要读 virtualizer 这条桥，桥又要读 Virtualizer 的条数，两边互相取值会成环。
 */
export function tableVisibleDataRowCount(source: DataSource): number {
  return flattenTableRows(tableRowDefs(source), source.context.get('expandedValue')).filter(row => row.kind === 'data').length
}
