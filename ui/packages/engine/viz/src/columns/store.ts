/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据仓：每个字段一列 Float64Array，缺失写 NaN。已写入的行只有最后一行能改写（正在形成的那根 K 线），
// 其余行写入后不变，分块极值与合并缓存对整块永久有效。有上限时物理容量是上限加一段余量，
// 数据段追到尾就整段挪回开头：视图始终连续、零拷贝，挪动摊到每次追加是常数。

import { invalidArgument } from '../errors'

/** 一格的值：数与日期（取时间值）；null、undefined 与非有限数写成缺失（NaN）。 */
export type ColumnValue = number | Date | null | undefined

/** 按字段给出的一行；没声明过的字段不读。 */
export type ColumnRow = Readonly<Record<string, ColumnValue>>

/** 列式数据的只读面：图表只读它。 */
export interface ColumnSource {
  /** 字段，按声明次序。 */
  readonly fields: readonly string[]
  /** 行数。 */
  readonly length: number
  /** 首行的序号：滑出窗口与被 shift 掉的行数。行的序号 = start + 下标，数据滑动时同一行的序号不变。 */
  readonly start: number
  /** 内容版本：每次追加、改写末行、删头、清空都加一。 */
  readonly version: number
  /** 清空时加一：序号不回退，但此前按序号缓存的东西全部作废。 */
  readonly epoch: number
  /** 一列的零拷贝视图，长度等于 length；下一次变化后失效，要用时重新取。字段没声明过时为 undefined。 */
  readonly column: (field: string) => Float64Array | undefined
  /** 变化时同步通知；返回退订函数。 */
  readonly subscribe: (listener: () => void) => () => void
}

export interface ColumnStoreOptions {
  readonly fields: readonly string[]
  /** 最多保留的行数：追加超出时从头部挤掉最旧的行（滑动窗口）；缺省不设上限、按需扩容。 */
  readonly capacity?: number
  /** 初始数据：字段 → 等长的数组；不设上限时 Float64Array 直接接管、不复制。 */
  readonly columns?: Readonly<Record<string, ArrayLike<number>>>
}

/** 可追加的列式数据仓。 */
export interface ColumnStore extends ColumnSource {
  /** 行数上限；不设上限为 null。 */
  readonly capacity: number | null
  /** 追加一行或多行；一次调用只通知一次。 */
  readonly append: (rows: ColumnRow | readonly ColumnRow[]) => void
  /** 按列追加：各列等长，没给的字段写缺失；一次调用只通知一次。 */
  readonly appendColumns: (columns: Readonly<Record<string, ArrayLike<number>>>) => void
  /** 改写最后一行：没写的字段保持原值。没有行时报错。 */
  readonly setLast: (row: ColumnRow) => void
  /** 从头部删掉 count 行（超过行数时删光）；按时间保留时先二分出位置。 */
  readonly shift: (count: number) => void
  /** 清空；序号接着往后数，epoch 加一。 */
  readonly clear: () => void
}

/** 不设上限时的初始物理容量。 */
const INITIAL_SIZE = 1024
/** 有上限时余量的下限：挪回开头至少隔这么多次追加才发生一次。 */
const MIN_SLACK = 1024

/** 一格的值写成数：日期取时间值，缺失与非有限数写 NaN，其余类型报错。 */
function cell(value: unknown, field: string): number {
  // 缺失写成 NaN
  if (value == null)
    return Number.NaN
  // 数值：非有限数（Infinity）也写成 NaN
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : Number.NaN
  // 日期：取时间值，无效日期写成 NaN
  if (value instanceof Date) {
    const time = value.valueOf()
    return Number.isFinite(time) ? time : Number.NaN
  }
  throw invalidArgument('列式数据只收数与日期', { field, value })
}

/** 值是不是列式数据：有字段表、列视图与订阅，且不是数组。 */
export function isColumnSource(value: unknown): value is ColumnSource {
  // 数组、null 与非对象都不是列式数据
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false
  const candidate = value as Partial<ColumnSource>
  return Array.isArray(candidate.fields) && typeof candidate.column === 'function' && typeof candidate.subscribe === 'function'
}

/** 建一个列式数据仓。字段须是不重复的非空字符串，上限须是正整数，初始各列须等长。 */
export function createColumnStore(options: ColumnStoreOptions): ColumnStore {
  const fields = Object.freeze([...options.fields])
  // 至少要有一个字段
  if (fields.length === 0)
    throw invalidArgument('列式数据至少要有一个字段', { fields })
  const slots = new Map<string, number>()
  fields.forEach((field, i) => {
    // 字段名必须是非空字符串
    if (typeof field !== 'string' || field === '')
      throw invalidArgument('字段名必须是非空字符串', { field })
    // 字段名不能重复
    if (slots.has(field))
      throw invalidArgument('字段名重复', { field })
    slots.set(field, i)
  })
  const capacity = options.capacity ?? null
  // 上限要是正整数
  if (capacity !== null && !(Number.isInteger(capacity) && capacity > 0))
    throw invalidArgument('capacity 必须是正整数', { capacity })
  const ceiling = capacity === null ? Number.POSITIVE_INFINITY : capacity + Math.max(MIN_SLACK, Math.ceil(capacity / 4))

  let buffers: Float64Array[]
  let head = 0
  let length = 0
  let start = 0
  let version = 0
  let epoch = 0
  const listeners = new Set<() => void>()
  /** 视图按版本缓存：同一版本里反复取同一列不新建视图。 */
  let viewsAt = -1
  const views = new Map<string, Float64Array>()

  // —— 初始数据 ——
  const initial = options.columns ?? {}
  const given = Object.keys(initial)
  // 初始数据里的字段都必须是声明过的
  for (const field of given) {
    // 没声明的字段
    if (!slots.has(field))
      throw invalidArgument('初始数据里的字段没有声明', { field })
  }
  const lengths = new Set(given.map(field => (initial[field] as ArrayLike<number>).length))
  // 各列长度不一致
  if (lengths.size > 1)
    throw invalidArgument('初始数据的各列必须等长', { lengths: [...lengths] })
  const count = lengths.size === 0 ? 0 : [...lengths][0] as number
  if (capacity === null) {
    // 不设上限：Float64Array 直接接管（写满后追加时再复制扩容），其余按数值拷进来
    buffers = fields.map((field) => {
      const source = initial[field]
      // 初始列恰好是 Float64Array：直接接管，不复制
      if (source instanceof Float64Array && count > 0)
        return source
      const out = new Float64Array(Math.max(INITIAL_SIZE, count))
      // 其余情况按数值拷进来，缺这一列的补 NaN
      for (let i = 0; i < count; i++)
        out[i] = source ? cell(source[i], field) : Number.NaN
      return out
    })
    length = count
  }
  else {
    // 设了上限：只留最后 capacity 行，前面的行算作已滑出窗口
    const kept = Math.min(count, capacity)
    const skipped = count - kept
    const size = Math.min(ceiling, Math.max(INITIAL_SIZE, kept))
    buffers = fields.map((field) => {
      const source = initial[field]
      const out = new Float64Array(size)
      // 只拷最后 capacity 行
      for (let i = 0; i < kept; i++)
        out[i] = source ? cell(source[skipped + i], field) : Number.NaN
      return out
    })
    length = kept
    start = skipped
  }

  /** 物理容量。 */
  const physical = (): number => (buffers[0] as Float64Array).length

  /** 数据段整段挪到新的物理容量里（扩容）或挪回开头（有上限时的滑动）。 */
  const relocate = (size: number): void => {
    buffers = buffers.map((buffer) => {
      // 容量不变（有上限时的滑动）：原地把数据段挪回缓冲开头
      if (size === buffer.length) {
        buffer.copyWithin(0, head, head + length)
        return buffer
      }
      const next = new Float64Array(size)
      next.set(buffer.subarray(head, head + length))
      return next
    })
    head = 0
  }

  /** 保证尾部还能再写一行。 */
  const room = (): void => {
    // 尾部还有空位：不用动
    if (head + length < physical())
      return
    // 没有上限：物理容量翻倍
    if (capacity === null) {
      relocate(Math.max(INITIAL_SIZE, physical() * 2))
      return
    }
    // 有上限：物理容量没到顶先扩；到顶了整段挪回开头（此时 length ≤ capacity，余量里一定放得下）
    const size = physical() < ceiling ? Math.min(ceiling, Math.max(INITIAL_SIZE, physical() * 2)) : physical()
    relocate(size)
  }

  /** 行数超出上限时从头部挤掉最旧的行。 */
  const evict = (): void => {
    // 有上限且超出：从头部丢掉最旧的行，head 与 start 同步前移
    if (capacity !== null && length > capacity) {
      const over = length - capacity
      head += over
      start += over
      length = capacity
    }
  }

  // 数据变动一次：版本加一，并通知所有订阅者；遍历副本，回调里取消订阅也安全
  const notify = (): void => {
    version += 1
    // 逐个通知订阅者
    for (const listener of [...listeners])
      listener()
  }

  // 在尾部写一行：每个字段转成数，行里没给的字段写 NaN
  const writeRow = (row: ColumnRow): void => {
    // 一行必须是对象
    if (typeof row !== 'object' || row === null)
      throw invalidArgument('一行必须是对象', { row })
    room()
    const at = head + length
    // 逐字段写入
    for (let f = 0; f < fields.length; f++) {
      const field = fields[f] as string
      const buffer = buffers[f] as Float64Array
      buffer[at] = cell(row[field], field)
    }
    length += 1
    evict()
  }

  const store: ColumnStore = {
    fields,
    capacity,
    // 当前行数
    get length() {
      return length
    },
    // 窗口起点的序号：已滑出窗口的行数
    get start() {
      return start
    },
    // 数据每变动一次加一，用于判断视图缓存是否过期
    get version() {
      return version
    },
    // 清空的次数，极值索引等据此丢掉缓存
    get epoch() {
      return epoch
    },
    // 返回字段的列视图（不复制的子数组）；字段没声明返回 undefined
    column(field) {
      const slot = slots.get(field)
      // 字段没声明
      if (slot === undefined)
        return undefined
      // 数据变过了：视图缓存全部作废
      if (viewsAt !== version) {
        views.clear()
        viewsAt = version
      }
      let view = views.get(field)
      // 这个版本里还没建过这一列的视图
      if (!view) {
        view = (buffers[slot] as Float64Array).subarray(head, head + length)
        views.set(field, view)
      }
      return view
    },
    // 订阅变动，返回取消订阅的函数
    subscribe(listener) {
      // 回调必须是函数
      if (typeof listener !== 'function')
        throw invalidArgument('订阅的回调必须是函数', { listener })
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    // 追加一行或多行，追加完通知一次
    append(rows) {
      const list = Array.isArray(rows) ? rows as readonly ColumnRow[] : [rows as ColumnRow]
      // 空数组：什么也不做，不通知
      if (list.length === 0)
        return
      // 逐行写入
      for (const row of list)
        writeRow(row)
      notify()
    },
    // 按列追加：各列等长、字段都是声明过的，缺的列补 NaN，追加完通知一次
    appendColumns(columns) {
      const names = Object.keys(columns)
      // 逐个检查给出的字段
      for (const field of names) {
        // 字段没声明
        if (!slots.has(field))
          throw invalidArgument('追加的字段没有声明', { field })
      }
      const sizes = new Set(names.map(field => (columns[field] as ArrayLike<number>).length))
      // 各列长度不一致
      if (sizes.size > 1)
        throw invalidArgument('按列追加时各列必须等长', { lengths: [...sizes] })
      const n = sizes.size === 0 ? 0 : [...sizes][0] as number
      // 没有数据可追加
      if (n === 0)
        return
      const sources = fields.map(field => columns[field])
      // 逐行追加
      for (let i = 0; i < n; i++) {
        room()
        const at = head + length
        // 逐字段写入，没给的列写 NaN
        for (let f = 0; f < fields.length; f++) {
          const source = sources[f]
          const buffer = buffers[f] as Float64Array
          buffer[at] = source ? cell(source[i], fields[f] as string) : Number.NaN
        }
        length += 1
        evict()
      }
      notify()
    },
    // 改写最后一行：只写行里给出的字段，其余字段保持不变
    setLast(row) {
      // 没有行可改写
      if (length === 0)
        throw invalidArgument('没有行可改写', {})
      // 一行必须是对象
      if (typeof row !== 'object' || row === null)
        throw invalidArgument('一行必须是对象', { row })
      const at = head + length - 1
      // 逐字段检查
      for (let f = 0; f < fields.length; f++) {
        const field = fields[f] as string
        const buffer = buffers[f] as Float64Array
        // 行里没给的字段不改
        if (Object.hasOwn(row, field))
          buffer[at] = cell(row[field], field)
      }
      notify()
    },
    // 丢掉头部 count 行（它们滑出窗口，序号起点前移）
    shift(count) {
      // 行数必须是非负整数
      if (!(Number.isInteger(count) && count >= 0))
        throw invalidArgument('shift 的行数必须是非负整数', { count })
      const n = Math.min(count, length)
      // 一行都不丢：不通知
      if (n === 0)
        return
      head += n
      start += n
      length -= n
      // 全丢空了：head 回到缓冲开头
      if (length === 0)
        head = 0
      notify()
    },
    // 清空所有行：序号起点前移到它们之后（序号不回退），epoch 加一让依赖缓存失效
    clear() {
      start += length
      length = 0
      head = 0
      epoch += 1
      notify()
    },
  }
  return Object.freeze(store)
}
