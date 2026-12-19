/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的摘要与数据表：行数多时数据表按自变量的整刻度区间聚合。

import type { TableModel } from '@xihan-ui/viz'
import type { ChartSummary, ChartSummaryPoint } from '../shared/chart'
import type { CartesianColumns, CartesianColumnSeries } from './cartesian-chart.columns-view'
import type { CartesianFormats } from './cartesian-chart.format'
import type { CartesianChartTranslations } from './cartesian-chart.types'
import { scaleLinear, timeTickInterval } from '@xihan-ui/viz'
import { bisectLeft, bucketOhlc } from '@xihan-ui/viz/columns'
import { intervalsOf } from './cartesian-chart.columns-layout'
import { columnsKeyAt } from './cartesian-chart.columns-scene'
import { columnsHasAt } from './cartesian-chart.columns-view'

/** 行数不超过它时数据表逐行写出；超过时按自变量区间聚合。 */
export const COLUMNS_TABLE_ROWS = 500
/** 聚合后的区间数上限。 */
export const COLUMNS_TABLE_RANGES = 100

/** 0 到 n - 1 里首个与最后一个满足条件的位置；一个都没有时两个都是 -1。 */
function endsOf(n: number, has: (p: number) => boolean): [number, number] {
  let first = -1
  let last = -1
  // 从头找第一个；一直没有就保持 -1
  for (let i = 0; i < n && first < 0; i++) {
    if (has(i))
      first = i
  }
  // 从尾找最后一个
  for (let i = n - 1; i >= 0 && last < 0; i--) {
    if (has(i))
      last = i
  }
  return [first, last]
}

export interface CartesianColumnsA11y {
  readonly summary: string
  readonly table: TableModel
  /** 数据表聚合过：总行数与区间数；逐行写出时为 null。 */
  readonly aggregated: { readonly rows: number, readonly ranges: number } | null
}

/** 列存储数据的摘要与数据表：摘要按系列统计个数、极值、首末与涨跌；行数过多时数据表按自变量区间聚合。 */
export function columnsA11y(columns: CartesianColumns, formats: CartesianFormats, translations: CartesianChartTranslations): CartesianColumnsA11y {
  const n = columns.length
  // 自变量写成文字：这一行的自变量缺失（NaN）时写「缺失」，时间轴上拿它去格式化会抛错
  const keyText = (s: CartesianColumnSeries, p: number): string => (Number.isFinite(s.x[p] as number) ? formats.key(columnsKeyAt(columns, s, p)) : translations.missingValue)
  const point = (s: CartesianColumnSeries, p: number, value: number): ChartSummaryPoint => ({ key: keyText(s, p), value: formats.value(value) })
  const series = columns.visible.map((s) => {
    let count = 0
    // 统计有值的点数
    for (let i = 0; i < n; i++) {
      if (columnsHasAt(s, i))
        count++
    }
    const [first, last] = endsOf(n, p => columnsHasAt(s, p))
    // 散点的自变量可能缺失，极值索引不看自变量，所以和 K 线一样另扫一遍
    const e = s.ohlc || s.spec.mark === 'scatter' ? createYExtent(s, n) : s.extent.extent(0, n)
    const firstValue = first < 0 ? null : s.y[first] as number
    const lastValue = last < 0 ? null : s.y[last] as number
    return {
      id: s.spec.id,
      name: s.spec.name,
      count,
      min: e ? point(s, e.minAt, e.min) : null,
      max: e ? point(s, e.maxAt, e.max) : null,
      first: firstValue == null ? null : point(s, first, firstValue),
      last: lastValue == null ? null : point(s, last, lastValue),
      change: firstValue != null && lastValue != null && count > 1 && firstValue !== 0 ? lastValue / firstValue - 1 : null,
    }
  })
  const primary = columns.visible[0] ?? null
  // 自变量的范围取首末两个没缺失的；全部缺失就没有范围
  const [head, tail] = primary ? endsOf(n, p => Number.isFinite(primary.x[p] as number)) : [-1, -1]
  const summary: ChartSummary = {
    seriesCount: columns.visible.length,
    range: primary && head >= 0 ? { first: keyText(primary, head), last: keyText(primary, tail), count: n } : null,
    series,
  }
  const text = translations.summary(summary)

  // —— 数据表 ——
  const ohlcFields = ['open', 'high', 'low', 'close'] as const
  const columnsOf: TableModel['columns'][number][] = [{ id: 'key', label: translations.keyLabel }]
  const many = columns.visible.length > 1
  // 逐系列定列：K 线开高低收各一列，其余一系列一列
  for (const s of columns.visible) {
    // K 线系列：开高低收各占一列
    if (s.ohlc) {
      // 一个系列多个字段时，多系列图的列名前加系列名
      for (const f of ohlcFields)
        columnsOf.push({ id: `${s.spec.id}:${f}`, label: many ? `${s.spec.name} ${translations.ohlcColumns[f]}` : translations.ohlcColumns[f] })
    }
    else {
      columnsOf.push({ id: s.spec.id, label: s.spec.name })
    }
  }
  const missing = { value: null, text: translations.missingValue }
  const cell = (v: number): TableModel['rows'][number]['cells'][number] => (Number.isFinite(v) ? { value: v, text: formats.value(v) } : missing)
  // 行数在上限内：一个键一行，逐点写出
  if (n <= COLUMNS_TABLE_ROWS || !primary) {
    const rows = Array.from({ length: n }, (_, p) => ({
      key: columnsKeyAt(columns, primary, p),
      cells: [
        primary && Number.isFinite(primary.x[p] as number) ? { value: columnsKeyAt(columns, primary, p), text: keyText(primary, p) } : missing,
        ...columns.visible.flatMap(s => (s.ohlc ? ohlcFields.map(f => cell(s.ohlc![f][p] as number)) : [cell(s.y[p] as number)])),
      ],
    }))
    return { summary: text, table: { columns: columnsOf, rows }, aggregated: null }
  }
  // 按自变量区间聚合：区间取整到时间或数值的整刻度，追加数据时只有最后一行在变
  const edges = rangeEdges(columns, primary)
  const rows: TableModel['rows'][number][] = []
  const x = primary.x
  const sorted = columns.key === primary.x
  // 行数太多：按自变量区间聚合，每个区间一行
  for (let r = 0; r + 1 < edges.length; r++) {
    const lo = edges[r] as number
    const hi = edges[r + 1] as number
    const a = sorted ? bisectLeft(x, lo) : 0
    const b = sorted ? bisectLeft(x, hi) : n
    // 自变量有序时，区间内没有点就不出这一行
    if (sorted && a >= b)
      continue
    // 一个系列在这个区间里的取值范围，写成一格「最小 – 最大」；没有值记为缺失
    const range = (s: CartesianColumnSeries): TableModel['rows'][number]['cells'][number] => {
      let min = Number.POSITIVE_INFINITY
      let max = Number.NEGATIVE_INFINITY
      // 自变量有序：二分得到的位置范围上直接取范围
      if (sorted) {
        const e = createYRange(s, a, b)
        // 有范围就取其最小最大
        if (e) {
          min = e[0]
          max = e[1]
        }
      }
      else {
        // 自变量无序：整列扫一遍，只取落在区间内的有限值
        for (let i = 0; i < n; i++) {
          const xi = s.x[i] as number
          const v = s.y[i] as number
          // 落在 [lo, hi) 里且有值的点才计入
          if (xi >= lo && xi < hi && Number.isFinite(v)) {
            min = Math.min(min, v)
            max = Math.max(max, v)
          }
        }
      }
      return Number.isFinite(min) ? { value: [min, max], text: min === max ? formats.value(min) : `${formats.value(min)} – ${formats.value(max)}` } : missing
    }
    const cells = columns.visible.flatMap((s) => {
      // 非 K 线系列，或自变量无序：只给范围一格；K 线系列在有序时合并成区间的开高低收
      if (!s.ohlc || !sorted)
        return [range(s)]
      const merged = bucketOhlc(s.ohlc.open, s.ohlc.high, s.ohlc.low, s.ohlc.close, a, b, b - a)
      return merged.count === 0
        ? ohlcFields.map(() => missing)
        : [cell(merged.open[0] as number), cell(merged.high[0] as number), cell(merged.low[0] as number), cell(merged.close[0] as number)]
    })
    const from = columns.spec.time ? new Date(lo) : lo
    const to = columns.spec.time ? new Date(hi) : hi
    rows.push({ key: from, cells: [{ value: [from, to], text: `${formats.key(from)} – ${formats.key(to)}` }, ...cells] })
  }
  return { summary: text, table: { columns: columnsOf, rows }, aggregated: { rows: n, ranges: rows.length } }
}

/** 逐点扫出数值的最值：K 线的摘要按收盘算（极值索引按最低与最高建），散点要跳过自变量缺失的行（极值索引不看自变量）。 */
export function createYExtent(s: CartesianColumnSeries, n: number): { min: number, max: number, minAt: number, maxAt: number } | null {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  let minAt = -1
  let maxAt = -1
  // 逐点比较，记下最小与最大及其位置
  for (let i = 0; i < n; i++) {
    // 数值或自变量缺失的行不算
    if (!columnsHasAt(s, i))
      continue
    const v = s.y[i] as number
    if (v < min) {
      min = v
      minAt = i
    }
    if (v > max) {
      max = v
      maxAt = i
    }
  }
  return minAt < 0 ? null : { min, max, minAt, maxAt }
}

/** [a, b) 里数值的最小与最大：区间带的极值索引按下沿与上沿建，K 线按最低与最高建。 */
function createYRange(s: CartesianColumnSeries, a: number, b: number): [number, number] | null {
  const e = s.extent.extent(a, b)
  return e ? [e.min, e.max] : null
}

/** 聚合数据表的区间边界：按自变量的整刻度切成不超过 COLUMNS_TABLE_RANGES 段，首末两个边界盖住全部数据。 */
function rangeEdges(columns: CartesianColumns, primary: CartesianColumnSeries): number[] {
  const n = columns.length
  const x = primary.x
  let lo = Number.POSITIVE_INFINITY
  let hi = Number.NEGATIVE_INFINITY
  // 自变量列本身有序：定义域直接取首末两个值
  if (columns.key === x) {
    lo = x[0] as number
    hi = x[n - 1] as number
  }
  else {
    const e = primary.xExtent?.extent(0, n)
    // 否则取该系列自变量的范围
    if (e) {
      lo = e.min
      hi = e.max
    }
  }
  // 自变量全部缺失，或首末缺失（此时图表按乱序报错）：没有区间可切
  if (!Number.isFinite(lo) || !Number.isFinite(hi))
    return []
  // 只有一个值：单个区间 [lo, lo + 1]
  if (lo === hi)
    return [lo, lo + 1]
  let edges: number[]
  // 时间轴：按时间刻度的整边界切，并补上盖住最大值的终点边界
  if (columns.spec.time) {
    const { intervals } = intervalsOf(columns.spec)
    const chosen = timeTickInterval(new Date(lo), new Date(hi), COLUMNS_TABLE_RANGES, intervals)
    edges = chosen ? chosen.interval.range(chosen.interval.floor(new Date(lo)), new Date(hi + 1)).map(d => d.valueOf()) : [lo]
    const tail = chosen?.interval.offset(new Date(edges.at(-1) ?? lo), 1).valueOf() ?? hi + 1
    edges.push(tail > hi ? tail : hi + 1)
  }
  else {
    const scale = scaleLinear({ domain: [lo, hi], range: [0, 1] }).nice(COLUMNS_TABLE_RANGES)
    edges = scale.ticks(COLUMNS_TABLE_RANGES)
    const step = edges.length > 1 ? (edges[1] as number) - (edges[0] as number) : 1
    // 最后一个边界还没盖住最大值时再补一格
    if ((edges.at(-1) as number) <= hi)
      edges.push((edges.at(-1) as number) + step)
  }
  return edges.length > COLUMNS_TABLE_RANGES + 1 ? edges.filter((_, i) => i % Math.ceil(edges.length / COLUMNS_TABLE_RANGES) === 0 || i === edges.length - 1) : edges
}
