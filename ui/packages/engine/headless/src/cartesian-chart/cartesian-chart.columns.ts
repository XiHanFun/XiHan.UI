/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据的交互：拾取、导航、详情、前景与缩略线，都在原始列上按需算，悬停与聚焦不让管线的任何一段重算。
// 管线各段（规格校验 → 列视图与极值索引 → 定义域 → 布局 → SVG 两层 → 画布图层 → 摘要与数据表）在同目录的 columns-* 模块里，
// 全程在类型化数组上做，不为每个点建对象、不拼身份串。

import type { Mark } from '@xihan-ui/viz'
import type { ChartDatumDetails, ChartDatumRef, ChartKey } from '../shared/chart'
import type { CartesianColumnsLayout } from './cartesian-chart.columns-layout'
import type { CartesianRaster } from './cartesian-chart.columns-raster'
import type { CartesianColumns, CartesianColumnSeries } from './cartesian-chart.columns-view'
import type { CartesianFormats } from './cartesian-chart.format'
import type { CartesianChartTranslations } from './cartesian-chart.types'
import { bisectLeft, bisectRight, createPointIndex, nearestIndex } from '@xihan-ui/viz/columns'
import { chartHitSize, chartPageSize } from '../shared/chart'
import { createYExtent } from './cartesian-chart.columns-a11y'
import { columnsKeyNumber } from './cartesian-chart.columns-layout'
import { columnsAnchorAt, columnsKeyAt, columnsPositionOf, paintOf } from './cartesian-chart.columns-scene'
import { colorPosition, crisp } from './cartesian-chart.marks'
import { cartesianKeyId } from './cartesian-chart.normalize'

/** 散点的像素网格：跟着画布图层的那一份几何建，几何换了自然作废。 */
const pointIndexes = new WeakMap<object, ReturnType<typeof createPointIndex>>()

/** 拾取：指针在绘图区里的坐标换成数据引用。axis 模式取最近的键再取最近的系列；item 模式散点取像素网格里最近的点。 */
export function columnsHitTest(
  columns: CartesianColumns,
  layout: CartesianColumnsLayout,
  raster: CartesianRaster,
  x: number,
  y: number,
  trigger: 'axis' | 'item',
  pointerType: string,
): { ref: ChartDatumRef, key: ChartKey } | null {
  const { plot, metrics } = layout
  // 指针在绘图区外、或没有数据：没有命中
  if (x < plot.x || x > plot.x + plot.width || y < plot.y || y > plot.y + plot.height || columns.length === 0)
    return null
  const radius = chartHitSize(metrics, pointerType) / 2
  // 散点：像素网格里最近的点（画面上最上面的那个）
  if (trigger === 'item') {
    let best: { ref: ChartDatumRef, key: ChartKey, d: number } | null = null
    // 散点（item 模式）：逐个散点系列在像素网格里找离指针最近的点
    for (const r of raster.series) {
      // 不是散点或没有点的系列跳过
      if (r.kind !== 'scatter' || r.count === 0)
        continue
      let index = pointIndexes.get(r)
      // 每个栅格化结果建一次像素网格索引，之后复用
      if (!index) {
        index = createPointIndex(r.xs, r.ys, r.count, radius)
        pointIndexes.set(r, index)
      }
      const k = index.nearest(x, y, radius)
      // 半径内没有点
      if (k < 0)
        continue
      const d = Math.hypot((r.xs[k] as number) - x, (r.ys[k] as number) - y)
      const s = columns.visible.find(v => v.spec.id === r.id)!
      const p = r.indices[k] as number
      // 距离相同时后画的（画面上更靠上的）系列胜出
      if (!best || d <= best.d)
        best = { ref: { seriesId: r.id, index: columns.start + p }, key: columnsKeyAt(columns, s, p), d }
    }
    // 命中了散点就用它
    if (best)
      return { ref: best.ref, key: best.key }
    // 没命中散点：有共用的键就退到按键的命中，否则没有命中
    if (!columns.key)
      return null
  }
  const key = columns.key
  // 没有共用的自变量：无法按键找
  if (!key)
    return null
  // 最近的键：等距轴直接取整，连续轴二分；这个键上一个有值的系列都没有时往两边找最近的有值的键
  const v = layout.pixelToKey(x)
  let p = columns.spec.ordinal ? Math.min(columns.length - 1, Math.max(0, Math.round(v))) : nearestIndex(key, v)
  const series = columns.visible.filter(s => s.spec.mark !== 'scatter')
  const has = (i: number): boolean => series.some(s => Number.isFinite(s.y[i] as number))
  // 这个键上没有任何系列有值：向两边逐步扩大找最近的有值的键
  if (!has(p)) {
    let found = -1
    // 逐步加大偏移，同一偏移下先左后右
    for (let d = 1; d < columns.length && found < 0; d++) {
      // 先看左边一格，再看右边一格
      if (p - d >= 0 && has(p - d))
        found = p - d
      else if (p + d < columns.length && has(p + d))
        found = p + d
    }
    // 两边都没有有值的键
    if (found < 0)
      return null
    p = found
  }
  let ref: ChartDatumRef | null = null
  let nearest = Number.POSITIVE_INFINITY
  // 在这个键上，取锚点离指针纵向最近的系列
  for (const s of series) {
    const anchor = columnsAnchorAt(columns, layout, s, p)
    // 这一行没有锚点（缺失值）
    if (!anchor)
      continue
    const d = Math.abs(anchor.y - y)
    // 离指针更近的系列胜出
    if (d < nearest) {
      nearest = d
      ref = { seriesId: s.spec.id, index: columns.start + p }
    }
  }
  return ref ? { ref, key: columnsKeyAt(columns, null, p) } : null
}

/** 缩略线最多取几个点：轨道只有几百像素宽。 */
const PREVIEW_COLUMNS = 240

/**
 * 缩放条的缩略线：第一个按键排的系列在整条轴上的走势，写在 0–1 的单位框里。按列取最低与最高两点、按先后连起来，
 * 峰谷都在；逐点只做比较，流式每帧重算也只是一遍扫描。
 */
export function columnsZoomPreview(columns: CartesianColumns): string | null {
  const s = columns.visible.find(v => v.spec.mark !== 'scatter')
  const key = columns.key
  const n = columns.length
  // 没有可用的系列、自变量，或不足两个点：不画缩略线
  if (!s || !key || n < 2)
    return null
  const e = s.ohlc ? createYExtent(s, n) : s.extent.extent(0, n)
  // 系列没有任何有限值
  if (!e)
    return null
  const y = s.y
  const span = e.max - e.min
  const ordinal = columns.spec.ordinal
  const k0 = key[0] as number
  const k1 = key[n - 1] as number
  const at = (i: number): number => (ordinal ? (i + 0.5) / n : k1 === k0 ? 0.5 : ((key[i] as number) - k0) / (k1 - k0))
  let d = ''
  const point = (i: number): void => {
    const v = 0.9 - (span > 0 ? ((y[i] as number) - e.min) / span : 0.5) * 0.8
    d += `${d ? 'L' : 'M'}${at(i).toFixed(4)},${v.toFixed(4)}`
  }
  let i = 0
  // 把整条轴切成 PREVIEW_COLUMNS 列，逐列取最低与最高两点按先后连起来
  for (let c = 1; c <= PREVIEW_COLUMNS && i < n; c++) {
    const edge = c === PREVIEW_COLUMNS ? n : ordinal ? Math.ceil((c / PREVIEW_COLUMNS) * n) : bisectRight(key, k0 + (c / PREVIEW_COLUMNS) * (k1 - k0))
    let lo = -1
    let hi = -1
    // 扫这一列里的每一行
    for (; i < edge; i++) {
      const v = y[i] as number
      // 缺失值不参与
      if (!Number.isFinite(v))
        continue
      // 记下这一列的最低点
      if (lo < 0 || v < (y[lo] as number))
        lo = i
      // 记下这一列的最高点
      if (hi < 0 || v > (y[hi] as number))
        hi = i
    }
    // 这一列没有有值的点
    if (lo < 0)
      continue
    point(Math.min(lo, hi))
    // 最低与最高不是同一点时才连两个点
    if (lo !== hi)
      point(Math.max(lo, hi))
  }
  return d || null
}

/** 可见系列按 id 取。 */
export function columnsSeriesOf(columns: CartesianColumns, id: string): CartesianColumnSeries | undefined {
  return columns.visible.find(s => s.spec.id === id)
}

/** 标记的身份：折线、K 线与柱是「系列:键」，散点是「系列:#序号」（同一个 x 上可以有多个点）。 */
export function columnsMarkKey(columns: CartesianColumns, s: CartesianColumnSeries, p: number): string {
  return s.spec.mark === 'scatter' && s.x !== columns.key ? `${s.spec.id}:#${columns.start + p}` : `${s.spec.id}:${cartesianKeyId(columnsKeyAt(columns, s, p))}`
}

/** 一行的原始数据：按数据仓的字段逐个取出（数值原样）。 */
function rowAt(columns: CartesianColumns, p: number): Record<string, number> {
  const row: Record<string, number> = {}
  // 数据仓里每个字段取这一行的值
  for (const field of columns.spec.source.fields)
    row[field] = columns.spec.source.column(field)![p] as number
  return row
}

/** 有限数原样返回，其余（缺失、NaN）为 null。 */
function finite(v: number | undefined): number | null {
  return v != null && Number.isFinite(v) ? v : null
}

/** 一个位置上的详情：键、数值与写成文字的值，K 线带开高低收、区间带写「下 – 上」、散点带大小与按值着色的值。 */
function detailsAt(columns: CartesianColumns, layout: CartesianColumnsLayout | null, translations: CartesianChartTranslations, formats: CartesianFormats, s: CartesianColumnSeries, p: number): ChartDatumDetails {
  const key = columnsKeyAt(columns, s, p)
  const value = finite(s.y[p])
  const formatted: Record<string, string> = { key: formats.key(key), value: value == null ? '' : formats.value(value) }
  const values: Record<string, unknown> = { key, value }
  const low = s.low ? finite(s.low[p]) : null
  // 区间系列：值写成「下 – 上」
  if (low != null && value != null) {
    values.low = low
    formatted.value = `${formats.value(low)} – ${formats.value(value)}`
  }
  // K 线：四个价都在才写开高低收
  if (s.ohlc) {
    const [open, high, lo, close] = [s.ohlc.open[p], s.ohlc.high[p], s.ohlc.low[p], s.ohlc.close[p]].map(finite)
    // 有一个价缺失就不写
    if (open != null && high != null && lo != null && close != null) {
      Object.assign(values, { open, high, low: lo, close })
      formatted.value = translations.ohlcLabel({ open: formats.value(open), high: formats.value(high), low: formats.value(lo), close: formats.value(close) })
    }
  }
  const size = s.size ? finite(s.size[p]) : null
  // 气泡系列带大小
  if (size != null) {
    values.size = size
    formatted.size = formats.measure(size)
  }
  const color = s.color ? finite(s.color[p]) : null
  // 按值着色的系列带着色值
  if (color != null) {
    values.color = color
    formatted.color = formats.measure(color)
  }
  return {
    seriesId: s.spec.id,
    seriesName: s.spec.name,
    slot: s.spec.slot,
    tone: s.spec.tone,
    index: columns.start + p,
    key,
    values,
    formatted,
    datum: rowAt(columns, p),
    point: (layout ? columnsAnchorAt(columns, layout, s, p) : null) ?? { x: 0, y: 0 },
  }
}

/** 详情载荷。axis 模式带上同一个位置上的全部可见系列（缺失值的系列也列出、数值为空）；item 模式只报这一个。 */
export function columnsDetails(
  columns: CartesianColumns,
  layout: CartesianColumnsLayout | null,
  formats: CartesianFormats,
  translations: CartesianChartTranslations,
  ref: ChartDatumRef,
  trigger: 'axis' | 'item',
): ChartDatumDetails | null {
  const s = columnsSeriesOf(columns, ref.seriesId)
  const p = columnsPositionOf(columns, s, ref)
  // 引用的系列或位置已不存在：没有详情
  if (!s || p < 0)
    return null
  const own = detailsAt(columns, layout, translations, formats, s, p)
  // item 模式，或这个系列不是共用自变量上的：只报它自己；否则 axis 模式带上同一行的全部系列
  if (trigger === 'item' || s.x !== columns.key)
    return own
  const items = columns.visible
    .filter(v => v.x === columns.key)
    .map(v => (v === s ? own : detailsAt(columns, layout, translations, formats, v, p)))
  return { ...own, items }
}

/** 第一个可见系列的第一个有值的数据：键盘首次进入时的落点。 */
export function columnsFirstRef(columns: CartesianColumns): ChartDatumRef | null {
  // 逐系列、逐行找第一个有值的点
  for (const s of columns.visible) {
    // 逐行往下找
    for (let i = 0; i < columns.length; i++) {
      // 有限数才算有值
      if (Number.isFinite(s.y[i] as number))
        return { seriesId: s.spec.id, index: columns.start + i }
    }
  }
  return null
}

/** 联动过来的键落在哪个数据上：共用的有序自变量上恰好等于它的那一行，第一个有值的可见系列。 */
export function columnsRefAtKey(columns: CartesianColumns, key: ChartKey): ChartDatumRef | null {
  const k = columns.key
  // 没有共用的有序自变量：联动无从落点
  if (!k || columns.length === 0)
    return null
  const v = columnsKeyNumber(key)
  const p = bisectLeft(k, v)
  // 超出末尾，或这个键不在自变量列里：没有对应的行
  if (p >= columns.length || k[p] !== v)
    return null
  const s = columns.visible.find(c => c.x === k && Number.isFinite(c.y[p] as number))
  return s ? { seriesId: s.spec.id, index: columns.start + p } : null
}

/** 键盘导航：沿自变量逐点走（跳过缺失值）、翻页、到头；在同一个位置上换系列。到头原地不动（返回 null）。 */
export function columnsNavTarget(columns: CartesianColumns, from: ChartDatumRef, intent: string): ChartDatumRef | null {
  const at = columns.visible.findIndex(s => s.spec.id === from.seriesId)
  const s = columns.visible[at]
  const j = columnsPositionOf(columns, s, from)
  // 起点所在的系列或位置已失效：不导航
  if (!s || j < 0)
    return null
  const n = columns.length
  const has = (i: number): boolean => Number.isFinite(s.y[i] as number)
  // 从 start 起按方向找第一个有值的行；找不到为 -1
  const seek = (start: number, dir: 1 | -1): number => {
    // 沿方向逐行找
    for (let i = start; i >= 0 && i < n; i += dir) {
      // 有限数才算有值
      if (has(i))
        return i
    }
    return -1
  }
  const ref = (p: number): ChartDatumRef | null => (p < 0 || p === j ? null : { seriesId: s.spec.id, index: columns.start + p })
  // 意图：下一个、上一个、首、尾、翻页，以及同一行上换系列；到头或没有目标返回 null
  switch (intent) {
    case 'next':
      return ref(seek(j + 1, 1))
    case 'prev':
      return ref(seek(j - 1, -1))
    case 'first':
      return ref(seek(0, 1))
    case 'last':
      return ref(seek(n - 1, -1))
    case 'page-next': {
      const target = Math.min(n - 1, j + chartPageSize(n))
      const p = seek(target, 1)
      return ref(p >= 0 ? p : seek(target, -1))
    }
    case 'page-prev': {
      const target = Math.max(0, j - chartPageSize(n))
      const p = seek(target, -1)
      return ref(p >= 0 ? p : seek(target, 1))
    }
    case 'series-next':
    case 'series-prev': {
      const dir = intent === 'series-next' ? 1 : -1
      // 换系列：往前或往后找第一个在同一个键上有值的系列
      for (let k = at + dir; k >= 0 && k < columns.visible.length; k += dir) {
        const other = columns.visible[k]!
        const p = other.x === s.x ? j : nearestIndex(other.x, s.x[j] as number)
        // 另一个系列在同一键上有值：落到它
        if (p >= 0 && Number.isFinite(other.y[p] as number))
          return { seriesId: other.spec.id, index: columns.start + p }
      }
      return null
    }
    default:
      return null
  }
}

/**
 * 某个数据在画布模式下的 SVG 版本：柱是矩形、K 线是实体、散点是点，叠在画布上同一处、同部件同画法，
 * 当焦点代理；折线与区间带没有逐点的标记，为 null（代理是前景里激活的点）。
 */
export function columnsProxyMark(columns: CartesianColumns, layout: CartesianColumnsLayout, ref: ChartDatumRef): { mark: Mark, group: string } | null {
  const s = columnsSeriesOf(columns, ref.seriesId)
  const p = columnsPositionOf(columns, s, ref)
  // 引用已失效，或折线（没有逐点标记）：没有代理
  if (!s || p < 0 || s.spec.mark === 'line')
    return null
  const anchor = columnsAnchorAt(columns, layout, s, p)
  // 这个位置没有锚点
  if (!anchor)
    return null
  const { metrics } = layout
  const paint = paintOf(s.spec)
  const key = columnsMarkKey(columns, s, p)
  const datum = { seriesId: s.spec.id, index: columns.start + p }
  const a11y = { label: '', focusable: true }
  const group = `series:${s.spec.id}`
  const vmap = (v: number): number => layout.valueScale.map(v) ?? Number.NaN
  const width = Math.max(1, Math.min(metrics.barMax, layout.step * 0.7))
  // 散点：画成点，大小列有值时按半径换算
  if (s.spec.mark === 'scatter') {
    const r = s.size && layout.sizeMax && Number.isFinite(s.size[p] as number)
      ? Math.max(metrics.lineWidth, metrics.barMax * Math.sqrt((s.size[p] as number) / layout.sizeMax))
      : metrics.pointSize / 2
    const t = s.color && layout.color ? colorPosition(layout.color, s.color[p] as number) : null
    return { group, mark: { kind: 'symbol', key, part: 'point', x: anchor.x, y: anchor.y, size: Math.PI * r * r, symbol: s.spec.symbol ?? 'circle', datum, paint: t == null ? paint : { ...paint, t }, a11y } }
  }
  // K 线：蜡烛是一个实体矩形，美国线是一条路径；收盘不低于开盘记为涨
  if (s.spec.mark === 'candlestick' && s.ohlc) {
    const open = vmap(s.ohlc.open[p] as number)
    const close = vmap(s.ohlc.close[p] as number)
    const trend: 'rise' | 'fall' = (s.ohlc.close[p] as number) >= (s.ohlc.open[p] as number) ? 'rise' : 'fall'
    // 美国线：竖线连高低价，左短横是开盘价、右短横是收盘价
    if (s.spec.ohlc?.style === 'ohlc') {
      const c = crisp(anchor.x)
      const segments = [
        { points: [{ x: c, y: vmap(s.ohlc.high[p] as number) }, { x: c, y: vmap(s.ohlc.low[p] as number) }] },
        { points: [{ x: c - width / 2, y: open }, { x: c, y: open }] },
        { points: [{ x: c, y: close }, { x: c + width / 2, y: close }] },
      ]
      const d = segments.map(g => `M${g.points[0]!.x},${g.points[0]!.y}L${g.points[1]!.x},${g.points[1]!.y}`).join('')
      return { group, mark: { kind: 'path', key, part: 'candle', d, segments, datum, paint: { ...paint, trend }, a11y } }
    }
    const top = Math.min(open, close)
    return { group, mark: { kind: 'rect', key, part: 'candle', x: crisp(anchor.x) - width / 2, y: top, width, height: Math.max(1, Math.abs(close - open)), orientation: 'vertical', datum, paint: { ...paint, trend }, a11y } }
  }
  const base = vmap(columns.spec.base.valueScale === 'log' ? layout.valueScale.domain[0]! : 0)
  const top = vmap(s.y[p] as number)
  let trend: 'rise' | 'fall' | undefined
  // 有涨跌列：按这一行前后两个值判涨跌
  if (s.trend) {
    const a0 = s.trend[0][p] as number
    const a1 = s.trend[1][p] as number
    // 两个值都可用才判定，否则不标涨跌
    if (Number.isFinite(a0) && Number.isFinite(a1))
      trend = a1 >= a0 ? 'rise' : 'fall'
  }
  const positive = top <= base
  return {
    group,
    mark: {
      kind: 'rect',
      key,
      part: 'bar',
      x: anchor.x - width / 2,
      y: Math.min(top, base),
      width,
      height: Math.abs(base - top),
      cornerRadius: Math.min(metrics.radius, width / 2),
      orientation: 'vertical',
      baseline: positive ? 'end' : 'start',
      datum,
      paint: trend ? { ...paint, trend } : paint,
      a11y,
    },
  }
}

/**
 * 前景层：准线（axis 模式；只有柱与 K 线时是整格的淡底）、激活的点（折线在这个键上的点，键盘聚焦时就是焦点代理）
 * 与焦点环（套在代理外面）。随激活与聚焦变化，不进场景。
 */
export function columnsOverlay(
  columns: CartesianColumns,
  layout: CartesianColumnsLayout,
  active: { readonly ref: ChartDatumRef } | null,
  trigger: 'axis' | 'item',
  focused: { readonly ref: ChartDatumRef, readonly ring: boolean } | null,
): { under: Mark[], over: Mark[] } {
  const under: Mark[] = []
  const over: Mark[] = []
  const { plot, metrics } = layout
  const lines = columns.visible.filter(s => s.spec.mark === 'line' && !s.low)
  const activeSeries = active ? columnsSeriesOf(columns, active.ref.seriesId) : undefined
  const activeP = active ? columnsPositionOf(columns, activeSeries, active.ref) : -1
  // 准线：axis 模式下画在激活数据所在的键上
  if (activeP >= 0 && activeSeries && trigger === 'axis') {
    const center = columnsAnchorAt(columns, layout, activeSeries, activeP)?.x ?? Number.NaN
    // 位置算得出才画
    if (Number.isFinite(center)) {
      const bandOnly = columns.visible.every(s => s.spec.mark === 'bar' || s.spec.mark === 'candlestick')
      // 只有柱与 K 线时画整格的淡底，否则画一条细线
      if (bandOnly) {
        const step = Math.max(1, layout.step)
        under.push({ kind: 'rect', key: 'crosshair', part: 'crosshair', x: center - step / 2, y: plot.y, width: step, height: plot.height })
      }
      else {
        const at = Math.round(center) + 0.5
        under.push({ kind: 'path', key: 'crosshair', part: 'crosshair', d: `M${at},${plot.y}L${at},${plot.y + plot.height}` })
      }
    }
  }
  // 激活的点：axis 模式每条折线在这个位置上一个，item 模式只有命中的那一个
  const points = new Map<string, number>()
  // axis 模式激活共用自变量上的数据：每条折线各一个点；否则只有激活的折线本身一个
  if (activeP >= 0 && activeSeries) {
    // axis 模式：同一个键上每条折线各出一个点
    if (trigger === 'axis' && activeSeries.x === columns.key) {
      // 逐条折线
      for (const s of lines)
        points.set(s.spec.id, activeP)
    }
    else if (lines.includes(activeSeries)) {
      points.set(activeSeries.spec.id, activeP)
    }
  }
  const focusSeries = focused ? columnsSeriesOf(columns, focused.ref.seriesId) : undefined
  const focusP = focused ? columnsPositionOf(columns, focusSeries, focused.ref) : -1
  // 键盘聚焦的是折线上的点：也要画出来（它是焦点代理）
  if (focused && focusSeries && focusP >= 0 && lines.includes(focusSeries))
    points.set(focusSeries.spec.id, focusP)
  const pointSize = Math.PI * (metrics.pointSize / 2) ** 2
  // 逐个点画成前景的小圆点，只有键盘聚焦的那个可聚焦
  for (const [id, p] of points) {
    const s = columnsSeriesOf(columns, id)!
    const anchor = columnsAnchorAt(columns, layout, s, p)
    // 没有锚点（该行缺失）不画
    if (!anchor)
      continue
    over.push({
      kind: 'symbol',
      key: columnsMarkKey(columns, s, p),
      part: 'point',
      x: anchor.x,
      y: anchor.y,
      size: pointSize,
      symbol: 'circle',
      datum: { seriesId: id, index: columns.start + p },
      paint: paintOf(s.spec),
      a11y: { label: '', focusable: focused != null && focusSeries === s && focusP === p },
    })
  }
  // 焦点环：画在代理外面，隔一道表面间隙；柱立在基线上的一端不外扩
  if (focused?.ring && focusSeries && focusP >= 0) {
    const inset = metrics.gap + 1
    const proxy = columnsProxyMark(columns, layout, focused.ref)?.mark
    // 柱与 K 线是矩形：套一圈矩形环，贴着基线的一端不外扩
    if (proxy?.kind === 'rect') {
      const base = layout.valueScale.map(columns.spec.base.valueScale === 'log' ? layout.valueScale.domain[0]! : 0)
      const flush = (edge: number): boolean => base != null && Math.abs(edge - base) < 0.5
      const lo = proxy.y
      const hi = proxy.y + proxy.height
      const from = flush(lo) ? lo : lo - inset
      const to = flush(hi) ? hi : hi + inset
      over.push({ kind: 'rect', key: 'focus-ring', part: 'focus-ring', x: proxy.x - inset, y: from, width: proxy.width + inset * 2, height: to - from, cornerRadius: (proxy.cornerRadius ?? 0) + inset, orientation: 'vertical', baseline: proxy.baseline })
    }
    else {
      const anchor = columnsAnchorAt(columns, layout, focusSeries, focusP)
      // 其余（点）：画圆环，半径比点大一圈
      if (anchor) {
        const own = proxy?.kind === 'symbol' ? Math.sqrt(proxy.size / Math.PI) : metrics.pointSize / 2
        const r = own + inset
        over.push({ kind: 'symbol', key: 'focus-ring', part: 'focus-ring', x: anchor.x, y: anchor.y, size: Math.PI * r * r, symbol: 'circle' })
      }
    }
  }
  return { under, over }
}
