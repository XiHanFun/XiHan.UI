/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的定义域段：数值轴、连续自变量轴、气泡大小与按值着色的值域。

import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianDerived, CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianAnnotation } from './cartesian-chart.types'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { inferDomain, isVizError } from '@xihan-ui/viz'

export interface CartesianDomains {
  readonly derived: CartesianDerived
  /** 数值轴的定义域（未取整；取整在布局里按刻度数做）。 */
  readonly value: readonly [number, number]
  /** 连续自变量轴的定义域；类目轴为 null。 */
  readonly key: readonly [number, number] | null
  /** 百分比堆叠：数值轴刻度写成百分比。 */
  readonly percent: boolean
  /** 气泡大小的上界：全部可见气泡共用一把尺；没有气泡为 null。 */
  readonly size: number | null
  /** 按值着色的值域：全部可见的按值着色系列共用一把尺；没有按值着色为 null。 */
  readonly color: readonly [number, number] | null
  readonly issues: readonly ChartSpecIssue[]
}

function toNumber(value: number | Date | undefined): number | undefined {
  return value instanceof Date ? value.valueOf() : value
}

/** 注释落在某根轴上的值（数与日期）：参考线的值、参考带的两端。类目名不在此列。 */
function annotationExtent(annotations: readonly CartesianAnnotation[], axis: 'x' | 'y'): number[] {
  const out: number[] = []
  const push = (value: unknown): void => {
    const n = value instanceof Date ? value.valueOf() : value
    if (typeof n === 'number' && Number.isFinite(n))
      out.push(n)
  }
  for (const a of annotations) {
    if (a.kind === 'line' && a.axis === axis) {
      push(a.value)
    }
    else if (a.kind === 'band' && a.axis === axis) {
      push(a.from)
      push(a.to)
    }
  }
  return out
}

/** 数值轴要盖住的数据值：可见系列的上沿与柱、K 线、箱线、面积的下沿；keep 给了时只取它留下的位置。 */
export function seriesValues(derived: CartesianDerived, keep?: (s: CartesianSeriesValues, position: number) => boolean): number[] {
  const values: number[] = []
  for (const s of derived.visible) {
    for (let j = 0; j < s.high.length; j++) {
      if (keep && !keep(s, j))
        continue
      const hi = s.high[j]
      const lo = s.low[j]
      if (hi != null)
        values.push(hi)
      if (lo != null && (s.spec.mark === 'bar' || s.spec.mark === 'candlestick' || s.spec.mark === 'boxplot'))
        values.push(lo)
      else if (lo != null && s.spec.area)
        values.push(lo)
    }
  }
  return values
}

/** 由数据值与注释的值推数值轴的定义域：按轴的配置取零、夹到最小最大；不合法时退回缺省并报原因。 */
export function valueDomainOf(derived: CartesianDerived, values: number[], annotations: readonly CartesianAnnotation[], percent: boolean): { value: [number, number], issues: ChartSpecIssue[] } {
  const { spec } = derived
  const issues: ChartSpecIssue[] = []
  // 柱从 0 长出，长度就是数值：数值轴含 0；浮着的区间柱不从 0 长出，不强制
  const bars = derived.visible.some(s => s.spec.mark === 'bar' && !s.lows)
  // 参考线与参考带的值计入所在轴的定义域：数据范围之外的目标值也看得到
  const all = [...values, ...annotationExtent(annotations, 'y')]
  const log = spec.valueScale === 'log'
  let value: [number, number]
  try {
    value = percent && spec.yAxis.min == null && spec.yAxis.max == null
      ? [0, 1]
      : inferDomain(all, {
          min: toNumber(spec.yAxis.min),
          max: toNumber(spec.yAxis.max),
          zero: !log && (spec.yAxis.zero ?? false),
          bars: bars && !log,
        })
  }
  catch (error) {
    if (!isVizError(error))
      throw error
    issues.push({ code: DIAGNOSTIC_CODES.chartBarBaseline, message: error.message, detail: { ...error.detail } })
    value = [0, 1]
  }
  if (log && (value[0] <= 0 || value[1] <= 0)) {
    issues.push({ code: DIAGNOSTIC_CODES.chartLogDomain, message: '对数轴的定义域必须全为正数', detail: { domain: value } })
    value = [1, 10]
  }
  return { value, issues }
}

export function cartesianDomains(derived: CartesianDerived, annotations: readonly CartesianAnnotation[]): CartesianDomains {
  const { spec } = derived
  const percent = derived.visible.length > 0 && derived.visible.every(s => s.spec.stack != null && s.spec.stackOffset === 'expand')
  const { value, issues } = valueDomainOf(derived, seriesValues(derived), annotations, percent)

  let key: [number, number] | null = null
  if (spec.keyScale !== 'band' && spec.keyScale !== 'point') {
    // 分箱的柱：最后一箱的止点也要在轴上
    const ends = derived.visible.flatMap(s => (s.ends ?? []).filter((v): v is number => v != null))
    const numbers = [...spec.keys.map(k => (k instanceof Date ? k.valueOf() : Number(k))), ...ends, ...annotationExtent(annotations, 'x')].filter(Number.isFinite)
    const low = toNumber(spec.xAxis.min) ?? Math.min(...numbers)
    const high = toNumber(spec.xAxis.max) ?? Math.max(...numbers)
    key = numbers.length === 0 && spec.xAxis.min == null ? [0, 1] : low === high ? [low - 1, high + 1] : [low, high]
    if (spec.keyScale === 'log' && (key[0] <= 0 || key[1] <= 0)) {
      issues.push({ code: DIAGNOSTIC_CODES.chartLogDomain, message: '对数轴的定义域必须全为正数', detail: { domain: key } })
      key = [1, 10]
    }
  }
  let size: number | null = null
  for (const s of derived.visible) {
    for (const v of s.sizes ?? [])
      size = Math.max(size ?? 0, v)
  }
  let color: [number, number] | null = null
  for (const s of derived.visible) {
    for (const v of s.colors ?? []) {
      if (v != null)
        color = color ? [Math.min(color[0], v), Math.max(color[1], v)] : [v, v]
    }
  }
  return { derived, value, key, percent, size, color, issues }
}
