/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的规格段：写法支不支持、字段在不在、共用的自变量与坐标轴对不对。系列的身份、色槽与画法沿用对象数组那一套。

import type { ColumnSource } from '@xihan-ui/viz/columns'
import type { ChartSpecIssue } from '../shared/chart'
import type { CartesianSpec } from './cartesian-chart.normalize'
import type { CartesianAnnotation, CartesianAxis, CartesianOrientation, CartesianSeries } from './cartesian-chart.types'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { normalizeCartesianSpec } from './cartesian-chart.normalize'

/** 列式数据的规格：系列的身份、色槽与画法沿用对象数组那一套，另外记下自变量怎么排。 */
export interface CartesianColumnsSpec {
  /** 与对象数组同形的规格：系列、坐标轴配置与比例尺种类；没有行，也没有类目键。 */
  readonly base: CartesianSpec
  readonly source: ColumnSource
  /** 规格不合法的原因：写法不支持、字段不存在、共用的自变量不一致。 */
  readonly issues: readonly ChartSpecIssue[]
  /** 折线、K 线与柱共用的自变量字段；只有散点时为 null。 */
  readonly keyField: string | null
  /** 自变量是时间（time / utc）：键写成 Date。 */
  readonly time: boolean
  /** 按数据点等距排列（交易时段）。 */
  readonly ordinal: boolean
}

/** 列式数据下自变量轴的比例尺：连续的时间或数值。 */
const KEY_SCALES = new Set(['time', 'utc', 'linear'])

/** 列式数据下注释支持的种类：参考线、参考带与标出的点。 */
const ANNOTATION_KINDS = new Set(['line', 'band', 'point'])

export interface CartesianColumnsOptions {
  readonly renderer: string | undefined
  readonly brush: string | undefined
  readonly totals: boolean | undefined
  readonly annotations: readonly CartesianAnnotation[]
}

/** 系列在列式数据里要读的字段。 */
function fieldsOf(s: CartesianSeries): (string | undefined)[] {
  switch (s.mark) {
    case 'scatter':
      return [s.x, s.y, s.size, s.color]
    case 'candlestick':
      return [s.x, s.open, s.high, s.low, s.close]
    case 'bar':
      return [...(typeof s.x === 'string' ? [s.x] : s.x), ...(typeof s.y === 'string' ? [s.y] : s.y), ...(s.trend ?? [])]
    case 'line':
      return [s.x, ...(typeof s.y === 'string' ? [s.y] : s.y)]
    default:
      return typeof s.y === 'string' ? [s.x, s.y] : [s.x, ...Object.values(s.y)]
  }
}

/** 这个系列用了列式数据不支持的写法：返回说明，支持时为 null。 */
function unsupported(s: CartesianSeries): string | null {
  if (s.mark === 'boxplot')
    return '箱线要按组求统计量，列式数据不支持；先聚合成对象数组再画'
  if (s.mark === 'bar') {
    if (s.stack != null)
      return '列式数据的柱不堆叠'
    if (s.waterfall)
      return '列式数据不画瀑布'
    if (typeof s.x !== 'string')
      return '列式数据不画分箱的柱（直方图）：先用 bin() 聚合'
    if (typeof s.y !== 'string')
      return '列式数据不画区间柱'
    if (s.shape === 'lollipop')
      return '列式数据不画棒棒糖'
    if (s.labels != null && s.labels !== 'none')
      return '列式数据不写逐点的数据标签'
  }
  if (s.mark === 'line') {
    if (s.stack != null)
      return '列式数据的折线不堆叠'
    if (s.labels != null && s.labels !== 'none')
      return '列式数据不写逐点的数据标签'
    if (s.curve === 'monotone')
      return '列式数据不做单调平滑：降采样后的点再平滑会画出数据里没有的起伏'
    if (s.symbols === 'always')
      return '列式数据不逐点画点：要看每个点用散点系列'
    if (s.endLabel)
      return '列式数据不写线尾标签：要标出最新值，用 at 为 last 的 point 注释'
  }
  if (s.mark === 'scatter' && (s.jitter ?? 0) > 0)
    return '列式数据的自变量是连续轴，没有类目可抖动'
  return null
}

/** 校验列式数据的规格：写法、字段、共用的自变量与坐标轴。 */
export function normalizeColumnsSpec(
  source: ColumnSource,
  input: readonly CartesianSeries[] | undefined,
  xAxis: CartesianAxis | undefined,
  yAxis: CartesianAxis | undefined,
  orientation: CartesianOrientation | undefined,
  options: CartesianColumnsOptions,
): CartesianColumnsSpec {
  const seriesInput = input ?? []
  const shaped = normalizeCartesianSpec([], seriesInput, xAxis, yAxis, orientation)
  const keyScale = xAxis?.scale ?? 'linear'
  const base: CartesianSpec = { ...shaped, keyScale }
  const issues: ChartSpecIssue[] = [...shaped.issues]
  const bad = (message: string, detail: Record<string, unknown> = {}): void => {
    issues.push({ code: DIAGNOSTIC_CODES.chartColumnsOption, message, detail })
  }
  if (options.renderer === 'svg')
    bad('列式数据总是画在画布上：renderer 不能写 svg', { renderer: options.renderer })
  if (orientation === 'horizontal')
    bad('列式数据只画竖向的图', { orientation })
  if (!KEY_SCALES.has(keyScale))
    bad('列式数据的自变量轴只能是 time、utc 或 linear', { scale: keyScale })
  if (options.brush != null && options.brush !== 'none')
    bad('列式数据不支持刷选：刷选要回报框里的每一个数据', { brush: options.brush })
  if (options.totals)
    bad('列式数据的柱不堆叠，没有合计可写', { totals: true })
  for (const a of options.annotations) {
    if (!ANNOTATION_KINDS.has(a.kind))
      bad('列式数据的注释只支持参考线、参考带与标出的点', { kind: a.kind })
    if (a.kind === 'point' && a.at !== 'max' && a.at !== 'min' && a.at !== 'last' && typeof a.at !== 'object')
      bad('标出的点写 max、min、last 或 { x }', { at: a.at })
  }
  const known = new Set(source.fields)
  const keys = new Set<string>()
  for (const s of seriesInput) {
    const reason = unsupported(s)
    if (reason)
      bad(reason, { series: s.id ?? null, mark: s.mark })
    for (const field of fieldsOf(s)) {
      if (field != null && !known.has(field))
        issues.push({ code: DIAGNOSTIC_CODES.chartUnknownField, message: `系列引用的字段「${field}」在列式数据里不存在`, detail: { field } })
    }
    if (s.mark !== 'scatter')
      keys.add(typeof s.x === 'string' ? s.x : s.x[0])
  }
  if (keys.size > 1)
    bad('折线、K 线与柱要共用同一个自变量字段', { fields: [...keys] })
  const keyField = keys.size > 0 ? [...keys][0] as string : null
  if (keyField && seriesInput.some(s => s.mark === 'scatter' && s.x !== keyField))
    bad('与折线、K 线或柱同图的散点要用同一个自变量字段', { field: keyField })
  const ordinal = xAxis?.ordinal === true
  if (ordinal && !keyField)
    bad('等距排列要有折线、K 线或柱共用的有序自变量', {})
  return { base, source, issues, keyField, time: keyScale === 'time' || keyScale === 'utc', ordinal }
}
