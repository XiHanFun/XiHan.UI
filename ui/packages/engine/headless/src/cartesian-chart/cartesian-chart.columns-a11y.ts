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

/** 行数不超过它时数据表逐行写出；超过时按自变量区间聚合。 */
export const COLUMNS_TABLE_ROWS = 500
/** 聚合后的区间数上限。 */
export const COLUMNS_TABLE_RANGES = 100

/** 一个系列的首个与最后一个有值的位置。 */
function endsOf(y: Float64Array, n: number): [number, number] {
  let first = -1
  let last = -1
  for (let i = 0; i < n && first < 0; i++) {
    if (Number.isFinite(y[i] as number))
      first = i
  }
  for (let i = n - 1; i >= 0 && last < 0; i--) {
    if (Number.isFinite(y[i] as number))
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

export function columnsA11y(columns: CartesianColumns, formats: CartesianFormats, translations: CartesianChartTranslations): CartesianColumnsA11y {
  const n = columns.length
  const keyText = (s: CartesianColumnSeries | null, p: number): string => formats.key(columnsKeyAt(columns, s, p))
  const point = (s: CartesianColumnSeries, p: number, value: number): ChartSummaryPoint => ({ key: keyText(s, p), value: formats.value(value) })
  const series = columns.visible.map((s) => {
    let count = 0
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(s.y[i] as number))
        count++
    }
    const [first, last] = endsOf(s.y, n)
    const e = s.ohlc ? createYExtent(s, n) : s.extent.extent(0, n)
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
  const summary: ChartSummary = {
    seriesCount: columns.visible.length,
    range: n > 0 && primary ? { first: keyText(primary, 0), last: keyText(primary, n - 1), count: n } : null,
    series,
  }
  const text = translations.summary(summary)

  // —— 数据表 ——
  const ohlcFields = ['open', 'high', 'low', 'close'] as const
  const columnsOf: TableModel['columns'][number][] = [{ id: 'key', label: translations.keyLabel }]
  const many = columns.visible.length > 1
  for (const s of columns.visible) {
    if (s.ohlc) {
      for (const f of ohlcFields)
        columnsOf.push({ id: `${s.spec.id}:${f}`, label: many ? `${s.spec.name} ${translations.ohlcColumns[f]}` : translations.ohlcColumns[f] })
    }
    else {
      columnsOf.push({ id: s.spec.id, label: s.spec.name })
    }
  }
  const missing = { value: null, text: translations.missingValue }
  const cell = (v: number): TableModel['rows'][number]['cells'][number] => (Number.isFinite(v) ? { value: v, text: formats.value(v) } : missing)
  if (n <= COLUMNS_TABLE_ROWS || !primary) {
    const rows = Array.from({ length: n }, (_, p) => ({
      key: columnsKeyAt(columns, primary, p),
      cells: [
        { value: columnsKeyAt(columns, primary, p), text: keyText(primary, p) },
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
  for (let r = 0; r + 1 < edges.length; r++) {
    const lo = edges[r] as number
    const hi = edges[r + 1] as number
    const a = sorted ? bisectLeft(x, lo) : 0
    const b = sorted ? bisectLeft(x, hi) : n
    if (sorted && a >= b)
      continue
    const range = (s: CartesianColumnSeries): TableModel['rows'][number]['cells'][number] => {
      let min = Number.POSITIVE_INFINITY
      let max = Number.NEGATIVE_INFINITY
      if (sorted) {
        const e = createYRange(s, a, b)
        if (e) {
          min = e[0]
          max = e[1]
        }
      }
      else {
        for (let i = 0; i < n; i++) {
          const xi = s.x[i] as number
          const v = s.y[i] as number
          if (xi >= lo && xi < hi && Number.isFinite(v)) {
            min = Math.min(min, v)
            max = Math.max(max, v)
          }
        }
      }
      return Number.isFinite(min) ? { value: [min, max], text: min === max ? formats.value(min) : `${formats.value(min)} – ${formats.value(max)}` } : missing
    }
    const cells = columns.visible.flatMap((s) => {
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

/** K 线的摘要按收盘算最值：分块极值是按最低与最高建的，这里另扫一遍收盘。 */
export function createYExtent(s: CartesianColumnSeries, n: number): { min: number, max: number, minAt: number, maxAt: number } | null {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  let minAt = -1
  let maxAt = -1
  for (let i = 0; i < n; i++) {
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
  if (columns.key === x) {
    lo = x[0] as number
    hi = x[n - 1] as number
  }
  else {
    const e = primary.xExtent?.extent(0, n)
    if (e) {
      lo = e.min
      hi = e.max
    }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi)
    return [lo, lo + 1]
  let edges: number[]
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
    if ((edges.at(-1) as number) <= hi)
      edges.push((edges.at(-1) as number) + step)
  }
  return edges.length > COLUMNS_TABLE_RANGES + 1 ? edges.filter((_, i) => i % Math.ceil(edges.length / COLUMNS_TABLE_RANGES) === 0 || i === edges.length - 1) : edges
}
