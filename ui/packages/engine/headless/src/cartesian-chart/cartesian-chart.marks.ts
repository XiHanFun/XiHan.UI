/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图场景里的标记：坐标轴与网格、散点、箱线、K 线、瀑布的连接线与折线的降采样；列式数据的 SVG 层同样用这里的坐标轴与网格。

import type { AxisLayout, KeyedPoint, LineMark, Mark, MarkPaint, PathMark, PathSegment, Rect, SymbolMark } from '@xihan-ui/viz'
import type { ChartKey, ChartMetrics, ChartRow } from '../shared/chart'
import type { CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianLayout } from './cartesian-chart.layout'
import type { BarBox, CartesianMarkInfo } from './cartesian-chart.scene-types'
import { jitter, lttb, needsSampling, segmentsPath } from '@xihan-ui/viz'
import { isCategoryScale } from './cartesian-chart.layout'
import { cartesianKeyId, numberOf } from './cartesian-chart.normalize'

/** 柱按两个字段的涨跌取色：两个都是数时 to ≥ from 为涨、否则为跌；缺一个保持原样。 */
export function withTrend(paint: MarkPaint, trend: readonly [string, string] | null, row: ChartRow | undefined): MarkPaint {
  // 没有涨跌字段或没有这一行：保持原样
  if (!trend || !row)
    return paint
  const from = numberOf(row[trend[0]])
  const to = numberOf(row[trend[1]])
  return from == null || to == null ? paint : { ...paint, trend: to >= from ? 'rise' : 'fall' }
}

/** 1px 线对齐到像素中心，避免被抗锯齿拉成两像素的灰线。 */
export function crisp(value: number): number {
  return Math.round(value) + 0.5
}

/**
 * 由折线段拼成的路径标记：几何参数随标记一起给出，过渡按点插值、重新生成路径，
 * 杆、须、影线、连接线与刻度才能和同一数据的点、实体、刻度字一起移动。
 */
export function segmentsMark(base: Omit<PathMark, 'kind' | 'd' | 'segments'>, segments: PathSegment[]): PathMark {
  return { ...base, kind: 'path', d: segmentsPath(segments), segments }
}

/** 两点连成的一条线段标记。 */
function line(key: string, part: string, x1: number, y1: number, x2: number, y2: number): PathMark {
  return segmentsMark({ key, part }, [{ points: [{ x: x1, y: y1 }, { x: x2, y: y2 }] }])
}

/**
 * 数据标记的身份：取自变量的值而不是它在键序里的位置。类目换了次序、时间序列往后推了一格，
 * 同一个数据仍是同一个标记，过渡里从旧位置滑到新位置，而不是按位置错配成别的数据的高度。
 * 键序里的键都是合法的，身份串一定存在。
 */
export function cartesianDatumId(key: ChartKey): string {
  return cartesianKeyId(key)!
}

/** 网格线画成两点的折线：过渡里按端点插值，刻度换位时跟着滑过去。 */
export function gridLine(key: string, x1: number, y1: number, x2: number, y2: number): LineMark {
  return { kind: 'line', key, part: 'grid-line', curve: 'linear', points: [{ key: 'a', x: x1, y: y1 }, { key: 'b', x: x2, y: y2 }] }
}

/** 刻度的身份：按刻度值而不是下标，定义域变了之后同一个值的刻度滑到新位置，新值淡入、旧值淡出。 */
export function tickId(tick: AxisLayout['ticks'][number]): string {
  return tick.value instanceof Date ? String(tick.value.valueOf()) : String(tick.value)
}

/** 坐标轴的标记：轴线、刻度线、刻度字与标题；轴在底边或左边，数值轴只有字没有线。 */
export function axisMarks(
  prefix: string,
  axis: AxisLayout,
  position: 'bottom' | 'left',
  plot: Rect,
  metrics: ChartMetrics,
  options: { line: boolean, ticks: boolean, title?: string },
): Mark[] {
  const marks: Mark[] = []
  const { tickLength, labelGap } = metrics
  const lineHeight = metrics.font.lineHeight
  const bottom = plot.y + plot.height
  // 画轴线
  if (options.line) {
    marks.push(position === 'bottom'
      ? line(`${prefix}:line`, 'axis-line', plot.x, crisp(bottom), plot.x + plot.width, crisp(bottom))
      : line(`${prefix}:line`, 'axis-line', crisp(plot.x), plot.y, crisp(plot.x), bottom))
  }
  // 每个刻度一条独立的线，键随刻度值：值域变化时与同一刻度的刻度字一起滑到新位置
  if (options.ticks && tickLength > 0) {
    // 逐个刻度画刻度线
    for (const t of axis.ticks) {
      // 位置算不出来的跳过
      if (!Number.isFinite(t.offset))
        continue
      const at = crisp(t.offset)
      marks.push(position === 'bottom'
        ? line(`${prefix}:tick:${tickId(t)}`, 'tick', at, bottom, at, bottom + tickLength)
        : line(`${prefix}:tick:${tickId(t)}`, 'tick', plot.x, at, plot.x - tickLength, at))
    }
  }
  const shift = (options.ticks ? tickLength : 0) + labelGap
  // 逐个刻度画刻度字
  for (const tick of axis.ticks) {
    // 位置算不出来、或被避让掉的刻度跳过
    if (!tick.visible || !Number.isFinite(tick.offset))
      continue
    tick.lines.forEach((text, n) => {
      const key = `${prefix}:label:${tickId(tick)}:${n}`
      // 底边的轴：字写在轴线下方，旋转了就以字的末端对齐
      if (position === 'bottom') {
        const y = bottom + shift + n * lineHeight
        marks.push(tick.rotate === 0
          ? { kind: 'text', key, part: 'tick-label', x: tick.offset, y, text, anchor: 'middle', baseline: 'top' }
          : { kind: 'text', key, part: 'tick-label', x: tick.offset, y, text, anchor: 'end', baseline: 'middle', rotate: tick.rotate })
      }
      else {
        const y = tick.offset + (n - (tick.lines.length - 1) / 2) * lineHeight
        marks.push({ kind: 'text', key, part: 'tick-label', x: plot.x - shift, y, text, anchor: 'end', baseline: 'middle' })
      }
    })
  }
  // 轴标题：底边的居中写在下方，左边的竖排写在左侧
  if (options.title) {
    marks.push(position === 'bottom'
      ? { kind: 'text', key: `${prefix}:title`, part: 'axis-title', x: plot.x + plot.width / 2, y: bottom + axis.thickness, text: options.title, anchor: 'middle', baseline: 'bottom' }
      : { kind: 'text', key: `${prefix}:title`, part: 'axis-title', x: plot.x - axis.thickness, y: plot.y + plot.height / 2, text: options.title, anchor: 'middle', baseline: 'top', rotate: -90 })
  }
  return marks
}

/**
 * 散点的标记：每个点一个形状，本身就是可聚焦的数据标记。气泡按面积映射大小，半径取平方根，
 * 大的先画、小的压在上面，免得小气泡被整个盖住。类目轴上的抖动以点的身份为种子。
 */
export function scatterMarks(
  layout: CartesianLayout,
  s: CartesianSeriesValues,
  paint: MarkPaint,
  anchors: ({ x: number, y: number } | null)[],
  info: Map<string, CartesianMarkInfo>,
): SymbolMark[] {
  const { metrics, domains } = layout
  const vertical = domains.derived.spec.orientation === 'vertical'
  const id = s.spec.id
  const category = isCategoryScale(layout.keyScale)
  const step = category ? ((layout.keyScale as { step?: number }).step ?? layout.bandwidth) : 0
  const marks: { mark: SymbolMark, radius: number }[] = []
  s.values.forEach((v, p) => {
    const center = layout.keyCenters[s.keyAt![p]!]!
    const across = v == null ? Number.NaN : layout.valueScale.map(v) ?? Number.NaN
    // 中心或数值算不出来的点不画
    if (!Number.isFinite(center) || !Number.isFinite(across))
      return
    const pointId = s.pointIds![p]!
    const along = center + (s.spec.jitter > 0 && step > 0 ? jitter(`${id}:${pointId}`, s.spec.jitter * step) : 0)
    const size = s.sizes?.[p]
    const radius = size != null && domains.size
      ? Math.max(metrics.lineWidth, metrics.barMax * Math.sqrt(size / domains.size))
      : metrics.pointSize / 2
    const at = vertical ? { x: along, y: across } : { x: across, y: along }
    const key = `${id}:${pointId}`
    const t = colorPosition(domains.color, s.colors?.[p])
    anchors[p] = at
    info.set(key, { seriesId: id, position: p })
    marks.push({
      radius,
      mark: {
        kind: 'symbol',
        key,
        part: 'point',
        x: at.x,
        y: at.y,
        size: Math.PI * radius * radius,
        symbol: s.spec.symbol ?? 'circle',
        datum: { seriesId: id, index: s.rows[p]! },
        paint: t == null ? paint : { ...paint, t },
        a11y: { label: '', focusable: true },
      },
    })
  })
  // 有气泡大小：大的先画，小的压在上面
  if (s.sizes)
    marks.sort((a, b) => b.radius - a.radius)
  return marks.map(m => m.mark)
}

/**
 * 点在色阶上的起点：点小，色阶最浅的那一段压在承载面上几乎看不见，点只用色阶上从这里到终点的一段。
 * 色阶图例的渐变按同一段画（皮肤里的渐变起点与它对应），图例读到的颜色就是点上的颜色。
 */
export const POINT_COLOR_FLOOR = 0.3

/** 按值着色的值在点的色阶上的位置 POINT_COLOR_FLOOR–1；值域只有一个值时取这一段的中点，值缺失时为 null。 */
export function colorPosition(domain: readonly [number, number] | null, value: number | null | undefined): number | null {
  // 没有值域或值缺失
  if (!domain || value == null)
    return null
  const [lo, hi] = domain
  const t = hi === lo ? 0.5 : Math.min(1, Math.max(0, (value - lo) / (hi - lo)))
  return POINT_COLOR_FLOOR + (1 - POINT_COLOR_FLOOR) * t
}

/**
 * 折线降采样：先只留露在绘图区里的一段（两头各带一个窗外的点，线从边上连进来），再按绘图区的像素数用 LTTB 取点。
 * 缺失值把线分成几段，LTTB 按段分配名额，断开的地方仍然断开。
 */
export function sampleLine(points: readonly KeyedPoint[], vertical: boolean, plot: Rect): KeyedPoint[] {
  const along = (p: KeyedPoint): number => (vertical ? p.x : p.y)
  const [lo, hi] = vertical ? [plot.x, plot.x + plot.width] : [plot.y, plot.y + plot.height]
  let first = points.findIndex(p => along(p) >= lo)
  let last = points.length - 1
  // 从尾往头跳过落在绘图区之后的点
  while (last >= 0 && !(along(points[last]!) <= hi))
    last -= 1
  // 整条线都在绘图区之外：没有可画的点
  if (first < 0 || last < first)
    return []
  first = Math.max(0, first - 1)
  last = Math.min(points.length - 1, last + 1)
  const shown = points.slice(first, last + 1)
  const extent = hi - lo
  // 点数不多：不用降采样
  if (!needsSampling(shown.length, extent))
    return shown
  return lttb(shown, Math.max(2, Math.round(extent)), p => along(p), p => (p.defined === false ? Number.NaN : vertical ? p.y : p.x))
}

/** 键间距：类目轴取步长，连续轴取相邻两个键中心的最小间距；只有一个键时退回柱厚上限。 */
export function keyStep(layout: CartesianLayout): number {
  // 类目轴取步长；连续轴取相邻键中心的最小间距
  if (isCategoryScale(layout.keyScale))
    return (layout.keyScale as { step?: number }).step ?? layout.bandwidth
  const centers = layout.keyCenters.filter(Number.isFinite).sort((a, b) => a - b)
  let step = Number.POSITIVE_INFINITY
  // 相邻的键中心逐对取最小间距
  for (let i = 1; i < centers.length; i++)
    step = Math.min(step, centers[i]! - centers[i - 1]!)
  return Number.isFinite(step) ? step : layout.metrics.barMax
}

/**
 * 箱线：须线（中线加两端短横）、箱（下四分位到上四分位）、中位线与离群点；小提琴画核密度的对称轮廓与中位线。
 * 箱宽取键间距的六成，不超过两倍柱厚上限；小提琴的宽度按整个系列里最大的密度归一，各组之间可以比较。
 * 箱与小提琴轮廓是可聚焦的数据标记，锚点是中位数。
 */
export function boxMarks(
  layout: CartesianLayout,
  s: CartesianSeriesValues,
  paint: MarkPaint,
  anchors: ({ x: number, y: number } | null)[],
  info: Map<string, CartesianMarkInfo>,
): Mark[] {
  const { domains, metrics, keyCenters } = layout
  const { spec } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const id = s.spec.id
  const width = Math.max(1, Math.min(metrics.barMax * 2, keyStep(layout) * 0.6))
  const toValue = (v: number): number => layout.valueScale.map(v) ?? Number.NaN
  const at = (along: number, across: number): { x: number, y: number } => (vertical ? { x: along, y: across } : { x: across, y: along })
  const maxDensity = Math.max(0, ...s.boxes!.flatMap(b => b?.density?.map(p => p.density) ?? []))
  const outlierSize = Math.PI * (metrics.pointSize / 3) ** 2
  const marks: Mark[] = []
  s.boxes!.forEach((b, j) => {
    const center = keyCenters[j]!
    // 这一组没有箱或位置算不出来：跳过
    if (!b || !Number.isFinite(center))
      return
    const datum = cartesianDatumId(spec.keys[j]!)
    const key = `${id}:${datum}`
    const ref = { seriesId: id, index: s.rows[j]! }
    const c = crisp(center)
    const median = toValue(b.median)
    info.set(key, { seriesId: id, position: j })
    anchors[j] = vertical ? { x: center, y: median } : { x: median, y: center }
    const mid = crisp(median)
    // 小提琴：画核密度的左右对称轮廓加中位线；其余画须线、箱、中位线与离群点
    if (b.density && maxDensity > 0) {
      const left = b.density.map(p => at(c - (p.density / maxDensity) * (width / 2), toValue(p.value)))
      const right = [...b.density].reverse().map(p => at(c + (p.density / maxDensity) * (width / 2), toValue(p.value)))
      marks.push(segmentsMark({ key, part: 'box', datum: ref, paint, a11y: { label: '', focusable: true } }, [{ points: [...left, ...right], closed: true }]))
      marks.push(segmentsMark({ key: `${id}:median:${datum}`, part: 'median', paint }, [{ points: [at(c - width / 4, mid), at(c + width / 4, mid)] }]))
      return
    }
    const [lo, q1, q3, hi] = [toValue(b.min), toValue(b.q1), toValue(b.q3), toValue(b.max)]
    const cap = width / 4
    marks.push(segmentsMark({ key: `${id}:whisker:${datum}`, part: 'whisker', paint }, [
      { points: [at(c, hi), at(c, q3)] },
      { points: [at(c, q1), at(c, lo)] },
      { points: [at(c - cap, crisp(hi)), at(c + cap, crisp(hi))] },
      { points: [at(c - cap, crisp(lo)), at(c + cap, crisp(lo))] },
    ]))
    const [top, bottom] = [Math.min(q1, q3), Math.max(q1, q3)]
    const span = Math.max(1, bottom - top)
    marks.push({
      kind: 'rect',
      key,
      part: 'box',
      ...(vertical ? { x: c - width / 2, y: top, width, height: span } : { x: top, y: c - width / 2, width: span, height: width }),
      cornerRadius: Math.min(metrics.radius, width / 2, span / 2),
      orientation: vertical ? 'vertical' : 'horizontal',
      // 箱体悬在上下四分位之间，不贴基线：四角都圆
      baseline: 'none',
      datum: ref,
      paint,
      a11y: { label: '', focusable: true },
    })
    marks.push(segmentsMark({ key: `${id}:median:${datum}`, part: 'median', paint }, [{ points: [at(c - width / 2, mid), at(c + width / 2, mid)] }]))
    b.outliers.forEach((v, i) => {
      const across = toValue(v)
      marks.push({ kind: 'symbol', key: `${id}:outlier:${datum}:${i}`, part: 'outlier', ...(vertical ? { x: center, y: across } : { x: across, y: center }), size: outlierSize, symbol: 'circle', paint })
    })
  })
  return marks
}

/**
 * K 线：每个键一根。蜡烛是影线（最低到最高）加实体（开盘到收盘，至少一像素高，十字星也看得见）；
 * 美国线是一条竖线加左开右收两道短横。收盘不低于开盘为涨、低于开盘为跌，写在 paint.trend 上。
 * 实体的宽度取键间距的七成，不超过柱厚上限；焦点与命中落在实体（美国线落在整根线）上，锚点是收盘价。
 */
export function candleMarks(
  layout: CartesianLayout,
  s: CartesianSeriesValues,
  paint: MarkPaint,
  anchors: ({ x: number, y: number } | null)[],
  info: Map<string, CartesianMarkInfo>,
): Mark[] {
  const { domains, metrics, keyCenters } = layout
  const { spec } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const id = s.spec.id
  const ohlc = s.spec.ohlc!
  const width = Math.max(1, Math.min(metrics.barMax, keyStep(layout) * 0.7))
  const toValue = (v: number): number => layout.valueScale.map(v) ?? Number.NaN
  const at = (along: number, across: number): { x: number, y: number } => (vertical ? { x: along, y: across } : { x: across, y: along })
  const marks: Mark[] = []
  s.ohlc!.forEach((o, j) => {
    const center = keyCenters[j]!
    // 这个键没有 K 线或位置算不出来：跳过
    if (!o || !Number.isFinite(center))
      return
    const [open, high, low, close] = [toValue(o.open), toValue(o.high), toValue(o.low), toValue(o.close)]
    // 四个价有一个算不出像素：不画
    if (![open, high, low, close].every(Number.isFinite))
      return
    const datum = cartesianDatumId(spec.keys[j]!)
    const key = `${id}:${datum}`
    const trend: 'rise' | 'fall' = o.close >= o.open ? 'rise' : 'fall'
    const own = { ...paint, trend }
    const ref = { seriesId: id, index: s.rows[j]! }
    info.set(key, { seriesId: id, position: j })
    anchors[j] = vertical ? { x: center, y: close } : { x: close, y: center }
    // 影线对齐到像素中心，实体与短横以同一个中心摆放：两者严格对中
    const c = crisp(center)
    // 美国线：竖线连高低价，左短横是开盘、右短横是收盘；蜡烛：影线加实体
    if (ohlc.style === 'ohlc') {
      marks.push(segmentsMark({ key, part: 'candle', datum: ref, paint: own, a11y: { label: '', focusable: true } }, [
        { points: [at(c, high), at(c, low)] },
        { points: [at(c - width / 2, open), at(c, open)] },
        { points: [at(c, close), at(c + width / 2, close)] },
      ]))
      return
    }
    marks.push(segmentsMark({ key: `${id}:wick:${datum}`, part: 'wick', paint: own }, [{ points: [at(c, high), at(c, low)] }]))
    const [lo, hi] = [Math.min(open, close), Math.max(open, close)]
    const span = Math.max(1, hi - lo)
    const start = c - width / 2
    marks.push({
      kind: 'rect',
      key,
      part: 'candle',
      ...(vertical ? { x: start, y: lo, width, height: span } : { x: lo, y: start, width: span, height: width }),
      orientation: vertical ? 'vertical' : 'horizontal',
      datum: ref,
      paint: own,
      a11y: { label: '', focusable: true },
    })
  })
  return marks
}

/**
 * 瀑布的连接线：上一步的终点与下一步的起点同高，一道细线把两根柱连起来，读者顺着它看出累计是怎么走的。
 * 缺失的一步跳过，连到下一根画出来的柱。
 */
export function waterfallConnectors(
  s: CartesianSeriesValues,
  keys: readonly ChartKey[],
  bars: ReadonlyMap<string, BarBox>,
  toValue: (v: number) => number,
  vertical: boolean,
): PathMark[] {
  const id = s.spec.id
  const marks: PathMark[] = []
  let previous: { box: BarBox, level: number, datum: string } | null = null
  s.steps!.forEach((step, j) => {
    const datum = cartesianDatumId(keys[j]!)
    const box = step ? bars.get(`${id}:${datum}`) : undefined
    // 缺失的一步，或这一步的柱没画出来：跳过
    if (!step || !box)
      return
    // 有上一根柱：画一条水平的连接线，从上一根的边连到这一根
    if (previous) {
      const at = crisp(previous.level)
      const from = previous.box
      marks.push(segmentsMark({ key: `${id}:link:${previous.datum}`, part: 'connector' }, [{
        points: vertical
          ? [{ x: from.x + from.width, y: at }, { x: box.x, y: at }]
          : [{ x: at, y: from.y + from.height }, { x: at, y: box.y }],
      }]))
    }
    previous = { box, level: toValue(step.end), datum }
  })
  return marks
}
