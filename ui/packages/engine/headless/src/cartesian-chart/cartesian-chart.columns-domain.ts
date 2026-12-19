/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据的定义域：数值轴按极值索引取两端、并上注释的值，按值着色的全部系列共用一把尺。

import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianColumns } from './cartesian-chart.columns-view'
import type { CartesianAnnotation } from './cartesian-chart.types'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { inferDomain, isVizError } from '@xihan-ui/viz'

/** 注释落在某根轴上的值（数与日期）。 */
export function annotationValues(annotations: readonly CartesianAnnotation[], axis: 'x' | 'y'): number[] {
  const out: number[] = []
  // 收集有限数值；日期换成时间戳
  const push = (value: unknown): void => {
    const n = value instanceof Date ? value.valueOf() : value
    // 不是有限数的值（缺省、NaN）不收
    if (typeof n === 'number' && Number.isFinite(n))
      out.push(n)
  }
  // 只收落在这根轴上的参考线与参考带的端点；标出的点与趋势线不撑开定义域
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

/** 数值轴的定义域：[a, b) 里各可见系列的两端并上注释的值，按轴的配置取零、夹到最小最大；不合法时退回缺省并报原因。 */
export function columnsValueDomain(columns: CartesianColumns, annotations: readonly CartesianAnnotation[], a: number, b: number): { value: [number, number], issues: ChartSpecIssue[] } {
  const { base } = columns.spec
  const values: number[] = []
  // 各可见系列在 [a, b) 里的最低与最高值
  for (const s of columns.visible) {
    const e = s.extent.extent(a, b)
    // 这一段没有任何有限值的系列不贡献
    if (e)
      values.push(e.min, e.max)
  }
  values.push(...annotationValues(annotations, 'y'))
  const log = base.valueScale === 'log'
  const bars = columns.visible.some(s => s.spec.mark === 'bar')
  const issues: ChartSpecIssue[] = []
  let value: [number, number]
  // 按轴的配置（最小最大、是否含零、柱图基线）推断定义域
  try {
    value = inferDomain(values, {
      min: typeof base.yAxis.min === 'number' ? base.yAxis.min : undefined,
      max: typeof base.yAxis.max === 'number' ? base.yAxis.max : undefined,
      zero: !log && (base.yAxis.zero ?? false),
      bars: bars && !log,
    })
  }
  catch (error) {
    // 不是图表自己报的规格错误：属于缺陷，原样抛出
    if (!isVizError(error))
      throw error
    issues.push({ code: DIAGNOSTIC_CODES.chartBarBaseline, message: error.message, detail: { ...error.detail } })
    value = [0, 1]
  }
  // 对数轴的定义域必须全为正：不满足时报诊断并退回 [1, 10]
  if (log && (value[0] <= 0 || value[1] <= 0)) {
    issues.push({ code: DIAGNOSTIC_CODES.chartLogDomain, message: '对数轴的定义域必须全为正数', detail: { domain: value } })
    value = [1, 10]
  }
  return { value, issues }
}

/** 按值着色的值域：全部可见的按值着色系列共用一把尺；没有为 null。 */
export function columnsColorDomain(columns: CartesianColumns): [number, number] | null {
  let color: [number, number] | null = null
  // 逐系列并上按值着色的值域
  for (const s of columns.visible) {
    const c = s.colorExtent?.extent(0, columns.length)
    // 系列没有着色列或没有有限值：不参与
    if (c)
      color = color ? [Math.min(color[0], c.min), Math.max(color[1], c.max)] : [c.min, c.max]
  }
  return color
}
