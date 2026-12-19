/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的布局段：缩放窗口、比例尺、坐标轴与绘图区，以及标签要在两端收进的边距。

import type { AxisLayout, AxisScale, AxisWindow, BandScale, ContinuousScale, FontSpec, NumberFormatSpec, Rect, TextMeasurer, TimeScale } from '@xihan-ui/viz'
import type { ChartKey, ChartMetrics, ChartSize } from '../shared/chart'
import type { CartesianDerived, CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianDomains } from './cartesian-chart.domain'
import type { CartesianFormats } from './cartesian-chart.format'
import type { CartesianAnnotation, CartesianWindow, CartesianWindowRatio, CartesianZoom } from './cartesian-chart.types'
import { cachedDateTimeFormat } from '@xihan-ui/core'
import {
  createNumberFormat,
  domainToWindow,
  FULL_WINDOW,
  indexRangeToWindow,
  isFullWindow,
  layoutAxis,
  scaleBand,
  scalePoint,
  scaleTime,
  scaleUtc,
  solvePlotRect,
  windowToDomain,
} from '@xihan-ui/viz'
import { zonedTimeIntervals } from '../shared/chart/time-zone'
import { seriesValues, valueDomainOf } from './cartesian-chart.domain'
import { cartesianFormats, isDateFormat } from './cartesian-chart.format'
import { axisTimeZone, continuousScaleOf, filled, isContinuousKind } from './cartesian-chart.normalize'

export interface CartesianLayout {
  readonly domains: CartesianDomains
  readonly size: ChartSize
  readonly plot: Rect
  /** 自变量轴的比例尺：类目轴为 band / point，连续轴为 linear / log / time。 */
  readonly keyScale: AxisScale
  readonly valueScale: ContinuousScale
  readonly keyAxis: AxisLayout
  readonly valueAxis: AxisLayout
  /** 每个键在自变量方向上的像素中心；分箱的柱是箱的正中。 */
  readonly keyCenters: readonly number[]
  /** 分箱的柱：键的位置 → 这一箱两端的像素（起点、止点）。 */
  readonly binSpans: ReadonlyMap<number, readonly [number, number]>
  /** 类目轴的带宽；连续轴为 0。 */
  readonly bandwidth: number
  readonly font: FontSpec
  readonly metrics: ChartMetrics
  readonly measurer: TextMeasurer
  readonly formats: CartesianFormats
  /** 堆叠柱写合计。 */
  readonly totals: boolean
  /** 注释：参考线、参考带、标出的数据、平均线与趋势线。 */
  readonly annotations: readonly CartesianAnnotation[]
  /** 平均线缺省标签的前缀。 */
  readonly averageLabel: string
  /** 生效的缩放窗口在两根轴上的比例：不能缩放的方向是整条轴。 */
  readonly window: CartesianWindowRatio
  /** 连续轴或数值轴被缩放：窗外的标记要裁掉。 */
  readonly clipped: boolean
  /** 连续自变量轴取整后的整条定义域（日期取时间值）：缩放窗口的比例对着它；类目轴为 null。 */
  readonly keyExtent: readonly [number, number] | null
  /** 类目轴被缩放时露出的键的下标范围（含两端）；没缩放是整条。 */
  readonly keyRange: readonly [number, number]
  /** 数值轴取整后的整条定义域：y 窗口的比例对着它。 */
  readonly valueExtent: readonly [number, number]
}

/**
 * 刻度格式器按比例尺建一次：时间与数值格式器各带几份 Intl 实例，逐个标签现建会让一次布局慢上一个量级。
 * 求绘图区时每一轮都换一份比例尺，按比例尺对象记住即可。
 */
export function perScale(build: (scale: AxisScale) => (value: unknown) => string): (scale: AxisScale) => (value: unknown) => string {
  const built = new WeakMap<AxisScale, (value: unknown) => string>()
  return (scale) => {
    let format = built.get(scale)
    // 同一比例尺只建一次
    if (!format) {
      format = build(scale)
      built.set(scale, format)
    }
    return format
  }
}

/** 连续自变量轴上的键换成数：日期取时间值。 */
function keyNumber(key: ChartKey): number {
  return key instanceof Date ? key.valueOf() : Number(key)
}

/**
 * 定义域里的一段换成整条轴上的比例；两端不是有限数、对数轴取到非正数、整条轴只有一个值，
 * 或这一段整个落在整条轴之外（数据还没到、窗口指着已经挤掉的时段）时是整条轴。
 */
export function ratioOf(range: readonly [number, number], full: readonly [number, number], kind: 'linear' | 'log'): AxisWindow {
  const valid = (v: number): boolean => Number.isFinite(v) && (kind !== 'log' || v > 0)
  // 任一端不是合法数（对数轴还要为正）、或整条轴只有一个值：没有比例可言，当作整条轴
  if (!range.every(valid) || !full.every(valid) || full[0] === full[1])
    return FULL_WINDOW
  const overlaps = Math.max(range[0], range[1]) >= Math.min(full[0], full[1]) && Math.min(range[0], range[1]) <= Math.max(full[0], full[1])
  return overlaps ? domainToWindow(range, full, kind) : FULL_WINDOW
}

/** 是不是类目比例尺（band 或 point）。 */
export function isCategoryScale(scale: AxisScale): scale is BandScale<string | number> {
  return scale.kind === 'band' || scale.kind === 'point'
}

/** 类目轴的键：日期换成时间值当键，格式器再按日期写。 */
function categoryKey(key: ChartKey): string | number {
  return key instanceof Date ? key.valueOf() : key
}

/** 直角坐标图的布局：先把缩放窗口换成露出的类目或定义域，再建自变量与数值两根轴的比例尺和刻度格式，交给求解器算出绘图区与坐标轴，最后整理成布局结果。 */
export function layoutCartesian(
  domains: CartesianDomains,
  size: ChartSize,
  metrics: ChartMetrics,
  measurer: TextMeasurer,
  measurerVersion: number,
  locale: string,
  totals: boolean,
  annotations: readonly CartesianAnnotation[],
  averageLabel: string,
  zoom: CartesianZoom,
  zoomWindow: CartesianWindow,
): CartesianLayout {
  void measurerVersion
  const { spec } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const font = metrics.font
  const formats = cartesianFormats(spec, locale)
  const categoryKeys = spec.keys.map(categoryKey)
  const keyOf = new Map(categoryKeys.map((k, i) => [k, spec.keys[i]!]))
  const keyAxisConfig = spec.xAxis
  // 缩放窗口写的是定义域里的值，这里换成整条轴上的比例；不能缩放的方向是整条轴。
  // 类目轴按窗口露出一段键，连续轴与数值轴按窗口换定义域
  const zoomX = zoom === 'x' || zoom === 'xy'
  const zoomY = zoom === 'y' || zoom === 'xy'
  const category = spec.keyScale === 'band' || spec.keyScale === 'point'
  const keyKind = spec.keyScale === 'log' ? 'log' : 'linear'
  let windowX: AxisWindow = FULL_WINDOW
  let keyRange: [number, number] = [0, categoryKeys.length - 1]
  if (category && zoomX && zoomWindow.x && categoryKeys.length > 0) {
    // 两端的类目不在数据里时取轴的那一端：数据往后推、窗口的首个类目滚出去时窗口照样有效
    const indexOf = (key: ChartKey, missing: number): number => {
      const i = categoryKeys.indexOf(categoryKey(key))
      return i < 0 ? missing : i
    }
    const a = indexOf(zoomWindow.x[0], 0)
    const b = indexOf(zoomWindow.x[1], categoryKeys.length - 1)
    keyRange = [Math.min(a, b), Math.max(a, b)]
    windowX = indexRangeToWindow(keyRange[0], keyRange[1], categoryKeys.length)
  }
  const shownKeys = categoryKeys.slice(keyRange[0], keyRange[1] + 1)
  const barCount = domains.derived.visible.some(s => s.spec.mark === 'bar')
  const scatterOnly = spec.series.length > 0 && spec.series.every(s => s.mark === 'scatter')
  // 散点落在定义域两端时整个点要在绘图区里、不压在坐标轴线上：连续轴两端各收进一截，气泡收进最大半径，
  // 普通的点收进一个点的直径（半径加上与轴线之间的一道空隙）
  const scattered = domains.derived.visible.some(s => s.spec.mark === 'scatter')
  const margin = domains.size != null ? metrics.barMax : scattered ? metrics.pointSize : 0
  const inset = ([a, b]: [number, number]): [number, number] => {
    const dir = Math.sign(b - a) || 1
    return Math.abs(b - a) > margin * 4 ? [a + dir * margin, b - dir * margin] : [a, b]
  }

  // 自变量轴沿哪个方向；horizontal 下类目自上而下排
  const along = (plot: Rect): [number, number] => vertical
    ? (keyAxisConfig.reverse ? [plot.x + plot.width, plot.x] : [plot.x, plot.x + plot.width])
    : (keyAxisConfig.reverse ? [plot.y + plot.height, plot.y] : [plot.y, plot.y + plot.height])
  const across = (plot: Rect): [number, number] => inset(vertical
    ? (spec.yAxis.reverse ? [plot.y, plot.y + plot.height] : [plot.y + plot.height, plot.y])
    : (spec.yAxis.reverse ? [plot.x + plot.width, plot.x] : [plot.x, plot.x + plot.width]))

  let keyExtent: [number, number] | null = null
  let valueExtent: [number, number] = [domains.value[0], domains.value[1]]
  let windowY: AxisWindow = FULL_WINDOW
  // 自变量轴的比例尺（绘图区尺寸定下来才算得出）：类目轴按露出的键排带或点，连续轴按定义域与窗口建
  const keyScaleOf = (plot: Rect): AxisScale => {
    const range = along(plot)
    // 带状类目轴：柱的带，柱图留的间隙更大
    if (spec.keyScale === 'band')
      return scaleBand({ domain: shownKeys, range, paddingInner: barCount ? 0.2 : 0.1, paddingOuter: barCount ? 0.1 : 0.05 })
    // 点状类目轴：点落在带的中心
    if (spec.keyScale === 'point')
      return scalePoint({ domain: shownKeys, range, paddingOuter: 0.5 })
    const [lo, hi] = domains.key ?? [0, 1]
    const inner = inset(range)
    // 按给定的定义域建一把连续比例尺：时间轴按时区，其余按自变量轴的类型
    const make = ([a, b]: readonly [number, number]): AxisScale => {
      if (spec.keyScale === 'time' || spec.keyScale === 'utc') {
        // 给了时区：整点、整天与月初按那个时区的墙上时间排，标签也按它写
        const zone = axisTimeZone(spec.xAxis)
        const zoned = zone ? { intervals: zonedTimeIntervals(zone)!, timeZone: zone } : {}
        const domain = [new Date(a), new Date(b)]
        return spec.keyScale === 'time' ? scaleTime({ domain, range: inner, ...zoned }) : scaleUtc({ domain, range: inner, ...zoned })
      }
      return continuousScaleOf(isContinuousKind(spec.keyScale) ? spec.keyScale : 'linear', [a, b], inner, spec.xAxis)
    }
    let full = make([lo, hi])
    // 只有散点时自变量是一个量而不是序列：两端缺省取整到刻度上，与数值轴一致
    if ((spec.xAxis.nice ?? scatterOnly) && spec.keyScale !== 'time' && spec.keyScale !== 'utc')
      full = (full as ContinuousScale).nice()
    // 窗口按取整后的整条轴换算：越出整条轴的部分夹回来
    const extent = (full.domain as readonly (number | Date)[]).map(v => (v instanceof Date ? v.valueOf() : v)) as [number, number]
    keyExtent = extent
    // 缩放了自变量：窗口换成整条轴上的比例
    if (zoomX && zoomWindow.x)
      windowX = ratioOf([keyNumber(zoomWindow.x[0]), keyNumber(zoomWindow.x[1])], extent, keyKind)
    // 窗口盖满整条轴：直接用整条轴的比例尺
    if (isFullWindow(windowX))
      return full
    return make(windowToDomain(windowX, extent, keyKind))
  }

  const valueSpec: NumberFormatSpec = typeof spec.yAxis.format === 'object' && !isDateFormat(spec.yAxis.format)
    ? spec.yAxis.format
    : domains.percent ? { style: 'percent' } : {}
  // 数值轴的刻度数按像素密度推：纵轴 2.5 倍行高一个；横轴按两端标签的实测宽度加两行字高的间隙一个。
  // 取整、坐标轴的刻度与标签精度用同一个数，末端才落在刻度上
  const endLabelWidth = (): number => {
    const format = typeof spec.yAxis.format === 'function'
      ? spec.yAxis.format
      : createNumberFormat(locale, valueSpec) as (value: number) => string
    return Math.max(...domains.value.map(v => measurer.measure(format(v), font).width))
  }
  const valueTickCount = (range: readonly number[]): number => typeof spec.yAxis.ticks === 'number'
    ? spec.yAxis.ticks
    : Math.max(2, Math.floor(Math.abs(range[1]! - range[0]!) / (vertical ? font.lineHeight * 2.5 : endLabelWidth() + font.lineHeight * 2)))
  // 柱端外侧的标签与合计写在绘图区里：值域两端各收进一截，最高（最低）的那根柱外面也有地方写
  const pad = labelPadding(domains.derived, totals, formats, measurer, font, metrics)
  // 数值轴只按窗口里露出的键取（fit: window）：连续轴两端各带一个相邻的键，折线从边上连进来时不出界；
  // 窗口里没有数据时仍按全部数据
  let fitted: readonly [number, number] | null = null
  // 数值轴只按窗口里露出的键取（fit 为 window）；窗口里没有数据时仍按全部数据
  if (spec.yAxis.fit === 'window' && zoomX && zoomWindow.x) {
    let inWindow: (k: number) => boolean
    // 类目轴：键的序号落在露出的区间里
    if (category) {
      inWindow = k => k >= keyRange[0] && k <= keyRange[1]
    }
    else {
      const a = Math.min(keyNumber(zoomWindow.x[0]), keyNumber(zoomWindow.x[1]))
      const b = Math.max(keyNumber(zoomWindow.x[0]), keyNumber(zoomWindow.x[1]))
      const numbers = spec.keys.map(keyNumber)
      let below = -1
      let above = -1
      numbers.forEach((v, k) => {
        // 窗口左边最靠近的键
        if (v < a && (below < 0 || v > numbers[below]!))
          below = k
        // 窗口右边最靠近的键
        if (v > b && (above < 0 || v < numbers[above]!))
          above = k
      })
      inWindow = k => (numbers[k]! >= a && numbers[k]! <= b) || k === below || k === above
    }
    const values = seriesValues(domains.derived, (s, j) => inWindow(s.keyAt ? s.keyAt[j]! : j))
    // 窗口里有数据才收窄
    if (values.length > 0)
      fitted = valueDomainOf(domains.derived, values, annotations, domains.percent).value
  }
  // 数值轴的比例尺（绘图区尺寸定下来才算得出）：先取整、记下整条轴的范围，再按纵向缩放窗口截出露出的一段
  const valueScaleOf = (plot: Rect): ContinuousScale => {
    const [r0, r1] = across(plot)
    const dir = Math.sign(r1 - r0) || 1
    const range: [number, number] = [r0 + dir * pad.low, r1 - dir * pad.high]
    const [lo, hi] = fitted ?? domains.value
    const make = ([a, b]: readonly [number, number]): ContinuousScale => continuousScaleOf(spec.valueScale, [a, b], range, spec.yAxis)
    const base = make([lo, hi])
    const full = spec.yAxis.nice === false || domains.percent ? base : base.nice(valueTickCount(range))
    const valueKind = spec.valueScale === 'log' ? 'log' : 'linear'
    valueExtent = full.domain as [number, number]
    windowY = zoomY && zoomWindow.y ? ratioOf(zoomWindow.y, valueExtent, valueKind) : FULL_WINDOW
    // 没有纵向缩放：整条轴
    if (isFullWindow(windowY))
      return full
    return make(windowToDomain(windowY, valueExtent, valueKind))
  }

  const valueTickFormat = perScale((scale) => {
    const own = spec.yAxis.format
    // 作者给了格式函数就用它
    if (typeof own === 'function')
      return value => own(value)
    const continuous = scale as ContinuousScale
    const format = continuous.tickFormat(locale, valueTickCount(continuous.range), valueSpec)
    return value => format(value as number)
  })
  const keyTickFormat = perScale((scale) => {
    // 类目轴：刻度标签写类目名
    if (isCategoryScale(scale))
      return value => formats.key(keyOf.get(value as string | number) ?? (value as ChartKey))
    const own = spec.xAxis.format
    // 作者给了格式函数就用它
    if (typeof own === 'function')
      return value => own(value)
    // 时间轴：作者给了日期格式按它写（有时区按那个时区），否则用比例尺自带的刻度格式
    if (scale.kind === 'time' || scale.kind === 'utc') {
      // 日期格式选项
      if (isDateFormat(own)) {
        const dates = cachedDateTimeFormat(locale, { ...own, timeZone: axisTimeZone(spec.xAxis) ?? own.timeZone })
        return value => dates.format(value as Date)
      }
      const format = (scale as TimeScale).tickFormat(locale)
      return value => format(value as Date)
    }
    const format = (scale as ContinuousScale).tickFormat(locale)
    return value => format(value as number)
  })

  const common = {
    measure: measurer,
    font,
    minLabelGap: metrics.labelGap * 2,
    labelGap: metrics.labelGap,
  }
  const maxLabel = Math.max(48, size.width * 0.3)
  const keyPosition = vertical ? 'bottom' : 'left'
  const valuePosition = vertical ? 'left' : 'bottom'
  // 类目轴不画刻度线（标签居中于带），连续自变量轴画；数值轴只有标签与网格
  const keyTicks = spec.keyScale === 'band' || spec.keyScale === 'point' ? 0 : metrics.tickLength

  // 上沿留半行：纵轴最上面那个刻度标签居中于绘图区上沿。连续横轴的最后一个标签居中于右沿，右边留出它的一半
  const lastValueLabel = formats.value(domains.value[1])
  const rightInset = !vertical || (spec.keyScale !== 'band' && spec.keyScale !== 'point')
    ? Math.ceil(measurer.measure(vertical ? formats.key(spec.keys.at(-1) ?? '') : lastValueLabel, font).width / 2)
    : 0
  // 竖向的线尾标签写在最后一个点的右边：右边距取它与连续横轴末端标签所需的较大者
  const endInset = vertical ? pad.end : 0
  const outer: Rect = {
    x: 0,
    y: Math.ceil(font.lineHeight / 2),
    width: Math.max(0, size.width - Math.max(rightInset, endInset)),
    height: Math.max(0, size.height - Math.ceil(font.lineHeight / 2)),
  }

  let keyFormatScale: AxisScale | null = null
  let valueFormatScale: AxisScale | null = null
  const valueAxisConfig = {
    ...common,
    format: (v: unknown) => valueTickFormat(valueFormatScale as AxisScale)(v),
    ticks: spec.yAxis.ticks,
    labelOverflow: spec.yAxis.labelOverflow ?? 'auto',
    maxLabelSize: maxLabel,
    tickLength: 0,
    title: spec.yAxis.title,
    minThickness: spec.yAxis.minSize,
  } as const
  const solved = solvePlotRect({
    outer,
    axes: {
      [keyPosition]: {
        ...common,
        format: (v: unknown) => keyTickFormat(keyFormatScale as AxisScale)(v),
        ticks: spec.xAxis.ticks,
        labelOverflow: spec.xAxis.labelOverflow ?? 'auto',
        maxLabelSize: maxLabel,
        tickLength: keyTicks,
        title: spec.xAxis.title,
        minThickness: spec.xAxis.minSize,
      },
      [valuePosition]: valueAxisConfig,
    },
    scales: {
      [keyPosition]: (plot: Rect) => (keyFormatScale = keyScaleOf(plot)),
      [valuePosition]: (plot: Rect) => (valueFormatScale = valueScaleOf(plot)),
    },
  })

  const keyScale = solved.scales[keyPosition] as AxisScale
  const valueScale = solved.scales[valuePosition] as ContinuousScale
  // 横向的数值轴按取整用的同一个刻度数重排：坐标轴自己按标签宽度排出的刻度更密，步长与取整对不上，
  // 定义域的末端会落在两个刻度之间。横向数值轴在底边，厚度只随字高，重排不改绘图区
  const valueAxis = vertical || Array.isArray(spec.yAxis.ticks)
    ? solved.axes[valuePosition] as AxisLayout
    : layoutAxis({ ...valueAxisConfig, scale: valueScale, position: valuePosition, ticks: valueTickCount(valueScale.range) })
  const bandwidth = isCategoryScale(keyScale) ? keyScale.bandwidth : 0
  // 分箱的柱：每一箱在自变量方向上的两端像素，键的中心落在箱的正中
  const binSpans = new Map<number, readonly [number, number]>()
  // 连续自变量轴上的分箱：每一箱的两端在轴上有位置
  if (!isCategoryScale(keyScale)) {
    const mapKey = (v: number): number => (keyScale.map as (v: unknown) => number | undefined)(spec.keyScale === 'time' || spec.keyScale === 'utc' ? new Date(v) : v) ?? Number.NaN
    // 逐个系列的分箱止点
    for (const s of domains.derived.visible) {
      s.ends?.forEach((end, j) => {
        const key = spec.keys[j]!
        // 缺止点、或这个键已记过：跳过
        if (end == null || binSpans.has(j))
          return
        const span = [mapKey(key instanceof Date ? key.valueOf() : Number(key)), mapKey(end)] as const
        // 两端都算得出像素才记
        if (span.every(Number.isFinite))
          binSpans.set(j, span)
      })
    }
  }
  const keyCenters = spec.keys.map((key, j) => {
    // 类目轴：键的中心是它那条带（或那个点）的中心
    if (isCategoryScale(keyScale)) {
      const at = (keyScale.map as (k: string | number) => number | undefined)(categoryKey(key))
      return at == null ? Number.NaN : at + bandwidth / 2
    }
    const span = binSpans.get(j)
    // 分箱的柱：键的中心落在这一箱的正中
    if (span)
      return (span[0] + span[1]) / 2
    const at = (keyScale.map as (v: unknown) => number | undefined)(key)
    return at ?? Number.NaN
  })
  return {
    keyExtent,
    valueExtent,
    window: { x: windowX, y: windowY },
    clipped: (!category && !isFullWindow(windowX)) || !isFullWindow(windowY),
    keyRange,
    binSpans,
    domains,
    size,
    plot: solved.plot,
    keyScale,
    valueScale,
    keyAxis: solved.axes[keyPosition] as AxisLayout,
    valueAxis,
    keyCenters,
    bandwidth,
    font,
    metrics,
    measurer,
    formats,
    totals,
    annotations,
    averageLabel,
  }
}

/** 堆叠组的合计：每个键上正值与负值各自的和。百分比堆叠不写合计。 */
export function stackTotals(derived: CartesianDerived): Map<string, { positive: (number | null)[], negative: (number | null)[], members: CartesianSeriesValues[] }> {
  const groups = new Map<string, { positive: (number | null)[], negative: (number | null)[], members: CartesianSeriesValues[] }>()
  const n = derived.spec.keys.length
  // 逐个可见系列
  for (const s of derived.visible) {
    // 只汇总堆叠的柱；百分比堆叠不写合计
    if (s.spec.mark !== 'bar' || s.spec.stack == null || s.spec.stackOffset === 'expand')
      continue
    const group = groups.get(s.spec.stack) ?? { positive: filled<number | null>(n, null), negative: filled<number | null>(n, null), members: [] }
    group.members.push(s)
    s.values.forEach((v, j) => {
      // 缺失值不计
      if (v == null)
        return
      // 非负的归到正的一侧，负的归到负的一侧
      if (v >= 0)
        group.positive[j] = (group.positive[j] ?? 0) + v
      else
        group.negative[j] = (group.negative[j] ?? 0) + v
    })
    groups.set(s.spec.stack, group)
  }
  return groups
}

/** 线尾标签的文字：系列名与末值。 */
export function endLabelText(s: CartesianSeriesValues, formats: CartesianFormats): { text: string, index: number } | null {
  // 从尾往头找第一个有值的点
  for (let j = s.values.length - 1; j >= 0; j--) {
    const v = s.values[j]
    // 有值就以它作线尾
    if (v != null)
      return { text: `${s.spec.name} ${formats.value(v)}`, index: j }
  }
  return null
}

/**
 * 标签要占的地方：high 与 low 是数值轴两端要收进的像素（柱端外侧的标签、合计、折线点上的标签），
 * end 是竖向时线尾标签要的右边距。竖向只要一行字高，横向要最宽的那个标签。
 */
function labelPadding(
  derived: CartesianDerived,
  totals: boolean,
  formats: CartesianFormats,
  measurer: TextMeasurer,
  font: FontSpec,
  metrics: ChartMetrics,
): { high: number, low: number, end: number } {
  const vertical = derived.spec.orientation === 'vertical'
  const gap = metrics.labelGap
  const across = (text: string): number => (vertical ? font.lineHeight : measurer.measure(text, font).width) + gap
  let high = 0
  let low = 0
  let end = 0
  // 逐个系列收集标签要占的边距
  for (const s of derived.visible) {
    // 棒棒糖的点落在数值上：贴着定义域两端的点整个落在绘图区里，两端各收进一个点的半径加描边环
    if (s.spec.mark === 'bar' && s.spec.shape === 'lollipop') {
      const reach = metrics.pointSize * 0.75 + metrics.gap
      high = Math.max(high, reach)
      low = Math.max(low, reach)
    }
    const outside = s.spec.mark === 'bar' && s.spec.labels === 'end' && s.spec.stack == null
    const onPoints = s.spec.mark === 'line' && s.spec.labels === 'end'
    // 柱外侧的标签或折线点上的标签：按最长的数值标签留边
    if (outside || onPoints) {
      // 逐个数值
      for (const v of s.values) {
        // 缺失值不写标签
        if (v == null)
          continue
        const need = across(formats.value(v)) + (onPoints ? metrics.pointSize / 2 : 0)
        // 折线点上的标签总写在点的上方（横向在右侧），不随正负翻面
        if (v >= 0 || onPoints)
          high = Math.max(high, need)
        else
          low = Math.max(low, need)
      }
    }
    // 线尾标签：以写出来的宽度留边
    if (s.spec.endLabel) {
      const label = endLabelText(s, formats)
      if (label) {
        // 被推开时整列再往右挪出引导线的长度：按挪开的情形留足
        const width = measurer.measure(label.text, font).width + gap * 6 + metrics.pointSize / 2
        // 竖向留在右边，横向留在数值轴的远端
        if (vertical)
          end = Math.max(end, width)
        else
          high = Math.max(high, width)
      }
    }
  }
  // 堆叠合计的标签：按正、负两侧最长的合计留边
  if (totals) {
    // 逐个堆叠组
    for (const group of stackTotals(derived).values()) {
      // 正的一侧
      for (const v of group.positive) {
        // 缺失的位置没有合计
        if (v != null)
          high = Math.max(high, across(formats.value(v)))
      }
      // 负的一侧
      for (const v of group.negative) {
        // 缺失的位置没有合计
        if (v != null)
          low = Math.max(low, across(formats.value(v)))
      }
    }
  }
  return { high: Math.ceil(high), low: Math.ceil(low), end: Math.ceil(end) }
}
