/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图对象数组那一条管线的场景段：把布局拼成场景（网格、坐标轴、各系列的标记、注释与标签），记下标记的归属与锚点。
// 其余各段（规格、派生、定义域、布局、无障碍）在同目录的模块里，都是纯函数，由 pipeline 模块按输入引用记忆着串起来。

import type { CurveName, KeyedPoint, Mark, Rect, Scene } from '@xihan-ui/viz'
import type { ChartNumbers } from '../shared/chart'
import type { CartesianLayout } from './cartesian-chart.layout'
import type { BarBox, CartesianAnnotationInfo, CartesianLabelValue, CartesianMarkInfo } from './cartesian-chart.scene-types'
import { createScene, needsSampling } from '@xihan-ui/viz'
import { cartesianAnnotations } from './cartesian-chart.annotations'
import { cartesianLabels } from './cartesian-chart.labels'
import {
  axisMarks,
  boxMarks,
  candleMarks,
  cartesianDatumId,
  crisp,
  gridLine,
  keyStep,
  sampleLine,
  scatterMarks,
  segmentsMark,
  tickId,
  waterfallConnectors,
  withTrend,
} from './cartesian-chart.marks'
import { filled } from './cartesian-chart.normalize'

export interface CartesianScene {
  readonly layout: CartesianLayout
  readonly scene: Scene
  /** 标记键 → 归属。 */
  readonly info: ReadonlyMap<string, CartesianMarkInfo>
  /** 数据在绘图区里的锚点：系列 id → 每个键上的 (x, y)，没有值为 null。 */
  readonly anchors: ReadonlyMap<string, readonly ({ x: number, y: number } | null)[]>
  /** 数据标签写在哪儿：inside 压在色块上（字取配对的前景色），end 写在标记外。 */
  readonly placements: ReadonlyMap<string, 'inside' | 'end'>
  /** 标签键 → 它写的数与写法：更新过渡里标签上的数从旧值滚到新值，逐帧按同一写法重写。 */
  readonly labelValues: ReadonlyMap<string, CartesianLabelValue>
  /** 注释的标记与标签键 → 它是哪种注释、跟着哪个系列（参考线与参考带不跟系列）。 */
  readonly annotations: ReadonlyMap<string, CartesianAnnotationInfo>
  /** 缩放后要裁到的矩形（绘图区）：窗外的标记不露出来；没缩放连续轴与数值轴时为 null。 */
  readonly clip: Rect | null
}

const LABEL_NUMBERS = new WeakMap<CartesianScene, ChartNumbers>()

/** 交给过渡内核滚动的数：每个标签一个，按标签键取。 */
export function cartesianLabelNumbers(scene: CartesianScene | null): ChartNumbers {
  // 还没有场景：没有要滚动的数
  if (!scene)
    return {}
  let numbers = LABEL_NUMBERS.get(scene)
  // 按场景缓存，同一个场景只算一次
  if (!numbers) {
    numbers = Object.fromEntries([...scene.labelValues].map(([key, label]) => [key, label.value]))
    LABEL_NUMBERS.set(scene, numbers)
  }
  return numbers
}

/** 把布局画成场景：依次生成网格与坐标轴、柱的分格、各系列的标记（柱、折线与面积、散点、K 线、箱线）、数据标签与注释，并记下每个标记的锚点与归属。 */
export function cartesianScene(layout: CartesianLayout, version: number): CartesianScene {
  const { domains, plot, metrics } = layout
  const { spec } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const info = new Map<string, CartesianMarkInfo>()
  const anchors = new Map<string, ({ x: number, y: number } | null)[]>()
  const toValue = (v: number): number => layout.valueScale.map(v) ?? Number.NaN
  const point = (along: number, value: number): { x: number, y: number } => (vertical ? { x: along, y: value } : { x: value, y: along })

  // —— 网格 ——
  const back: Mark[] = []
  const gridLines: Mark[] = []
  // 数值轴的网格线缺省画
  if (spec.yAxis.grid !== false) {
    // 逐个刻度画一条线
    for (const tick of layout.valueAxis.ticks) {
      // 位置算不出来的跳过
      if (!Number.isFinite(tick.offset))
        continue
      const at = crisp(tick.offset)
      gridLines.push(vertical
        ? gridLine(`grid:v:${tickId(tick)}`, plot.x, at, plot.x + plot.width, at)
        : gridLine(`grid:v:${tickId(tick)}`, at, plot.y, at, plot.y + plot.height))
    }
  }
  // 只有散点、自变量是连续量时两个方向都画网格：两根轴地位相同，读点的位置两边都要参照
  const scatterOnly = spec.series.length > 0 && spec.series.every(s => s.mark === 'scatter')
  // 自变量轴的网格线：作者没写时，只有散点且自变量连续才画
  if (spec.xAxis.grid ?? (scatterOnly && spec.keyScale !== 'band' && spec.keyScale !== 'point')) {
    // 逐个刻度画一条线
    for (const tick of layout.keyAxis.ticks) {
      // 位置算不出来的跳过
      if (!Number.isFinite(tick.offset))
        continue
      const at = crisp(tick.offset)
      gridLines.push(vertical
        ? gridLine(`grid:k:${tickId(tick)}`, at, plot.y, at, plot.y + plot.height)
        : gridLine(`grid:k:${tickId(tick)}`, plot.x, at, plot.x + plot.width, at))
    }
  }
  back.push({ kind: 'group', key: 'grid', part: 'grid', children: gridLines })
  const keyAxisPosition = vertical ? 'bottom' : 'left'
  const valueAxisPosition = vertical ? 'left' : 'bottom'
  const continuousKey = spec.keyScale !== 'band' && spec.keyScale !== 'point'
  back.push({
    kind: 'group',
    key: 'axis:x',
    part: 'axis',
    children: axisMarks('axis:x', layout.keyAxis, keyAxisPosition, plot, metrics, { line: true, ticks: continuousKey, title: spec.xAxis.title }),
  })
  back.push({
    kind: 'group',
    key: 'axis:y',
    part: 'axis',
    children: axisMarks('axis:y', layout.valueAxis, valueAxisPosition, plot, metrics, { line: false, ticks: false, title: spec.yAxis.title }),
  })

  // —— 柱：同一个键上，每个不堆叠的柱系列占一格，每个堆叠组合占一格；格宽不超过柱厚上限，余量留白 ——
  const barSlots: string[] = []
  // 先统计柱占几格：不堆叠的柱系列各占一格，同一堆叠组共占一格
  for (const s of domains.derived.visible) {
    // 只看柱
    if (s.spec.mark !== 'bar')
      continue
    const slot = s.spec.stack == null ? `s:${s.spec.id}` : `g:${s.spec.stack}`
    // 同一格只记一次
    if (!barSlots.includes(slot))
      barSlots.push(slot)
  }
  const gap = metrics.gap
  const band = layout.bandwidth
  const slotCount = Math.max(1, barSlots.length)
  const thickness = band > 0
    ? Math.max(1, Math.min(metrics.barMax, (band - (slotCount - 1) * gap) / slotCount))
    : Math.max(1, Math.min(metrics.barMax, 8))
  const groupWidth = slotCount * thickness + (slotCount - 1) * gap
  const radius = Math.min(metrics.radius, thickness / 2)
  const baseline = toValue(spec.valueScale === 'log' ? layout.valueScale.domain[0]! : 0)

  const data: Mark[] = []
  const bars = new Map<string, BarBox>()
  // 逐个可见系列，按标记种类画：散点、K 线、箱线、柱，其余是折线与面积
  for (const s of domains.derived.visible) {
    const id = s.spec.id
    const paint = {
      ...(s.spec.slot != null ? { slot: s.spec.slot } : {}),
      ...(s.spec.tone != null ? { tone: s.spec.tone } : {}),
      ...(s.spec.pattern != null ? { pattern: s.spec.pattern } : {}),
    }
    const children: Mark[] = []
    const seriesAnchors = filled<{ x: number, y: number } | null>(s.values.length, null)
    anchors.set(id, seriesAnchors)
    info.set(`series:${id}`, { seriesId: id, position: -1 })

    // 散点
    if (s.spec.mark === 'scatter') {
      children.push(...scatterMarks(layout, s, paint, seriesAnchors, info))
    }
    else if (s.spec.mark === 'candlestick') {
      children.push(...candleMarks(layout, s, paint, seriesAnchors, info))
    }
    else if (s.spec.mark === 'boxplot') {
      children.push(...boxMarks(layout, s, paint, seriesAnchors, info))
    }
    else if (s.spec.mark === 'bar') {
      const slotIndex = barSlots.indexOf(s.spec.stack == null ? `s:${id}` : `g:${s.spec.stack}`)
      // 柱：逐个键画一根（堆叠的段、区间、分箱、棒棒糖各有写法）
      for (let j = 0; j < spec.keys.length; j++) {
        const lo = s.low[j]
        const hi = s.high[j]
        const center = layout.keyCenters[j]!
        // 没有数据或位置算不出来：不画
        if (lo == null || hi == null || !Number.isFinite(center))
          continue
        // 分箱的柱按箱的真实宽度画，相邻两箱之间留一道表面间隙
        const span = s.ends ? layout.binSpans.get(j) : undefined
        // 分箱的柱找不到这一箱的像素范围：不画
        if (s.ends && !span)
          continue
        const width = span ? Math.max(1, Math.abs(span[1] - span[0]) - gap) : thickness
        const start = span ? Math.min(span[0], span[1]) + gap / 2 : center - groupWidth / 2 + slotIndex * (thickness + gap)
        // 对数轴上没有 0：不堆叠的柱从定义域下界长起；区间柱从自己的下端画起
        const a = s.spec.stack == null && !s.lows && spec.valueScale === 'log' ? baseline : toValue(lo)
        const b = toValue(hi)
        // 像素算不出来：不画
        if (!Number.isFinite(a) || !Number.isFinite(b))
          continue
        // 堆叠段之间留一道表面间隙：不是最外层的段，远离基线的一端让出 gap
        const positive = vertical ? b <= a : b >= a
        const outer = s.outermost[j] ?? true
        let far = b
        // 不是最外层的堆叠段：远离基线的一端让出一道间隙
        if (!outer && Math.abs(b - a) > gap)
          far = positive ? (vertical ? b + gap : b - gap) : (vertical ? b - gap : b + gap)
        // 让出间隙后没有长度：不画
        if (!outer && Math.abs(b - a) <= gap)
          continue
        const key = `${id}:${cartesianDatumId(spec.keys[j]!)}`
        const rowIndex = s.rows[j]!
        info.set(key, { seriesId: id, position: j })
        const rect = vertical
          ? { x: start, y: Math.min(a, far), width, height: Math.abs(far - a) }
          : { x: Math.min(a, far), y: start, width: Math.abs(far - a), height: width }
        seriesAnchors[j] = point(start + width / 2, b)
        if (s.spec.shape === 'lollipop') {
          // 棒棒糖：细杆从基线（区间的下端）画到数值，顶一个点；区间时两头各一个点（哑铃），只有上端的点可聚焦。
          // 标签的落位按点的外沿算：杆的矩形沿数值方向两头各让出一个点的半径
          const r = metrics.pointSize * 0.75
          const c = crisp(start + width / 2)
          const datum = cartesianDatumId(spec.keys[j]!)
          const head = (at: number): { x: number, y: number } => (vertical ? { x: c, y: at } : { x: at, y: c })
          children.push(segmentsMark({ key: `${id}:stem:${datum}`, part: 'stem', paint }, [{ points: [head(a), head(b)] }]))
          // 区间的棒棒糖：下端也画一个点（不可聚焦）
          if (s.lows)
            children.push({ kind: 'symbol', key: `${id}:low:${datum}`, part: 'point', ...head(a), size: Math.PI * r * r, symbol: 'circle', paint, a11y: { label: '', focusable: false } })
          children.push({ kind: 'symbol', key, part: 'point', ...head(b), size: Math.PI * r * r, symbol: 'circle', datum: { seriesId: id, index: rowIndex }, paint, a11y: { label: '', focusable: true } })
          const grown = vertical
            ? { x: c - r, y: rect.y - r, width: r * 2, height: rect.height + r * 2 }
            : { x: rect.x - r, y: c - r, width: rect.width + r * 2, height: r * 2 }
          bars.set(key, { ...grown, positive, stacked: false, row: rowIndex })
          continue
        }
        children.push({
          kind: 'rect',
          key,
          part: 'bar',
          ...rect,
          cornerRadius: outer ? Math.min(radius, width / 2) : 0,
          orientation: vertical ? 'vertical' : 'horizontal',
          // 基线在哪一端：纵向正值在下端（end）、负值在上端；横向正值在左端（start）。
          // 区间柱两头都是数据、都悬空：四角都圆
          baseline: s.lows ? 'none' : vertical ? (positive ? 'end' : 'start') : (positive ? 'start' : 'end'),
          datum: { seriesId: id, index: rowIndex },
          // 瀑布的一步按涨跌取色，小计保持系列色；写了 trend 的柱按两个字段的涨跌取色
          paint: s.steps?.[j] && !s.steps[j]!.total ? { ...paint, trend: s.steps[j]!.trend } : withTrend(paint, s.spec.trend, spec.rows[rowIndex]),
          a11y: { label: '', focusable: true },
        })
        bars.set(key, { ...rect, positive, stacked: s.spec.stack != null, row: rowIndex })
      }
      // 瀑布：相邻两步之间画连接线
      if (s.steps)
        children.push(...waterfallConnectors(s, spec.keys, bars, toValue, vertical))
    }
    else {
      const points: KeyedPoint[] = []
      const markers: Mark[] = []
      // 折线与面积：逐个键定出点的位置
      for (let j = 0; j < spec.keys.length; j++) {
        const hi = s.high[j]
        const lo = s.low[j]
        const center = layout.keyCenters[j]!
        const defined = hi != null && Number.isFinite(center)
        // 缺失值且连接空值：这个点直接略过；否则留一个「未定义」点，让线在此断开
        if (!defined && s.spec.connectNulls)
          continue
        const v = defined ? toValue(hi) : Number.NaN
        const base = lo != null ? toValue(lo) : baseline
        const p = point(center, v)
        const b = point(center, base)
        // 面积的基线：纵向是 y0，横向是 x0
        points.push(vertical
          ? { key: cartesianDatumId(spec.keys[j]!), x: p.x, y: p.y, y0: b.y, defined }
          : { key: cartesianDatumId(spec.keys[j]!), x: p.x, y: p.y, x0: b.x, defined })
        if (defined) {
          // 区间带的锚点在带的正中：提示框与焦点代理落在带里，不贴着上沿
          seriesAnchors[j] = s.lows ? point(center, (v + base) / 2) : p
          info.set(`${id}:${cartesianDatumId(spec.keys[j]!)}`, { seriesId: id, position: j })
        }
      }
      // 单调平滑沿自变量方向求：横向时自变量是 y
      const curve: CurveName = !vertical && s.spec.curve === 'monotoneX' ? 'monotoneY' : s.spec.curve
      // 点比绘图区沿自变量方向的像素多一倍以上时降采样：只取露在窗口里的一段（两头各带一个窗外的点），
      // 用 LTTB 保住形状；提示框、焦点与数据表仍按全部的点
      const extent = vertical ? plot.width : plot.height
      const drawn = needsSampling(points.length, extent) ? sampleLine(points, vertical, plot) : points
      // 带面积的折线先画面积（在线之下）
      if (s.spec.area)
        children.push({ kind: 'area', key: `${id}:area`, part: 'area-fill', points: drawn, curve, orientation: spec.orientation, paint, a11y: { label: '', focusable: false } })
      // 区间带只铺带：不画线，也不逐点画点
      if (s.lows) {
        data.push({ kind: 'group', key: `series:${id}`, part: 'series', children })
        continue
      }
      children.push({
        kind: 'line',
        key: `${id}:line`,
        part: 'line',
        points: drawn.map(({ key, x, y, defined }) => ({ key, x, y, defined })),
        curve,
        datum: { seriesId: id, index: 0 },
        paint,
        a11y: { label: '', focusable: true },
      })
      // 数据点：点间距够宽（16px）时才画，太密的点连成一片反而看不清线
      const spacing = spec.keys.length > 1 ? keyStep(layout) : Number.POSITIVE_INFINITY
      const show = s.spec.symbols === 'always' || (s.spec.symbols === 'auto' && spacing >= 16)
      // 要画数据点
      if (show) {
        const size = Math.PI * (metrics.pointSize / 2) ** 2
        // 每个有锚点的位置各一个点
        for (const [j, anchor] of seriesAnchors.entries()) {
          // 有锚点才画
          if (anchor)
            markers.push({ kind: 'symbol', key: `${id}:m:${cartesianDatumId(spec.keys[j]!)}`, part: 'dot', x: anchor.x, y: anchor.y, size, symbol: 'circle', paint, a11y: { label: '', focusable: false } })
        }
      }
      children.push(...markers)
    }
    data.push({ kind: 'group', key: `series:${id}`, part: 'series', children })
  }

  // 参考带垫在网格之上、数据之下；参考线、标出的点、平均线与趋势线压在数据之上；注释的标签与数据标签一起落位
  const notes = cartesianAnnotations(layout, anchors)
  back.splice(1, 0, ...notes.back)
  const labels = cartesianLabels(layout, bars, anchors, notes.labels)
  const scene = createScene({ version, layers: { back, data, front: [...notes.front, ...labels.marks] }, bounds: { x: 0, y: 0, width: layout.size.width, height: layout.size.height } })
  return { layout, scene, info, anchors, placements: labels.placements, labelValues: labels.values, annotations: notes.info, clip: layout.clipped ? plot : null }
}
