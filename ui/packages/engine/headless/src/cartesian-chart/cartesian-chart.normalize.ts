/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的规格段：系列归一、键的身份、比例尺参数的校验与自变量轴的推断。

import type { Tone } from '@xihan-ui/core'
import type { ContinuousScale, CurveName, SymbolName } from '@xihan-ui/viz'
import type { ChartKey, ChartRow, ChartSpecIssue } from '../shared/chart'
import type {
  CartesianAxis,
  CartesianBarSeries,
  CartesianBoxplotFields,
  CartesianContinuousScaleKind,
  CartesianCurve,
  CartesianLineSeries,
  CartesianOrientation,
  CartesianScaleKind,
  CartesianSeries,
} from './cartesian-chart.types'
import { DIAGNOSTIC_CODES } from '@xihan-ui/core'
import { scaleLinear, scaleLog, scalePow, scaleSqrt, scaleSymlog, SYMBOL_NAMES } from '@xihan-ui/viz'
import { assignChartSeries } from '../shared/chart'
import { zonedTimeIntervals } from '../shared/chart/time-zone'

/** 归一后的系列。 */
export interface CartesianSeriesSpec {
  readonly id: string
  readonly name: string
  readonly slot: number | null
  readonly tone: Tone | null
  /** 纹理序号：分类系列等于色槽，语义系列按声明次序。 */
  readonly pattern: number | null
  readonly mark: 'bar' | 'line' | 'scatter' | 'candlestick' | 'boxplot'
  /** 自变量字段；分箱的柱是区间的起点。 */
  readonly x: string
  /** 分箱的柱：区间止点的字段；不分箱为 null。 */
  readonly binEnd: string | null
  /** 数值字段：K 线是收盘。 */
  readonly y: string
  /** 箱线：原始值字段或算好的五数字段、画法与要不要离群点；不是箱线为 null。 */
  readonly box: { readonly raw: string | null, readonly stats: CartesianBoxplotFields | null, readonly style: 'box' | 'violin', readonly outliers: boolean } | null
  /** K 线：开高低收四个字段与画法；不是 K 线为 null。 */
  readonly ohlc: { readonly open: string, readonly high: string, readonly low: string, readonly close: string, readonly style: 'candle' | 'ohlc' } | null
  /** 散点：气泡大小的字段；不是气泡为 null。 */
  readonly size: string | null
  /** 散点的形状；其余系列为 null。 */
  readonly symbol: SymbolName | null
  /** 散点在类目轴上的抖动，类目步长的比例 0–1。 */
  readonly jitter: number
  /** 散点的数据身份字段；缺省为 null，按 x 与出现次序。 */
  readonly datumId: string | null
  /** 散点按值着色的字段；不按值着色为 null。 */
  readonly color: string | null
  /** 声明次序。 */
  readonly order: number
  /** 堆叠组；不堆叠为 null。 */
  readonly stack: string | null
  readonly stackOffset: 'none' | 'expand' | 'diverging' | 'silhouette' | 'wiggle'
  /** 区间：y 写成 [下, 上] 时下端的字段；不是区间为 null。 */
  readonly yLow: string | null
  /** 柱的形态：实心柱或棒棒糖。 */
  readonly shape: 'bar' | 'lollipop'
  readonly curve: CurveName
  readonly area: boolean
  readonly symbols: 'auto' | 'always' | 'none'
  readonly connectNulls: boolean
  /** 数据标签：柱可写 inside / end，折线只写 end。 */
  readonly labels: 'none' | 'inside' | 'end'
  /** 瀑布：小计字段（没有小计为 null）；不是瀑布为 null。 */
  readonly waterfall: { readonly total: string | null } | null
  /** 折线的线尾标签。 */
  readonly endLabel: boolean
  /** 柱按两个字段的涨跌取色：[from, to]；不取为 null。 */
  readonly trend: readonly [string, string] | null
}

export interface CartesianSpec {
  readonly rows: readonly ChartRow[]
  readonly series: readonly CartesianSeriesSpec[]
  readonly issues: readonly ChartSpecIssue[]
  readonly orientation: CartesianOrientation
  /** 自变量轴的比例尺。 */
  readonly keyScale: CartesianScaleKind
  /** 数值轴的比例尺。 */
  readonly valueScale: CartesianContinuousScaleKind
  /** 自变量键，按轴上的次序。 */
  readonly keys: readonly ChartKey[]
  /** 键的身份串 → 在 keys 里的位置。 */
  readonly keyIndex: ReadonlyMap<string, number>
  readonly xAxis: CartesianAxis
  readonly yAxis: CartesianAxis
}

const CURVES: Record<CartesianCurve, CurveName> = {
  'linear': 'linear',
  'monotone': 'monotoneX',
  'step': 'step',
  'step-before': 'stepBefore',
  'step-after': 'stepAfter',
}

/** 键的身份串：日期按时间值，数字与字符串分开，避免 1 与 '1' 撞在一起。 */
export function cartesianKeyId(value: unknown): string | null {
  // 日期：时间值有效才算
  if (value instanceof Date)
    return Number.isNaN(value.valueOf()) ? null : `d${value.valueOf()}`
  // 数：有限数才算
  if (typeof value === 'number')
    return Number.isFinite(value) ? `n${value}` : null
  // 字符串
  if (typeof value === 'string')
    return `s${value}`
  return null
}

/** 定长数组，每格同一个初值；逐个 push 比预分配再填快，一万个键时差得明显。 */
export function filled<T>(length: number, value: T): T[] {
  const out: T[] = []
  // 逐个 push 填充
  for (let i = 0; i < length; i++)
    out.push(value)
  return out
}

/** 数或日期写成数：日期取时间值；其余为 null。 */
export function timeValue(value: unknown): number | null {
  // 日期：时间值有效才有数
  if (value instanceof Date)
    return Number.isNaN(value.valueOf()) ? null : value.valueOf()
  return numberOf(value)
}

/** 缺失值：null、undefined、NaN 与非数都算缺失，不按 0 处理。 */
export function numberOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 数值字段：系列 id 缺省取它，堆叠与负值判断都看它；K 线取收盘。 */
function valueFieldOf(s: CartesianSeries): string {
  // K 线取收盘价字段
  if (s.mark === 'candlestick')
    return s.close
  // 箱线：原始值取 y，给定五数取中位数字段
  if (s.mark === 'boxplot')
    return typeof s.y === 'string' ? s.y : s.y.median
  // 散点取 y
  if (s.mark === 'scatter')
    return s.y
  return typeof s.y === 'string' ? s.y : s.y[1]
}

/** 区间的下端字段：柱与折线的 y 写成 [下, 上] 时取下端；不是区间为 null。 */
function lowFieldOf(s: CartesianSeries): string | null {
  return (s.mark === 'bar' || s.mark === 'line') && typeof s.y !== 'string' ? s.y[0] : null
}

/** 柱与折线能堆叠、写数据标签；散点与 K 线不能。 */
function stackable(s: CartesianSeries): s is CartesianBarSeries | CartesianLineSeries {
  return s.mark === 'bar' || s.mark === 'line'
}

/** 自变量字段：分箱的柱取区间的起点。 */
function xFieldOf(s: CartesianSeries): string {
  return typeof s.x === 'string' ? s.x : s.x[0]
}

/** 分箱的柱：区间的止点字段；不分箱为 null。 */
function binEndOf(s: CartesianSeries): string | null {
  return s.mark === 'bar' && typeof s.x !== 'string' ? s.x[1] : null
}

/** 连续数值轴的几种比例尺。 */
export function isContinuousKind(kind: CartesianScaleKind): kind is CartesianContinuousScaleKind {
  return kind === 'linear' || kind === 'log' || kind === 'sqrt' || kind === 'pow' || kind === 'symlog'
}

/**
 * 按比例尺种类建一条连续数值轴。pow 的指数与 symlog 的常数取自轴配置。
 * 参数无效时规格里已记下问题、整张图不画；这里仍给一条线性轴，只为不在构造时抛错。
 */
export function continuousScaleOf(
  kind: CartesianContinuousScaleKind,
  domain: readonly [number, number],
  range: readonly number[],
  axis: CartesianAxis,
): ContinuousScale {
  // 按比例尺种类建对应的连续比例尺；pow、symlog 的参数无效时退回线性
  switch (kind) {
    case 'log':
      return scaleLog({ domain, range })
    case 'sqrt':
      return scaleSqrt({ domain, range })
    case 'pow':
      return validExponent(axis.exponent) ? scalePow({ domain, range, exponent: axis.exponent ?? 1 }) : scaleLinear({ domain, range })
    case 'symlog':
      return validConstant(axis.constant) ? scaleSymlog({ domain, range, constant: axis.constant ?? 1 }) : scaleLinear({ domain, range })
    default:
      return scaleLinear({ domain, range })
  }
}

/** 幂指数合法：缺省，或正的有限数。 */
function validExponent(value: number | undefined): boolean {
  return value == null || (Number.isFinite(value) && value > 0)
}

/** 对称对数的常数合法：缺省，或正的有限数。 */
function validConstant(value: number | undefined): boolean {
  return value == null || (Number.isFinite(value) && value > 0)
}

/** 轴配置里的参数有没有问题：幂指数、对称对数常数、时区与最小厚度。 */
function scaleParamIssues(axis: CartesianAxis, which: 'x' | 'y'): ChartSpecIssue[] {
  const out: ChartSpecIssue[] = []
  // 幂轴的指数、对称对数轴的常数、时区名与最小厚度各核一遍，不合法的各报一条问题
  if (axis.scale === 'pow' && !validExponent(axis.exponent))
    out.push({ code: DIAGNOSTIC_CODES.chartScaleParam, message: '幂轴的指数必须是正的有限数', detail: { axis: which, exponent: axis.exponent } })
  if (axis.scale === 'symlog' && !validConstant(axis.constant))
    out.push({ code: DIAGNOSTIC_CODES.chartScaleParam, message: '对称对数轴的常数必须是正数', detail: { axis: which, constant: axis.constant } })
  if (axis.timeZone != null && zonedTimeIntervals(axis.timeZone) == null)
    out.push({ code: DIAGNOSTIC_CODES.chartScaleParam, message: `时区「${axis.timeZone}」不是有效的 IANA 名`, detail: { axis: which, timeZone: axis.timeZone } })
  if (axis.minSize != null && !(Number.isFinite(axis.minSize) && axis.minSize >= 0))
    out.push({ code: DIAGNOSTIC_CODES.chartScaleParam, message: '坐标轴的最小厚度必须是非负的有限数', detail: { axis: which, minSize: axis.minSize } })
  return out
}

/** 时间轴按哪个时区：配置了有效的 IANA 名才用它。 */
export function axisTimeZone(axis: CartesianAxis): string | undefined {
  return axis.timeZone != null && zonedTimeIntervals(axis.timeZone) != null ? axis.timeZone : undefined
}

/** 自变量轴的比例尺种类：作者指定的优先；有柱、K 线、箱线时是类目（band）；否则按自变量值的类型推：全是日期用时间，全是数用线性，其余用点。 */
function inferKeyScale(rows: readonly ChartRow[], series: readonly CartesianSeries[], axis: CartesianAxis): CartesianScaleKind {
  // 作者指定了：用作者的
  if (axis.scale)
    return axis.scale
  // 分箱的柱落在数值轴上，按区间的真实宽度画；其余的柱、K 线与箱线是类目
  if (series.some(s => (s.mark === 'bar' && binEndOf(s) == null) || s.mark === 'candlestick' || s.mark === 'boxplot'))
    return 'band'
  let dates = 0
  let numbers = 0
  let others = 0
  // 逐行、逐系列统计自变量值的类型
  for (const row of rows) {
    for (const s of series) {
      const value = row[xFieldOf(s)]
      // 日期、数、其他三类各计数
      if (value instanceof Date)
        dates += 1
      else if (typeof value === 'number')
        numbers += 1
      else if (value != null)
        others += 1
    }
  }
  // 有类目值，或一个有效值也没有：用点
  if (others > 0 || dates + numbers === 0)
    return 'point'
  return dates > 0 && numbers === 0 ? 'time' : numbers > 0 && dates === 0 ? 'linear' : 'point'
}

/** 把作者的数据、系列与轴配置归一成内部规格：先分配系列身份，再核对字段、取色冲突与堆叠冲突，补齐每个系列的缺省，最后定自变量轴种类并收集键序；发现的问题都记进 issues。 */
export function normalizeCartesianSpec(
  data: readonly ChartRow[] | undefined,
  input: readonly CartesianSeries[] | undefined,
  xAxis: CartesianAxis | undefined,
  yAxis: CartesianAxis | undefined,
  orientation: CartesianOrientation | undefined,
): CartesianSpec {
  const rows = data ?? []
  const seriesInput = input ?? []
  const xa = xAxis ?? {}
  const ya = yAxis ?? {}
  const assignment = assignChartSeries(seriesInput.map(s => ({ id: s.id, field: valueFieldOf(s), name: s.name, slot: s.slot, tone: s.tone })))
  const issues: ChartSpecIssue[] = [...assignment.issues]

  // 字段在数据里一次都没出现，多半是拼错了：空数据不判，那时什么字段都「不存在」
  if (rows.length > 0) {
    // 逐个系列核对引用的字段是否在数据里出现过
    for (const s of seriesInput) {
      const fields = s.mark === 'scatter'
        ? [s.x, s.y, s.size, s.datumId, s.color]
        : s.mark === 'bar'
          ? [xFieldOf(s), binEndOf(s), lowFieldOf(s), valueFieldOf(s), s.waterfall?.total, ...(s.trend ?? [])]
          : s.mark === 'candlestick'
            ? [s.x, s.open, s.high, s.low, s.close]
            : s.mark === 'boxplot' ? [s.x, ...(typeof s.y === 'string' ? [s.y] : Object.values(s.y))] : [s.x, lowFieldOf(s), valueFieldOf(s)]
      // 逐个字段
      for (const field of fields) {
        // 可选字段没写：跳过
        if (field == null)
          continue
        // 字段在所有行里都没出现：多半是拼错了，报问题
        if (!rows.some(row => field in row))
          issues.push({ code: DIAGNOSTIC_CODES.chartUnknownField, message: `系列引用的字段「${field}」在数据里不存在`, detail: { field } })
      }
    }
  }

  // 瀑布按每一步的增减取色，涨跌取色另按两个字段：两种取色不能同时成立
  for (const s of seriesInput) {
    // 瀑布取色与涨跌取色不能同时写
    if (s.mark === 'bar' && s.waterfall && s.trend)
      issues.push({ code: DIAGNOSTIC_CODES.chartOptionConflict, message: '柱的涨跌取色（trend）不能与瀑布同写：瀑布已按每一步的增减取色', detail: { series: s.id ?? valueFieldOf(s) } })
  }

  // 小提琴要原始值才画得出密度：y 写成算好的五数字段时画不出来
  for (const s of seriesInput) {
    // 小提琴要原始值，y 写成五数字段就画不出
    if (s.mark === 'boxplot' && s.style === 'violin' && typeof s.y !== 'string')
      issues.push({ code: DIAGNOSTIC_CODES.chartViolinRaw, message: '小提琴图要原始值：y 写成原始值的字段名', detail: { series: s.id ?? s.y.median } })
  }

  // 同一堆叠组的堆叠方式必须一致：柱与折线各自成组；散点不堆叠
  const offsets = new Map<string, Set<string>>()
  // 汇总每个堆叠组写过的堆叠方式
  for (const s of seriesInput) {
    // 不可堆叠、没写堆叠组或没写堆叠方式的跳过
    if (!stackable(s) || s.stack == null || s.stackOffset == null)
      continue
    const group = `${s.mark}:${s.stack}`
    const set = offsets.get(group) ?? new Set<string>()
    set.add(s.stackOffset)
    offsets.set(group, set)
  }
  // 同一组写了不止一种方式：冲突
  for (const [group, set] of offsets) {
    // 方式不止一种
    if (set.size > 1)
      issues.push({ code: DIAGNOSTIC_CODES.chartStackOffsetConflict, message: `堆叠组「${group.slice(group.indexOf(':') + 1)}」的 stackOffset 不一致`, detail: { group, offsets: [...set] } })
  }

  // 柱的堆叠组里有负值时缺省 diverging：正负各自累加，互不抵消
  const hasNegative = (s: CartesianSeries): boolean => rows.some(row => (numberOf(row[valueFieldOf(s)]) ?? 0) < 0)
  // 某系列所在堆叠组的堆叠方式：作者写了就用，柱组里有负值缺省 diverging（正负各自累加），否则不堆叠
  const groupOffset = (s: CartesianSeries): CartesianSeriesSpec['stackOffset'] => {
    // 不可堆叠或没有堆叠组：不堆叠
    if (!stackable(s) || s.stack == null)
      return 'none'
    const members = seriesInput.filter((o): o is CartesianBarSeries | CartesianLineSeries => stackable(o) && o.mark === s.mark && o.stack === s.stack)
    const explicit = members.find(o => o.stackOffset != null)?.stackOffset
    // 组里有人写了方式：用它
    if (explicit)
      return explicit
    return s.mark === 'bar' && members.some(hasNegative) ? 'diverging' : 'none'
  }

  const series = seriesInput.map((s, order): CartesianSeriesSpec => {
    const identity = assignment.series[order]!
    const scatter = s.mark === 'scatter' ? s : null
    return {
      id: identity.id,
      name: identity.name,
      slot: identity.slot,
      tone: identity.tone,
      pattern: identity.pattern,
      mark: s.mark,
      x: xFieldOf(s),
      binEnd: binEndOf(s),
      y: valueFieldOf(s),
      ohlc: s.mark === 'candlestick' ? { open: s.open, high: s.high, low: s.low, close: s.close, style: s.style ?? 'candle' } : null,
      box: s.mark === 'boxplot'
        ? { raw: typeof s.y === 'string' ? s.y : null, stats: typeof s.y === 'string' ? null : s.y, style: s.style ?? 'box', outliers: s.outliers !== false }
        : null,
      size: scatter?.size ?? null,
      // 缺省形状随色槽（语义系列随纹理序号）轮换：颜色分不清时形状还分得开
      // 棒棒糖的点是圆：图例与提示框的色标画成圆
      symbol: scatter
        ? scatter.symbol ?? SYMBOL_NAMES[((identity.slot ?? identity.pattern ?? 1) - 1) % SYMBOL_NAMES.length]!
        : s.mark === 'bar' && s.shape === 'lollipop' ? 'circle' : null,
      jitter: scatter ? Math.min(1, Math.max(0, Number.isFinite(scatter.jitter) ? scatter.jitter! : 0)) : 0,
      datumId: scatter?.datumId ?? null,
      color: scatter?.color ?? null,
      order,
      // 瀑布的每一步接在自己的累计值上，区间自己就有两端：都不参与堆叠
      stack: !stackable(s) || (s.mark === 'bar' && s.waterfall) || lowFieldOf(s) != null ? null : s.stack ?? null,
      waterfall: s.mark === 'bar' && s.waterfall ? { total: s.waterfall.total ?? null } : null,
      stackOffset: groupOffset(s),
      curve: s.mark === 'line' ? CURVES[s.curve ?? 'linear'] : 'linear',
      // 区间带只铺带：按面积画，定义域也盖住下端
      area: s.mark === 'line' && (s.area === true || lowFieldOf(s) != null),
      yLow: lowFieldOf(s),
      shape: s.mark === 'bar' ? s.shape ?? 'bar' : 'bar',
      symbols: s.mark === 'line' ? (s.symbols ?? 'auto') : 'none',
      connectNulls: s.mark === 'line' && s.connectNulls === true,
      labels: stackable(s) ? s.labels ?? 'none' : 'none',
      endLabel: s.mark === 'line' && s.endLabel === true,
      trend: s.mark === 'bar' && s.trend ? s.trend : null,
    }
  })

  const keyScale = inferKeyScale(rows, seriesInput, xa)
  const keys: ChartKey[] = []
  const keyIndex = new Map<string, number>()
  // 登记一个键：无效的与已登记的跳过
  const add = (value: ChartKey): void => {
    const id = cartesianKeyId(value)
    // 无效或已登记
    if (id == null || keyIndex.has(id))
      return
    keyIndex.set(id, keys.length)
    keys.push(value)
  }
  // 类目轴且作者给了定义域：键序按作者给的
  if ((keyScale === 'band' || keyScale === 'point') && xa.domain) {
    // 逐个登记
    for (const value of xa.domain)
      add(value)
  }
  else {
    const seen: ChartKey[] = []
    // 否则按数据收集键：逐行、逐系列取自变量值
    for (const row of rows) {
      // 逐个系列
      for (const s of seriesInput) {
        const value = row[xFieldOf(s)]
        // 只收日期、数、字符串
        if (value instanceof Date || typeof value === 'number' || typeof value === 'string')
          seen.push(value)
      }
    }
    // 连续轴按数值排序，类目轴保持首次出现的次序
    if (keyScale === 'time' || keyScale === 'utc' || isContinuousKind(keyScale))
      seen.sort((a, b) => Number(a instanceof Date ? a.valueOf() : a) - Number(b instanceof Date ? b.valueOf() : b))
    for (const value of seen)
      add(value)
  }

  issues.push(...scaleParamIssues(xa, 'x'), ...scaleParamIssues(ya, 'y'))
  return {
    rows,
    series,
    issues,
    orientation: orientation ?? 'vertical',
    keyScale,
    valueScale: ya.scale && isContinuousKind(ya.scale) ? ya.scale : 'linear',
    keys,
    keyIndex,
    xAxis: xa,
    yAxis: ya,
  }
}
