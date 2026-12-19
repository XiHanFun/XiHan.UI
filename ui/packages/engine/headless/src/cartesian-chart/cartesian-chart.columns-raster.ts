/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列式数据那一条管线的画布图层：降采样、稀疏与按组合并之后的像素坐标，全部放在类型化数组里。

import type { StepMode } from '@xihan-ui/viz/canvas'
import type { CartesianColumnsLayout } from './cartesian-chart.columns-layout'
import type { CartesianColumns } from './cartesian-chart.columns-view'
import { bucketOhlc, bucketPeak, bucketSize, decimateLine, nearestIndex, thinPoints } from '@xihan-ui/viz/columns'
import { colorPosition } from './cartesian-chart.marks'

/** 画布上一个系列的几何：像素坐标都在类型化数组里，按下标取。 */
export type CartesianRasterSeries
  = | {
    readonly kind: 'line'
    readonly id: string
    readonly xs: Float32Array
    readonly ys: Float32Array
    /** 面积的基线（数）、区间带的下沿（逐点）；只画线时为 null。 */
    readonly base: number | Float32Array | null
    readonly count: number
    readonly step: StepMode | null
    /** 画线（区间带只铺带、不画线）。 */
    readonly stroke: boolean
    /** 点稀时逐点画的点；点密时为 null。 */
    readonly dots: { readonly xs: Float32Array, readonly ys: Float32Array, readonly count: number } | null
  }
  | {
    readonly kind: 'scatter'
    readonly id: string
    readonly xs: Float32Array
    readonly ys: Float32Array
    readonly count: number
    /** 稀疏后留下的点在列里的下标：拾取、按值着色与气泡大小按它取。 */
    readonly indices: Int32Array
    /** 气泡的半径（px）；不是气泡为 null。 */
    readonly radius: Float32Array | null
    /** 按值着色的色阶位置；缺失为 NaN；不按值着色为 null。 */
    readonly t: Float32Array | null
  }
  | {
    readonly kind: 'candles'
    readonly id: string
    readonly style: 'candle' | 'ohlc'
    readonly count: number
    readonly x: Float32Array
    readonly open: Float32Array
    readonly high: Float32Array
    readonly low: Float32Array
    readonly close: Float32Array
    readonly rise: Uint8Array
    readonly width: number
  }
  | {
    readonly kind: 'bars'
    readonly id: string
    readonly count: number
    /** 柱的中心。 */
    readonly x: Float32Array
    readonly width: number
    /** 基线的像素（0 或对数轴的下界）。 */
    readonly base: number
    readonly top: Float32Array
    /** 1 涨、−1 跌、0 不按涨跌取色。 */
    readonly trend: Int8Array
  }

export interface CartesianRaster {
  readonly series: readonly CartesianRasterSeries[]
}

/** 单根 K 线与柱画出实体至少要这么宽（CSS px）：窄于它就按 2 的幂根一组合并。 */
const MIN_BAND_STEP = 3
/** 折线上逐点画点的最小点间距（px）：更密时连成一片，不画。 */
const DOT_SPACING = 16

const STEPS: Readonly<Record<string, StepMode>> = { step: 'step', stepBefore: 'step-before', stepAfter: 'step-after' }

/** 列式数据的栅格化：把可见系列换成画布直接能画的像素数组，折线先降采样、散点稀疏化、K 线与柱按宽度合并分组。 */
export function columnsRaster(columns: CartesianColumns, layout: CartesianColumnsLayout): CartesianRaster {
  const { from, to, keyToPixel, valueScale, metrics, plot } = layout
  const ordinal = columns.spec.ordinal
  const vmap = (v: number): number => valueScale.map(v) ?? Number.NaN
  const baseline = vmap(columns.spec.base.valueScale === 'log' ? valueScale.domain[0]! : 0)
  const key = columns.key
  const along = (i: number): number => keyToPixel(ordinal ? i : key ? key[i] as number : i)
  const out: CartesianRasterSeries[] = []
  // 逐系列按标记种类分三路：折线、散点、K 线与柱
  for (const s of columns.visible) {
    const id = s.spec.id
    // 折线：按像素列降采样（保留每列的最小与最大），再换成像素坐标
    if (s.spec.mark === 'line') {
      const decimated = decimateLine(ordinal ? null : s.x, s.y, from, to, keyToPixel, { y2: s.low ?? undefined, gaps: s.spec.connectNulls ? 'skip' : 'break' })
      const { indices, count } = decimated
      const xs = new Float32Array(count)
      const ys = new Float32Array(count)
      const lows = s.low ? new Float32Array(count) : null
      // 逐个保留下来的点换算坐标
      for (let k = 0; k < count; k++) {
        const i = indices[k] as number
        // 下标为负是缺失处的断点：写 NaN 让线在这里断开
        if (i < 0) {
          xs[k] = Number.NaN
          ys[k] = Number.NaN
          // 区间带的另一沿同样断开
          if (lows)
            lows[k] = Number.NaN
          continue
        }
        xs[k] = along(i)
        ys[k] = vmap(s.y[i] as number)
        // 区间带的另一沿
        if (lows)
          lows[k] = vmap(s.low![i] as number)
      }
      let dots: { xs: Float32Array, ys: Float32Array, count: number } | null = null
      // 点距够宽时才在折线上逐点画小圆点；区间带不画
      if (s.spec.symbols === 'auto' && !s.low && layout.step >= DOT_SPACING) {
        const dx = new Float32Array(to - from)
        const dy = new Float32Array(to - from)
        let n = 0
        // 逐个有值的点
        for (let i = from; i < to; i++) {
          const v = s.y[i] as number
          // 缺失值不画点
          if (!Number.isFinite(v))
            continue
          dx[n] = along(i)
          dy[n] = vmap(v)
          n++
        }
        dots = { xs: dx, ys: dy, count: n }
      }
      out.push({ kind: 'line', id, xs, ys, base: lows ?? (s.spec.area ? baseline : null), count, step: STEPS[s.spec.curve] ?? null, stroke: !s.low, dots })
      continue
    }
    // 散点：按像素格稀疏化，同一格里只留数据次序最靠后的一个点
    if (s.spec.mark === 'scatter') {
      const mapX = ordinal && key ? (v: number): number => keyToPixel(nearestIndex(key, v)) : keyToPixel
      const thinned = thinPoints(s.x, s.y, 0, columns.length, mapX, vmap, plot, { cell: 2, margin: metrics.pointSize })
      let radius: Float32Array | null = null
      // 有大小列：按大小开方换成半径，大小无效的点半径为 0
      if (s.size && layout.sizeMax) {
        radius = new Float32Array(thinned.count)
        // 逐点算半径
        for (let k = 0; k < thinned.count; k++) {
          const z = s.size[thinned.indices[k] as number] as number
          radius[k] = Number.isFinite(z) && z > 0 ? Math.max(metrics.lineWidth, metrics.barMax * Math.sqrt(z / layout.sizeMax)) : 0
        }
      }
      let t: Float32Array | null = null
      // 有按值着色列：算每个点在色阶上的位置，值不可用记 NaN
      if (s.color && layout.color) {
        t = new Float32Array(thinned.count)
        // 逐点取色阶位置
        for (let k = 0; k < thinned.count; k++)
          t[k] = colorPosition(layout.color, s.color[thinned.indices[k] as number] as number) ?? Number.NaN
      }
      out.push({ kind: 'scatter', id, xs: thinned.xs, ys: thinned.ys, count: thinned.count, indices: thinned.indices, radius, t })
      continue
    }
    // K 线与柱：窄到画不出实体时按 2 的幂根一组合并，组边界按序号对齐
    const size = layout.step >= MIN_BAND_STEP ? 1 : bucketSize(to - from, plot.width, MIN_BAND_STEP)
    const width = Math.max(1, Math.min(metrics.barMax, layout.step * size * 0.7))
    // K 线：按时间窗合并后，逐组取开高低收，收盘不低于开盘记为涨
    if (s.spec.mark === 'candlestick' && s.ohlc) {
      const b = bucketOhlc(s.ohlc.open, s.ohlc.high, s.ohlc.low, s.ohlc.close, from, to, size, columns.start)
      const x = new Float32Array(b.count)
      const open = new Float32Array(b.count)
      const high = new Float32Array(b.count)
      const low = new Float32Array(b.count)
      const close = new Float32Array(b.count)
      const rise = new Uint8Array(b.count)
      // 逐组换算像素坐标
      for (let k = 0; k < b.count; k++) {
        x[k] = (along(b.first[k] as number) + along(b.last[k] as number)) / 2
        open[k] = vmap(b.open[k] as number)
        high[k] = vmap(b.high[k] as number)
        low[k] = vmap(b.low[k] as number)
        close[k] = vmap(b.close[k] as number)
        rise[k] = (b.close[k] as number) >= (b.open[k] as number) ? 1 : 0
      }
      out.push({ kind: 'candles', id, style: s.spec.ohlc?.style ?? 'candle', count: b.count, x, open, high, low, close, rise, width })
      continue
    }
    const b = bucketPeak(s.y, from, to, size, columns.start)
    const x = new Float32Array(b.count)
    const top = new Float32Array(b.count)
    const trend = new Int8Array(b.count)
    // 柱：合并后每组取绝对值最大的一根为代表
    for (let k = 0; k < b.count; k++) {
      x[k] = (along(b.first[k] as number) + along(b.last[k] as number)) / 2
      top[k] = vmap(b.value[k] as number)
      // 有涨跌列：按峰值那一行的前后两个值判定，涨为 1、跌为 -1，值不可用为 0
      if (s.trend) {
        const p = b.peak[k] as number
        const a0 = s.trend[0][p] as number
        const a1 = s.trend[1][p] as number
        trend[k] = Number.isFinite(a0) && Number.isFinite(a1) ? (a1 >= a0 ? 1 : -1) : 0
      }
    }
    out.push({ kind: 'bars', id, count: b.count, x, width, base: baseline, top, trend })
  }
  return { series: out }
}
