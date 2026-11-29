/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的布局段：自变量的整条轴、缩放窗口与露出的下标区间，比例尺、坐标轴与绘图区；逐点换算走线性映射，不建 Date。

import type { AxisLayout, AxisScale, ContinuousScale, FontSpec, Rect, TextMeasurer, TimeIntervalSet, TimeScale } from '@xihan-ui/viz'
import type { ChartKey, ChartMetrics, ChartSize } from '../shared/chart'
import type { CartesianColumnsSpec } from './cartesian-chart.columns-normalize'
import type { CartesianColumns } from './cartesian-chart.columns-view'
import type { CartesianFormats } from './cartesian-chart.format'
import type { CartesianAnnotation, CartesianWindow, CartesianWindowRatio, CartesianZoom } from './cartesian-chart.types'
import { cachedDateTimeFormat } from '@xihan-ui/core'
import {
  createTimeFormat,
  FULL_WINDOW,
  indexRangeToWindow,
  isFullWindow,
  localIntervals,
  scaleLinear,
  scaleTime,
  scaleUtc,
  solvePlotRect,
  utcIntervals,
  windowToDomain,
} from '@xihan-ui/viz'
import { bisectLeft, bisectRight, ordinalTimeTicks } from '@xihan-ui/viz/columns'
import { zonedTimeIntervals } from '../shared/chart/time-zone'
import { annotationValues, columnsColorDomain, columnsValueDomain } from './cartesian-chart.columns-domain'
import { isDateFormat } from './cartesian-chart.format'
import { perScale, ratioOf } from './cartesian-chart.layout'
import { axisTimeZone, continuousScaleOf } from './cartesian-chart.normalize'

export interface CartesianColumnsLayout {
  readonly size: ChartSize
  readonly plot: Rect
  readonly metrics: ChartMetrics
  readonly font: FontSpec
  readonly measurer: TextMeasurer
  readonly formats: CartesianFormats
  /** 自变量轴的比例尺：等距轴是下标的线性比例尺。 */
  readonly keyScale: AxisScale
  readonly valueScale: ContinuousScale
  readonly keyAxis: AxisLayout
  readonly valueAxis: AxisLayout
  /** 自变量换成像素：连续轴取自变量的值，等距轴取下标。 */
  readonly keyToPixel: (value: number) => number
  /** 像素换回自变量：连续轴是值，等距轴是带小数的下标。 */
  readonly pixelToKey: (pixel: number) => number
  /** 露出的下标区间 [from, to)，两头各多带一个点：折线从边上连进来。 */
  readonly from: number
  readonly to: number
  /** 相邻两个键的像素间距：等距轴是一格，连续轴取露出的一段里最近的两个键。 */
  readonly step: number
  readonly window: CartesianWindowRatio
  /** 连续自变量轴的整条定义域；等距轴为 null。 */
  readonly keyExtent: readonly [number, number] | null
  /** 等距轴露出的下标范围（含两端）；连续轴是整条。 */
  readonly keyRange: readonly [number, number]
  readonly valueExtent: readonly [number, number]
  /** 窗口没铺满整条轴：注释按绘图区裁剪。 */
  readonly clipped: boolean
  /** 按值着色的值域；没有按值着色为 null。 */
  readonly color: readonly [number, number] | null
  /** 气泡大小的上界；没有气泡为 null。 */
  readonly sizeMax: number | null
}

export interface CartesianColumnsLayoutInput {
  readonly size: ChartSize
  readonly metrics: ChartMetrics
  readonly measurer: TextMeasurer
  readonly measurerVersion: number
  readonly locale: string
  /** 管线按规格与语言记住的那份格式：布局每次都现建会多构造几个 Intl 实例。 */
  readonly formats: CartesianFormats
  readonly zoom: CartesianZoom
  readonly window: CartesianWindow
  readonly annotations: readonly CartesianAnnotation[]
}

/** 自变量写成数：日期取时间值。 */
export function columnsKeyNumber(key: ChartKey): number {
  return key instanceof Date ? key.valueOf() : Number(key)
}

/** 时间轴的间隔与时区：给了时区用那个时区的墙上时间，否则 time 按本地、utc 按 UTC。 */
export function intervalsOf(spec: CartesianColumnsSpec): { intervals: TimeIntervalSet, timeZone: string | undefined } {
  const zone = axisTimeZone(spec.base.xAxis)
  if (zone)
    return { intervals: zonedTimeIntervals(zone)!, timeZone: zone }
  return spec.base.keyScale === 'utc' ? { intervals: utcIntervals, timeZone: 'UTC' } : { intervals: localIntervals, timeZone: undefined }
}

/** 线性映射与它的反算：时间与数值的连续轴、等距轴的下标都是线性的，逐点换算不建 Date。 */
function affine(d0: number, d1: number, r0: number, r1: number): { to: (v: number) => number, from: (px: number) => number } {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0)
  return {
    to: v => r0 + (v - d0) * k,
    from: px => (k === 0 ? d0 : d0 + (px - r0) / k),
  }
}

export function layoutColumns(columns: CartesianColumns, input: CartesianColumnsLayoutInput): CartesianColumnsLayout {
  const { spec, key, visible } = columns
  const { base } = spec
  const { size, metrics, measurer, locale, formats, zoom, window: zoomWindow, annotations } = input
  void input.measurerVersion
  const n = columns.length
  const font = metrics.font
  const zoomX = zoom === 'x' || zoom === 'xy'
  const zoomY = zoom === 'y' || zoom === 'xy'
  const scatterOnly = visible.length > 0 && visible.every(s => s.spec.mark === 'scatter')
  const bandMarks = visible.some(s => s.spec.mark === 'bar' || s.spec.mark === 'candlestick')

  // —— 自变量：整条轴、窗口、露出的下标区间 ——
  let keyExtent: [number, number] | null = null
  let windowX = FULL_WINDOW
  let keyRange: [number, number] = [0, Math.max(0, n - 1)]
  let domain: [number, number] = [0, 1]
  if (spec.ordinal) {
    if (zoomX && zoomWindow.x && key && n > 0) {
      const a = columnsKeyNumber(zoomWindow.x[0])
      const b = columnsKeyNumber(zoomWindow.x[1])
      const first = Math.min(n - 1, bisectLeft(key, Math.min(a, b)))
      const last = Math.max(first, Math.min(n - 1, bisectRight(key, Math.max(a, b)) - 1))
      keyRange = [first, last]
      windowX = indexRangeToWindow(first, last, n)
    }
    domain = [keyRange[0] - 0.5, keyRange[1] + 0.5]
  }
  else {
    let lo = Number.POSITIVE_INFINITY
    let hi = Number.NEGATIVE_INFINITY
    if (key && n > 0) {
      lo = key[0] as number
      hi = key[n - 1] as number
    }
    for (const s of visible) {
      const e = s.xExtent?.extent(0, n)
      if (e) {
        lo = Math.min(lo, e.min)
        hi = Math.max(hi, e.max)
      }
    }
    for (const v of annotationValues(annotations, 'x')) {
      lo = Math.min(lo, v)
      hi = Math.max(hi, v)
    }
    const xa = base.xAxis
    if (xa.min != null)
      lo = columnsKeyNumber(xa.min)
    if (xa.max != null)
      hi = columnsKeyNumber(xa.max)
    keyExtent = !Number.isFinite(lo) || !Number.isFinite(hi) ? [0, 1] : lo === hi ? [lo - 1, hi + 1] : [lo, hi]
    if (zoomX && zoomWindow.x)
      windowX = ratioOf([columnsKeyNumber(zoomWindow.x[0]), columnsKeyNumber(zoomWindow.x[1])], keyExtent, 'linear')
    domain = isFullWindow(windowX) ? keyExtent : windowToDomain(windowX, keyExtent, 'linear') as [number, number]
  }
  let from = 0
  let to = n
  if (key && n > 0) {
    if (spec.ordinal) {
      from = Math.max(0, keyRange[0] - 1)
      to = Math.min(n, keyRange[1] + 2)
    }
    else {
      from = Math.max(0, bisectLeft(key, domain[0]) - 1)
      to = Math.min(n, bisectRight(key, domain[1]) + 1)
    }
  }

  // —— 数值：全部数据，或只按窗口里露出的一段；不合法的定义域由管线按全部数据报出，这里只取退回的值 ——
  const fitWindow = base.yAxis.fit === 'window' && !scatterOnly
  const log = base.valueScale === 'log'
  const { value } = columnsValueDomain(columns, annotations, fitWindow ? from : 0, fitWindow ? to : n)

  // —— 按值着色与气泡：全部数据共用一把尺 ——
  const color = columnsColorDomain(columns)
  let sizeMax: number | null = null
  for (const s of visible) {
    const z = s.sizeExtent?.extent(0, n)
    if (z)
      sizeMax = Math.max(sizeMax ?? 0, z.max)
  }

  // —— 坐标轴与绘图区 ——
  const valueSpec = typeof base.yAxis.format === 'object' && !isDateFormat(base.yAxis.format) ? base.yAxis.format : {}
  const valueTickCount = (range: readonly number[]): number => typeof base.yAxis.ticks === 'number'
    ? base.yAxis.ticks
    : Math.max(2, Math.floor(Math.abs(range[1]! - range[0]!) / (font.lineHeight * 2.5)))
  const valueKind = log ? 'log' : 'linear'
  let windowY = FULL_WINDOW
  let valueExtent: [number, number] = value
  const valueScaleOf = (plot: Rect): ContinuousScale => {
    const range: [number, number] = [plot.y + plot.height, plot.y]
    const make = (d: readonly [number, number]): ContinuousScale => continuousScaleOf(base.valueScale, d, range, base.yAxis)
    const whole = make(value)
    const full = base.yAxis.nice === false ? whole : whole.nice(valueTickCount(range))
    valueExtent = full.domain as [number, number]
    windowY = zoomY && zoomWindow.y
      ? ratioOf(zoomWindow.y, valueExtent, valueKind)
      : FULL_WINDOW
    return isFullWindow(windowY) ? full : make(windowToDomain(windowY, valueExtent, valueKind) as [number, number])
  }
  const { intervals, timeZone } = intervalsOf(spec)
  const visibleCount = Math.max(1, to - from)
  const keyScaleOf = (plot: Rect): AxisScale => {
    const r0 = plot.x
    const r1 = plot.x + plot.width
    if (spec.ordinal)
      return scaleLinear({ domain, range: [r0, r1] })
    // K 线与柱两端让出半根，首尾那根整个落在绘图区里；只有散点时两端各收进一个点径
    const inset = bandMarks ? Math.min(metrics.barMax, ((r1 - r0) / visibleCount) * 0.7) / 2 + 1 : scatterOnly ? metrics.pointSize : 0
    const range = r1 - r0 > inset * 4 ? [r0 + inset, r1 - inset] : [r0, r1]
    if (spec.time) {
      const options = { domain: [new Date(domain[0]), new Date(domain[1])], range, intervals, ...(timeZone ? { timeZone } : {}) }
      return base.keyScale === 'utc' ? scaleUtc(options) : scaleTime(options)
    }
    const scale = scaleLinear({ domain, range })
    return (base.xAxis.nice ?? scatterOnly) ? scale.nice() : scale
  }

  // 等距轴的刻度：时间轴取跨过时间边界之后的第一根；数值的等距轴取整数下标
  const labelAt = (i: number): string => {
    const v = key?.[Math.round(i)]
    if (v == null || !Number.isFinite(v))
      return ''
    return spec.time ? formats.key(new Date(v)) : formats.key(v)
  }
  let ordinalTicks: number[] | undefined
  let ordinalLabel: ((i: number) => string) | undefined
  if (spec.ordinal && key && n > 0) {
    const sample = measurer.measure(labelAt(keyRange[0]), font).width
    const count = Math.max(2, Math.floor(size.width / (sample + metrics.labelGap * 4)))
    if (spec.time) {
      const ticks = ordinalTimeTicks(key, keyRange[0], keyRange[1] + 1, count, intervals)
      const format = createTimeFormat(locale, timeZone)
      ordinalTicks = [...ticks.positions]
      ordinalLabel = i => format.tick(new Date(key[Math.round(i)] as number), ticks.name)
    }
    else {
      ordinalTicks = scaleLinear({ domain: [keyRange[0], keyRange[1]], range: [0, 1] })
        .ticks(count)
        .map(Math.round)
        .filter((v, i, all) => i === 0 || v !== all[i - 1])
      ordinalLabel = labelAt
    }
  }
  const keyTickFormat = perScale((scale) => {
    const label = ordinalLabel
    if (label)
      return v => label(v as number)
    const own = base.xAxis.format
    if (typeof own === 'function')
      return v => own(v)
    if (scale.kind === 'time' || scale.kind === 'utc') {
      if (isDateFormat(own)) {
        const dates = cachedDateTimeFormat(locale, { ...own, timeZone: timeZone ?? own.timeZone })
        return v => dates.format(v as Date)
      }
      const format = (scale as TimeScale).tickFormat(locale)
      return v => format(v as Date)
    }
    const format = (scale as ContinuousScale).tickFormat(locale)
    return v => format(v as number)
  })
  const valueTickFormat = perScale((scale) => {
    const own = base.yAxis.format
    if (typeof own === 'function')
      return v => own(v)
    const continuous = scale as ContinuousScale
    const format = continuous.tickFormat(locale, valueTickCount(continuous.range), valueSpec)
    return v => format(v as number)
  })
  const common = { measure: measurer, font, minLabelGap: metrics.labelGap * 2, labelGap: metrics.labelGap }
  const maxLabel = Math.max(48, size.width * 0.3)
  const lastLabel = spec.ordinal ? labelAt(keyRange[1]) : spec.time ? formats.key(new Date(domain[1])) : formats.key(domain[1])
  const rightInset = Math.ceil(measurer.measure(lastLabel, font).width / 2)
  const outer: Rect = {
    x: 0,
    y: Math.ceil(font.lineHeight / 2),
    width: Math.max(0, size.width - rightInset),
    height: Math.max(0, size.height - Math.ceil(font.lineHeight / 2)),
  }
  let keyFormatScale: AxisScale | null = null
  let valueFormatScale: AxisScale | null = null
  const solved = solvePlotRect({
    outer,
    axes: {
      bottom: {
        ...common,
        format: (v: unknown) => keyTickFormat(keyFormatScale as AxisScale)(v),
        ticks: ordinalTicks ?? base.xAxis.ticks,
        labelOverflow: base.xAxis.labelOverflow ?? 'auto',
        maxLabelSize: maxLabel,
        tickLength: metrics.tickLength,
        title: base.xAxis.title,
        minThickness: base.xAxis.minSize,
      },
      left: {
        ...common,
        format: (v: unknown) => valueTickFormat(valueFormatScale as AxisScale)(v),
        ticks: base.yAxis.ticks,
        labelOverflow: base.yAxis.labelOverflow ?? 'auto',
        maxLabelSize: maxLabel,
        tickLength: 0,
        title: base.yAxis.title,
        minThickness: base.yAxis.minSize,
      },
    },
    scales: {
      bottom: (plot: Rect) => (keyFormatScale = keyScaleOf(plot)),
      left: (plot: Rect) => (valueFormatScale = valueScaleOf(plot)),
    },
  })
  const keyScale = solved.scales.bottom as AxisScale
  const valueScale = solved.scales.left as ContinuousScale
  const plot = solved.plot
  const d = keyScale.domain as readonly (number | Date)[]
  const r = keyScale.range as readonly number[]
  const mapping = affine(Number(d[0]!.valueOf()), Number(d[1]!.valueOf()), r[0]!, r[1]!)
  // 相邻两个键的间距：等距轴一格；连续轴取露出的一段里最近的两个键，K 线与柱按它定宽，不会叠在一起
  let step = spec.ordinal ? Math.abs(mapping.to(1) - mapping.to(0)) : Number.POSITIVE_INFINITY
  if (!spec.ordinal && key) {
    for (let i = Math.max(from, 1); i < to; i++) {
      const gap = (key[i] as number) - (key[i - 1] as number)
      if (gap > 0)
        step = Math.min(step, Math.abs(mapping.to(key[i] as number) - mapping.to(key[i - 1] as number)))
    }
  }
  if (!Number.isFinite(step))
    step = metrics.barMax
  return {
    size,
    plot,
    metrics,
    font,
    measurer,
    formats,
    keyScale,
    valueScale,
    keyAxis: solved.axes.bottom as AxisLayout,
    valueAxis: solved.axes.left as AxisLayout,
    keyToPixel: mapping.to,
    pixelToKey: mapping.from,
    from,
    to,
    step,
    window: { x: windowX, y: windowY },
    keyExtent,
    keyRange,
    valueExtent,
    clipped: !isFullWindow(windowX) || !isFullWindow(windowY),
    color,
    sizeMax,
  }
}
