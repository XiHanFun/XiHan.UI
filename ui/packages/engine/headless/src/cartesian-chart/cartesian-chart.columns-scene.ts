/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的 SVG 两层：网格、坐标轴、注释与系列分组（样式探针），以及数据引用、位置、锚点与键之间的换算。

import type { Mark, MarkPaint, Rect, Scene } from '@xihan-ui/viz'
import type { ChartDatumRef, ChartKey } from '../shared/chart'
import type { CartesianColumnsLayout } from './cartesian-chart.columns-layout'
import type { CartesianColumns, CartesianColumnSeries } from './cartesian-chart.columns-view'
import type { CartesianSeriesSpec } from './cartesian-chart.normalize'
import type { CartesianAnnotationInfo } from './cartesian-chart.scene-types'
import type { CartesianAnnotation } from './cartesian-chart.types'
import { createScene } from '@xihan-ui/viz'
import { nearestIndex } from '@xihan-ui/viz/columns'
import { columnsKeyNumber } from './cartesian-chart.columns-layout'
import { axisMarks, crisp, gridLine } from './cartesian-chart.marks'
import { cartesianProbesOf } from './cartesian-chart.probe'

export interface CartesianColumnsScene {
  readonly layout: CartesianColumnsLayout
  /** back：网格、坐标轴、参考带；data：系列分组与样式探针；front：参考线、标出的点与注释的标签。 */
  readonly scene: Scene
  /** 注释的标记与标签键 → 它是哪种注释、跟着哪个系列。 */
  readonly annotations: ReadonlyMap<string, CartesianAnnotationInfo>
  /** 缩放后画布与注释裁到的矩形（绘图区）：折线两头多带的点、窗外的注释不露出来；没缩放时为 null。 */
  readonly clip: Rect | null
}

/** 系列的着色引用：色槽、语气与纹理序号。 */
export function paintOf(s: CartesianSeriesSpec): MarkPaint {
  return {
    ...(s.slot != null ? { slot: s.slot } : {}),
    ...(s.tone != null ? { tone: s.tone } : {}),
    ...(s.pattern != null ? { pattern: s.pattern } : {}),
  }
}

/** 一个系列在画布上会画的标记种类：探针按它们生成。 */
function templatesOf(s: CartesianSeriesSpec): Mark[] {
  const paint = paintOf(s)
  const rect = (part: string, trend?: 'rise' | 'fall'): Mark => ({ kind: 'rect', key: part, part, x: 0, y: 0, width: 0, height: 0, paint: trend ? { ...paint, trend } : paint })
  const path = (part: string, trend?: 'rise' | 'fall'): Mark => ({ kind: 'path', key: part, part, d: '', paint: trend ? { ...paint, trend } : paint })
  // 按标记种类生成样式探针：折线（区间带只有面）、散点、K 线（蜡烛或美国线）、柱
  switch (s.mark) {
    case 'line': {
      // 区间带：只要填充面
      if (s.yLow)
        return [{ kind: 'area', key: 'area', part: 'area-fill', points: [], curve: 'linear', paint }]
      const out: Mark[] = [{ kind: 'line', key: 'line', part: 'line', points: [], curve: 'linear', paint }]
      // 带面积的折线再加一块面
      if (s.area)
        out.push({ kind: 'area', key: 'area', part: 'area-fill', points: [], curve: 'linear', paint })
      // 自动圆点的折线再加一个点
      if (s.symbols === 'auto')
        out.push({ kind: 'symbol', key: 'dot', part: 'dot', x: 0, y: 0, size: 0, symbol: 'circle', paint })
      return out
    }
    case 'scatter': {
      const point: Mark = { kind: 'symbol', key: 'point', part: 'point', x: 0, y: 0, size: 0, symbol: s.symbol ?? 'circle', paint }
      return s.color ? [point, { ...point, paint: { ...paint, t: 0.5 } }] : [point]
    }
    case 'candlestick':
      return s.ohlc?.style === 'ohlc'
        ? [path('candle', 'rise'), path('candle', 'fall')]
        : [rect('candle', 'rise'), rect('candle', 'fall'), path('wick', 'rise'), path('wick', 'fall')]
    default:
      return s.trend ? [rect('bar'), rect('bar', 'rise'), rect('bar', 'fall')] : [rect('bar')]
  }
}

/** 数据引用对应的位置：引用的 index 是行的序号。滑出窗口、这一行没有值时为 −1。 */
export function columnsPositionOf(columns: CartesianColumns, s: CartesianColumnSeries | undefined, ref: ChartDatumRef | null): number {
  // 没有引用或系列：没有位置
  if (!ref || !s)
    return -1
  const p = ref.index - columns.start
  return p >= 0 && p < columns.length && Number.isFinite(s.y[p] as number) ? p : -1
}

/** 某个位置在绘图区里的锚点：柱顶、点、线上的点、K 线的收盘、区间带的正中；没有值为 null。 */
export function columnsAnchorAt(columns: CartesianColumns, layout: CartesianColumnsLayout, s: CartesianColumnSeries, p: number): { x: number, y: number } | null {
  const v = s.y[p] as number
  // 这一行没有值：没有锚点
  if (!Number.isFinite(v))
    return null
  const along = columns.spec.ordinal && s.x === columns.key ? p : s.x[p] as number
  const x = layout.keyToPixel(along)
  const map = (value: number): number => layout.valueScale.map(value) ?? Number.NaN
  const lo = s.low ? s.low[p] as number : Number.NaN
  const y = Number.isFinite(lo) ? (map(v) + map(lo)) / 2 : map(v)
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}

/** 自变量在某个位置上的键：时间轴写 Date。 */
export function columnsKeyAt(columns: CartesianColumns, s: CartesianColumnSeries | null, p: number): ChartKey {
  const v = (s ? s.x : columns.key ?? new Float64Array(0))[p] as number
  return columns.spec.time ? new Date(v) : v
}

/** 列式数据的场景：只造网格、坐标轴、注释与系列分组（子标记只是样式探针）；系列的真实图形由画布栅格化另画。 */
export function columnsScene(columns: CartesianColumns, layout: CartesianColumnsLayout, annotations: readonly CartesianAnnotation[], version: number): CartesianColumnsScene {
  const { plot, metrics, formats, font, measurer } = layout
  const { base } = columns.spec
  const info = new Map<string, CartesianAnnotationInfo>()
  const back: Mark[] = []
  const front: Mark[] = []

  // —— 网格与坐标轴 ——
  const gridLines: Mark[] = []
  // —— 网格与坐标轴 ——  数值轴的网格线缺省画，自变量轴的网格线要作者打开
  if (base.yAxis.grid !== false) {
    // 逐个刻度画一条横线
    for (const tick of layout.valueAxis.ticks) {
      // 刻度位置算不出来的跳过
      if (Number.isFinite(tick.offset))
        gridLines.push(gridLine(`grid:v:${String(tick.value)}`, plot.x, crisp(tick.offset), plot.x + plot.width, crisp(tick.offset)))
    }
  }
  // 自变量轴的网格线要作者打开才画
  if (base.xAxis.grid) {
    // 逐个刻度画一条竖线
    for (const tick of layout.keyAxis.ticks) {
      // 刻度位置算不出来的跳过
      if (Number.isFinite(tick.offset))
        gridLines.push(gridLine(`grid:k:${String(tick.value instanceof Date ? tick.value.valueOf() : tick.value)}`, crisp(tick.offset), plot.y, crisp(tick.offset), plot.y + plot.height))
    }
  }
  back.push({ kind: 'group', key: 'grid', part: 'grid', children: gridLines })
  back.push({ kind: 'group', key: 'axis:x', part: 'axis', children: axisMarks('axis:x', layout.keyAxis, 'bottom', plot, metrics, { line: true, ticks: true, title: base.xAxis.title }) })
  back.push({ kind: 'group', key: 'axis:y', part: 'axis', children: axisMarks('axis:y', layout.valueAxis, 'left', plot, metrics, { line: false, ticks: false, title: base.yAxis.title }) })

  // —— 注释：参考线、参考带与标出的点 ——
  const gap = metrics.labelGap
  const valueAt = (v: unknown): number => {
    const n = v instanceof Date ? v.valueOf() : v
    return typeof n === 'number' && Number.isFinite(n) ? layout.valueScale.map(n) ?? Number.NaN : Number.NaN
  }
  // 自变量轴上的一个键（或数值）→ 像素；不在轴上返回 NaN
  const keyAt = (k: unknown): number => {
    const n = k instanceof Date ? k.valueOf() : k
    // 不是有限数：不在轴上
    if (typeof n !== 'number' || !Number.isFinite(n))
      return Number.NaN
    // 等距轴：先按键二分找到最近的行再取它的位置
    if (columns.spec.ordinal) {
      const key = columns.key
      return key && columns.length > 0 ? layout.keyToPixel(nearestIndex(key, n)) : Number.NaN
    }
    return layout.keyToPixel(n)
  }
  const text = (key: string, x: number, y: number, value: string, anchor: 'start' | 'middle' | 'end', baseline: 'top' | 'middle' | 'bottom'): Mark =>
    ({ kind: 'text', key, part: 'annotation-label', x, y, text: value, anchor, baseline })
  annotations.forEach((a, index) => {
    const key = `annotation:${index}`
    const labelKey = `annotation-label:${index}`
    // 参考线：横跨（纵贯）绘图区的一条线，标签写在线端
    if (a.kind === 'line') {
      const onValueAxis = a.axis === 'y'
      const at = onValueAxis ? valueAt(a.value) : keyAt(a.value)
      // 值落在轴外：不画
      if (!Number.isFinite(at))
        return
      const c = crisp(at)
      const points = onValueAxis ? [{ x: plot.x, y: c }, { x: plot.x + plot.width, y: c }] : [{ x: c, y: plot.y }, { x: c, y: plot.y + plot.height }]
      front.push({ kind: 'path', key, part: 'annotation', d: `M${points[0]!.x},${points[0]!.y}L${points[1]!.x},${points[1]!.y}`, segments: [{ points }] })
      info.set(key, { kind: 'line', seriesId: null })
      const n = a.value instanceof Date ? a.value.valueOf() : a.value
      const label = a.label ?? (onValueAxis && typeof n === 'number' ? formats.value(n) : formats.key(a.value instanceof Date || typeof a.value !== 'number' ? a.value : columns.spec.time ? new Date(a.value) : a.value))
      front.push(onValueAxis ? text(labelKey, plot.x + plot.width - gap, at - gap, label, 'end', 'bottom') : text(labelKey, at + gap, plot.y + gap, label, 'start', 'top'))
      info.set(labelKey, { kind: 'line', seriesId: null })
      return
    }
    // 参考带：盖住 from 到 to 之间的整条带，超出绘图区的部分裁掉
    if (a.kind === 'band') {
      const onValueAxis = a.axis === 'y'
      const ends = onValueAxis ? [valueAt(a.from), valueAt(a.to)] : [keyAt(a.from), keyAt(a.to)]
      // 任一端落在轴外：不画
      if (!ends.every(Number.isFinite))
        return
      const lo = Math.min(...ends)
      const hi = Math.max(...ends)
      const rect = onValueAxis
        ? { x: plot.x, y: Math.max(plot.y, lo), width: plot.width, height: Math.max(0, Math.min(plot.y + plot.height, hi) - Math.max(plot.y, lo)) }
        : { x: Math.max(plot.x, lo), y: plot.y, width: Math.max(0, Math.min(plot.x + plot.width, hi) - Math.max(plot.x, lo)), height: plot.height }
      back.push({ kind: 'rect', key, part: 'annotation', ...rect })
      info.set(key, { kind: 'band', seriesId: null })
      // 带只有作者写了标签才标
      if (a.label != null) {
        front.push(text(labelKey, rect.x + gap, rect.y + gap, a.label, 'start', 'top'))
        info.set(labelKey, { kind: 'band', seriesId: null })
      }
      return
    }
    // 剩下只处理标出的点
    if (a.kind !== 'point')
      return
    const s = columns.visible.find(v => v.spec.id === a.series)
    // 系列不存在（已隐藏）或没有数据：不画
    if (!s || columns.length === 0)
      return
    let p = -1
    // 按 at 选中一行：last 取最后一个有值的行，max / min 取极值所在行，{ x } 取离该键最近的行
    if (a.at === 'last') {
      for (let i = columns.length - 1; i >= 0 && p < 0; i--) {
        if (Number.isFinite(s.y[i] as number))
          p = i
      }
    }
    else if (a.at === 'max' || a.at === 'min') {
      const e = s.extent.extent(0, columns.length)
      p = e ? (a.at === 'max' ? e.maxAt : e.minAt) : -1
    }
    else if (typeof a.at === 'object' && columns.key) {
      p = nearestIndex(columns.key, columnsKeyNumber(a.at.x))
    }
    // 选不到位置（该行没有值）：不画
    const anchor = p < 0 ? null : columnsAnchorAt(columns, layout, s, p)
    if (!anchor)
      return
    const r = metrics.pointSize / 2 + metrics.gap * 2
    front.push({ kind: 'symbol', key, part: 'annotation', x: anchor.x, y: anchor.y, size: Math.PI * r * r, symbol: 'circle' })
    info.set(key, { kind: 'point', seriesId: s.spec.id })
    const value = a.at === 'max' && s.ohlc ? s.ohlc.high[p] as number : a.at === 'min' && s.ohlc ? s.ohlc.low[p] as number : s.y[p] as number
    const label = a.label ?? formats.value(value)
    const width = measurer.measure(label, font).width
    // 贴着上沿写不下时翻到点的下方
    const above = anchor.y - r - gap - font.lineHeight >= 0
    front.push(text(labelKey, Math.min(layout.size.width - width / 2, Math.max(width / 2, anchor.x)), above ? anchor.y - r - gap : anchor.y + r + gap, label, 'middle', above ? 'bottom' : 'top'))
    info.set(labelKey, { kind: 'point', seriesId: s.spec.id })
  })

  // —— 系列分组：可及名、色槽与淡出都在它上面；子标记只有样式探针 ——
  const data: Mark[] = columns.spec.base.series
    .filter(s => columns.visible.some(v => v.spec.id === s.id))
    .map(s => ({ kind: 'group', key: `series:${s.id}`, part: 'series', children: cartesianProbesOf(templatesOf(s), `series:${s.id}`) }))
  const scene = createScene({ version, layers: { back, data, front }, bounds: { x: 0, y: 0, width: layout.size.width, height: layout.size.height } })
  return { layout, scene, annotations: info, clip: layout.clipped ? plot : null }
}
