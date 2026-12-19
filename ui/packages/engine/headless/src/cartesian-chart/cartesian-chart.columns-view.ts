/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的列视图段：可见系列的零拷贝列与按字段缓存的极值索引，升序只核新写入的那一段。

import type { ColumnSource, ExtentIndex } from '@xihan-ui/viz/columns'
import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianColumnsSpec } from './cartesian-chart.columns-normalize'
import type { CartesianSeriesSpec } from './cartesian-chart.normalize'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { createExtentIndex, isAscending } from '@xihan-ui/viz/columns'

/** 一个可见系列在列式数据里的列：零拷贝的视图，下一次数据变化后重取。 */
export interface CartesianColumnSeries {
  readonly spec: CartesianSeriesSpec
  /** 自变量：共用的有序列，或散点自己的 x。 */
  readonly x: Float64Array
  /** 数值：K 线是收盘，区间带是上沿。 */
  readonly y: Float64Array
  /** 区间带的下沿；不是区间为 null。 */
  readonly low: Float64Array | null
  readonly ohlc: { readonly open: Float64Array, readonly high: Float64Array, readonly low: Float64Array, readonly close: Float64Array } | null
  readonly size: Float64Array | null
  readonly color: Float64Array | null
  /** 柱按两个字段的涨跌取色：[from, to]。 */
  readonly trend: readonly [Float64Array, Float64Array] | null
  /** 数值轴要盖住的两端：K 线取最低与最高，区间带取下沿与上沿，其余取数值。 */
  readonly extent: ExtentIndex
  /** 散点自己的 x 的两端；共用有序自变量的系列为 null。 */
  readonly xExtent: ExtentIndex | null
  /** 按值着色与气泡大小的值域；没有为 null。 */
  readonly colorExtent: ExtentIndex | null
  readonly sizeExtent: ExtentIndex | null
}

/** 一个系列在某个位置上有没有数据：自变量与数值都是有限数才算。散点的自变量可以缺失，那一行不画、不可聚焦，也不进摘要。 */
export function columnsHasAt(s: CartesianColumnSeries, p: number): boolean {
  return Number.isFinite(s.y[p] as number) && Number.isFinite(s.x[p] as number)
}

export interface CartesianColumns {
  readonly spec: CartesianColumnsSpec
  readonly version: number
  /** 首行的序号：数据引用的 index 就是序号，数据滑动时同一行的引用不变。 */
  readonly start: number
  readonly length: number
  /** 共用的有序自变量列；只有散点时为 null。 */
  readonly key: Float64Array | null
  readonly visible: readonly CartesianColumnSeries[]
  /** 规格之外的问题：共用的自变量不是升序。 */
  readonly issues: readonly ChartSpecIssue[]
}

/** 跨数据版本的状态：极值索引按字段缓存，升序只核新写入的那一段。 */
interface ColumnsMemory {
  source: ColumnSource | null
  epoch: number
  extents: Map<string, ExtentIndex>
  /** 核过的升序截到哪个序号（不含）。 */
  checkedEnd: number
  /** 最早一处乱序的序号；没有为 null。 */
  unsortedAt: number | null
}

/** 按字段名取一列；字段名为空或数据仓里没有这一列时为 null。 */
function column(source: ColumnSource, field: string | undefined): Float64Array | null {
  return field == null ? null : source.column(field) ?? null
}

/** 建列视图：每个图表实例一个，放在管线里。 */
export function createColumnsDeriver(): (spec: CartesianColumnsSpec, version: number, hidden: readonly string[]) => CartesianColumns {
  const memory: ColumnsMemory = { source: null, epoch: -1, extents: new Map(), checkedEnd: 0, unsortedAt: null }
  // 取（首次则建）一对列的区间极值索引，按「低列|高列」缓存
  const extentOf = (source: ColumnSource, low: string, high: string): ExtentIndex => {
    const key = `${low}|${high}`
    let index = memory.extents.get(key)
    // 首次用到这一对列才建
    if (!index) {
      index = createExtentIndex(source, low, high)
      memory.extents.set(key, index)
    }
    return index
  }
  // 返回的函数：数据或隐藏集变化时重算一遍列视图
  return (spec, version, hidden) => {
    void version
    const { source } = spec
    // 换了数据仓：缓存的极值索引与有序检查全部作废
    if (memory.source !== source) {
      memory.source = source
      memory.extents.clear()
      memory.epoch = -1
    }
    const start = source.start
    const length = source.length
    const end = start + length
    const key = column(source, spec.keyField ?? undefined)
    // 升序：清空或换了数据仓就整列核一遍；平时只核新写入的一段（带上一行，末行可能被改写过）
    if (key) {
      // 清空过、换了仓、已核对的段滑出了窗口、或记下的乱序行已滑出：从头核一遍
      if (memory.epoch !== source.epoch || memory.checkedEnd < start || (memory.unsortedAt != null && memory.unsortedAt < start)) {
        memory.epoch = source.epoch
        memory.unsortedAt = null
        memory.checkedEnd = start
      }
      const from = Math.max(0, memory.checkedEnd - start - 2)
      // 不是升序：记下第一个逆序的行，报诊断用
      if (!isAscending(key, from, length)) {
        // 从待核的起点往后找
        for (let i = Math.max(1, from); i < length; i++) {
          // 找到第一个逆序行就停
          if (!((key[i] as number) >= (key[i - 1] as number))) {
            memory.unsortedAt ??= start + i
            break
          }
        }
      }
      memory.checkedEnd = end
    }
    const issues: ChartSpecIssue[] = memory.unsortedAt == null
      ? []
      : [{ code: DIAGNOSTIC_CODES.chartColumnsUnsorted, message: '列式数据的自变量列必须升序：折线、K 线与柱按它二分取可见的一段', detail: { field: spec.keyField, row: memory.unsortedAt } }]
    const hide = new Set(hidden)
    const visible: CartesianColumnSeries[] = []
    // 逐系列取出各列；被隐藏的跳过
    for (const s of spec.base.series) {
      // 被隐藏的系列不进可见集
      if (hide.has(s.id))
        continue
      const x = column(source, s.x)
      const y = column(source, s.y)
      // 自变量列或数值列缺失：这个系列画不出来
      if (!x || !y)
        continue
      const ohlc = s.ohlc
        ? { open: column(source, s.ohlc.open)!, high: column(source, s.ohlc.high)!, low: column(source, s.ohlc.low)!, close: column(source, s.ohlc.close)! }
        : null
      const low = column(source, s.yLow ?? undefined)
      const trend = s.trend ? [column(source, s.trend[0]), column(source, s.trend[1])] as const : null
      visible.push({
        spec: s,
        x,
        y,
        low,
        ohlc: ohlc && Object.values(ohlc).every(Boolean) ? ohlc : null,
        size: column(source, s.size ?? undefined),
        color: column(source, s.color ?? undefined),
        trend: trend && trend[0] && trend[1] ? [trend[0], trend[1]] : null,
        extent: s.ohlc ? extentOf(source, s.ohlc.low, s.ohlc.high) : s.yLow ? extentOf(source, s.yLow, s.y) : extentOf(source, s.y, s.y),
        xExtent: s.x === spec.keyField ? null : extentOf(source, s.x, s.x),
        colorExtent: s.color ? extentOf(source, s.color, s.color) : null,
        sizeExtent: s.size ? extentOf(source, s.size, s.size) : null,
      })
    }
    return { spec, version: source.version, start, length, key, visible, issues }
  }
}
