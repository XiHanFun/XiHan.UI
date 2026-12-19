/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图的交互逻辑：取模型、数据引用与键位的换算、详情载荷、激活来源、键盘导航、命中测试、前景层与提示框内容。
// 只算值，不写属性：属性字典都在连接层。

import type { PropFn, Scope } from '@xihan-ui/core'
import type { Mark } from '@xihan-ui/viz'
import type { ChartBaseContext, ChartDatumDetails, ChartDatumRef, ChartKey, ChartNavIntent } from '../shared/chart'
import type { CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianModel } from './cartesian-chart.pipeline'
import type { CartesianChartSchema, CartesianOverlay } from './cartesian-chart.schema'
import type { CartesianAnnotationSummary, CartesianBrushing, CartesianBrushSelection, CartesianChartTranslations, CartesianLegendScale, CartesianRenderer, CartesianTooltipModel, CartesianTooltipOrder, CartesianTrigger, CartesianWindow, CartesianWindowRatio } from './cartesian-chart.types'
import { resolveLocale } from '@xihan-ui/core'
import { createPicker, domainToWindow, FULL_WINDOW, isFullWindow, lttb } from '@xihan-ui/viz'
import { nearestIndex } from '@xihan-ui/viz/columns'
import { CARTESIAN_CHART_EN_US } from '../locale/en-US'
import { chartActiveSource, chartHitSize, chartPageSize, memoizeLast, resolveChartTranslations } from '../shared/chart'
import {
  columnsDetails,
  columnsFirstRef,
  columnsHitTest,
  columnsMarkKey,
  columnsNavTarget,
  columnsOverlay,
  columnsProxyMark,
  columnsRefAtKey,
  columnsSeriesOf,
  columnsZoomPreview,
} from './cartesian-chart.columns'
import { columnsColorDomain } from './cartesian-chart.columns-domain'
import { columnsKeyNumber } from './cartesian-chart.columns-layout'
import { columnsAnchorAt, columnsKeyAt, columnsPositionOf } from './cartesian-chart.columns-scene'
import { columnsHasAt } from './cartesian-chart.columns-view'
import { cartesianDatumId, colorPosition } from './cartesian-chart.marks'
import { cartesianKeyId } from './cartesian-chart.normalize'
import { cartesianProbesOf } from './cartesian-chart.probe'

export { CARTESIAN_SEQUENTIAL_ANCHORS, cartesianProbeDescriptor, isCartesianProbe } from './cartesian-chart.probe'
export type { CartesianProbeDescriptor } from './cartesian-chart.probe'

/** 缺省的注释摘要：每条一句「名字（系列）：值。」，取自英文语言包。 */
export function defaultCartesianAnnotationSummary(items: readonly CartesianAnnotationSummary[]): string {
  return CARTESIAN_CHART_EN_US.annotationSummary(items)
}

/** 整条轴：两个方向都没缩放。 */
export const FULL_CARTESIAN_WINDOW: CartesianWindow = Object.freeze({ x: null, y: null })

/** 整条轴的比例：两个方向都是 0–1。 */
export const FULL_CARTESIAN_RATIO: CartesianWindowRatio = Object.freeze({ x: FULL_WINDOW, y: FULL_WINDOW })

/** 两个键是否相同：日期按时间戳比，其余按全等。 */
function sameEnd(a: ChartKey, b: ChartKey): boolean {
  return a instanceof Date || b instanceof Date ? a.valueOf() === b.valueOf() : a === b
}

/** 两个键范围是否相同；都为空也算相同。 */
function sameRange(a: readonly [ChartKey, ChartKey] | null | undefined, b: readonly [ChartKey, ChartKey] | null | undefined): boolean {
  // 有一个为空：只有两个都为空才算相同
  if (a == null || b == null)
    return a == null && b == null
  return sameEnd(a[0], b[0]) && sameEnd(a[1], b[1])
}

/** 两个窗口是否相同：受控时作者每次给新对象，内容没变不该当成变化；日期按时间值比。 */
export function sameWindow(a: CartesianWindow, b: CartesianWindow | undefined): boolean {
  return b != null && sameRange(a.x, b.x) && sameRange(a.y, b.y)
}

/** 两个刷选范围是否相同：都没有刷选也算相同。 */
export function sameSelection(a: CartesianBrushSelection | null | undefined, b: CartesianBrushSelection | null | undefined): boolean {
  // 有一个为空：只有两个都为空才算相同
  if (a == null || b == null)
    return a == null && b == null
  return sameWindow(a, b)
}

export const CARTESIAN_TRANSLATIONS: CartesianChartTranslations = Object.freeze({ ...CARTESIAN_CHART_EN_US })

const translationsCache = new WeakMap<object, CartesianChartTranslations>()

/** 合并作者给的文案；同一个覆盖对象只合并一次，管线的无障碍段才不会因为文案对象每次新建而重算。 */
export function cartesianTranslations(overrides: Partial<CartesianChartTranslations> | undefined): CartesianChartTranslations {
  // 没有覆盖文案：用缺省文案
  if (!overrides)
    return CARTESIAN_TRANSLATIONS
  let hit = translationsCache.get(overrides)
  // 同一个覆盖对象只合并一次
  if (!hit) {
    hit = resolveChartTranslations(CARTESIAN_TRANSLATIONS, overrides)
    translationsCache.set(overrides, hit)
  }
  return hit
}

/** 数据表的列名换成轴标题时，同一组输入只合并一次。 */
const axisLabelled = memoizeLast((translations: CartesianChartTranslations, keyLabel: string, valueLabel: string): CartesianChartTranslations => ({ ...translations, keyLabel, valueLabel }))

/** 取模型要读的那几处：机器的参数与连接层的服务都满足它。 */
export interface CartesianModelSource {
  prop: PropFn<CartesianChartSchema>
  context: { get: <K extends keyof CartesianChartSchema['context']>(key: K) => CartesianChartSchema['context'][K] }
  refs: { get: <K extends keyof CartesianChartSchema['refs']>(key: K) => CartesianChartSchema['refs'][K] }
  scope: Scope
}

/** 跑一遍管线：各段按输入引用记忆，悬停与聚焦只是读缓存。 */
export function cartesianModelOf(source: CartesianModelSource): CartesianModel {
  const { prop, context, refs, scope } = source
  const translations = cartesianTranslations(prop('translations'))
  // 数据表的列名先取轴标题：键列取 x 轴，长表的数值列取 y 轴。轴标题是这张图自己的内容，
  // translations 的两条只在轴没写标题时顶上——全局语言包里的「类别」不能盖掉作者写的轴名
  const keyLabel = prop('xAxis')?.title ?? translations.keyLabel
  const valueLabel = prop('yAxis')?.title ?? translations.valueLabel
  const labelled = keyLabel !== translations.keyLabel || valueLabel !== translations.valueLabel
  return refs.get('pipeline')({
    data: prop('data'),
    series: prop('series'),
    xAxis: prop('xAxis'),
    yAxis: prop('yAxis'),
    orientation: prop('orientation'),
    totals: prop('totals'),
    annotations: prop('annotations'),
    renderer: prop('renderer'),
    brush: prop('brush'),
    // 没开缩放时窗口不进管线：作者写了窗口也不裁轴
    zoom: prop('zoom') ?? 'none',
    window: context.get('window'),
    hiddenSeries: context.get('hiddenSeries'),
    size: context.get('size'),
    metrics: context.get('metrics'),
    measurer: refs.get('measurer'),
    measurerVersion: context.get('measurerVersion'),
    dataVersion: context.get('dataVersion'),
    locale: resolveLocale(prop('locale'), scope),
    translations: labelled ? axisLabelled(translations, keyLabel, valueLabel) : translations,
  })
}

/** 提示框汇报什么：缺省按系列推断，只有散点时 item（一个 x 上的点不成一列），否则 axis。 */
export function cartesianTrigger(trigger: CartesianTrigger | undefined, model: CartesianModel): CartesianTrigger {
  // 作者指定了就用作者的
  if (trigger)
    return trigger
  const { series } = model.spec
  return series.length > 0 && series.every(s => s.mark === 'scatter') ? 'item' : 'axis'
}

/** 按系列 id 取可见系列的派生值；隐藏的系列取不到。 */
function seriesOf(model: CartesianModel, id: string): CartesianSeriesValues | undefined {
  return model.derived.visible.find(s => s.spec.id === id)
}

/** 数据引用在系列里的位置；引用失效（系列隐藏、行没有值、数据换了）时为 −1。 */
export function cartesianPositionOf(model: CartesianModel, ref: ChartDatumRef | null): number {
  // 没有引用
  if (!ref)
    return -1
  const columns = model.columns?.data
  // 列式数据：交给列视图找位置
  if (columns)
    return columnsPositionOf(columns, columnsSeriesOf(columns, ref.seriesId), ref)
  return model.derived.keyOfRow.get(ref.seriesId)?.get(ref.index) ?? -1
}

/** 位置上的数据的 x 在 keys 里的位置：柱与折线就是位置本身。 */
function keyIndexAt(s: CartesianSeriesValues, position: number): number {
  return s.keyAt ? s.keyAt[position] ?? -1 : position
}

/** 数据引用的 x 在 keys 里的位置；引用失效时为 −1。 */
export function cartesianKeyIndexOf(model: CartesianModel, ref: ChartDatumRef | null): number {
  // 列式数据：共用的有序自变量上的位置就是下标；散点自己的 x 不在上面
  const columns = model.columns?.data
  // 列式数据：共用有序自变量上的位置就是键的下标；散点自己的 x 不在它上面，没有键下标
  if (columns) {
    const s = ref ? columnsSeriesOf(columns, ref.seriesId) : undefined
    return s && s.x === columns.key ? columnsPositionOf(columns, s, ref) : -1
  }
  const p = cartesianPositionOf(model, ref)
  const s = p < 0 || !ref ? undefined : seriesOf(model, ref.seriesId)
  return s ? keyIndexAt(s, p) : -1
}

/** 数据引用的自变量（键）；引用失效时为 null。 */
export function cartesianKeyOf(model: CartesianModel, ref: ChartDatumRef | null): ChartKey | null {
  const columns = model.columns?.data
  // 列式数据：位置换成共用自变量上的键
  if (columns) {
    const s = ref ? columnsSeriesOf(columns, ref.seriesId) : undefined
    const p = columnsPositionOf(columns, s, ref)
    return s && p >= 0 ? columnsKeyAt(columns, s, p) : null
  }
  const j = cartesianKeyIndexOf(model, ref)
  return j < 0 ? null : model.spec.keys[j]!
}

/** 数据在绘图区里的锚点；尚未测量或引用失效时为 null。 */
export function cartesianAnchorOf(model: CartesianModel, ref: ChartDatumRef | null): { x: number, y: number } | null {
  const p = cartesianPositionOf(model, ref)
  // 引用失效：没有锚点
  if (!ref || p < 0)
    return null
  const c = model.columns
  // 列式数据：按列布局算锚点
  if (c) {
    const s = columnsSeriesOf(c.data, ref.seriesId)
    return c.layout && s ? columnsAnchorAt(c.data, c.layout, s, p) : null
  }
  return model.scene?.anchors.get(ref.seriesId)?.[p] ?? null
}

/** 系列在某个键上的位置：柱与折线即键的位置，散点取这个 x 上的第一个点；没有时为 −1。 */
function positionAtKey(s: CartesianSeriesValues, keyIndex: number): number {
  return s.keyAt ? s.keyAt.indexOf(keyIndex) : keyIndex
}

/** 某个系列在某个位置上的数据引用；没有值时为 null。 */
export function cartesianRefAt(model: CartesianModel, seriesId: string, position: number): ChartDatumRef | null {
  const columns = model.columns?.data
  // 列式数据：这一位有值才给引用，index 是整列里的行号
  if (columns) {
    const c = columnsSeriesOf(columns, seriesId)
    return c && position >= 0 && position < columns.length && columnsHasAt(c, position) ? { seriesId, index: columns.start + position } : null
  }
  const s = seriesOf(model, seriesId)
  // 系列已隐藏、位置越界，或这一位没有值
  if (!s || position < 0 || s.values[position] == null)
    return null
  return { seriesId, index: s.rows[position]! }
}

/** 标记在场景里的键，也是写在 data-key 上的身份：系列 id 加上数据身份（散点是点的身份，其余是 x 的身份）。 */
function markKeyAt(model: CartesianModel, s: CartesianSeriesValues, position: number): string {
  return `${s.spec.id}:${s.pointIds?.[position] ?? cartesianDatumId(model.spec.keys[position]!)}`
}

/** 标记与焦点代理写在 data-key 上的身份。 */
export function cartesianMarkKey(model: CartesianModel, ref: ChartDatumRef): string | null {
  const columns = model.columns?.data
  // 列式数据：交给列视图生成标记键
  if (columns) {
    const c = columnsSeriesOf(columns, ref.seriesId)
    const at = columnsPositionOf(columns, c, ref)
    return c && at >= 0 ? columnsMarkKey(columns, c, at) : null
  }
  const p = cartesianPositionOf(model, ref)
  const s = seriesOf(model, ref.seriesId)
  return p < 0 || !s ? null : markKeyAt(model, s, p)
}

/** 第一个可见系列的第一个有值的数据：键盘首次进入时的落点。 */
export function cartesianFirstRef(model: CartesianModel): ChartDatumRef | null {
  // 列式数据：交给列视图
  if (model.columns)
    return columnsFirstRef(model.columns.data)
  // 逐个可见系列，找第一个有值的位置
  for (const s of model.derived.visible) {
    const p = s.values.findIndex(v => v != null)
    // 找到了就是落点
    if (p >= 0)
      return { seriesId: s.spec.id, index: s.rows[p]! }
  }
  return null
}

const firstVisible = new WeakMap<object, ChartDatumRef | null>()

/**
 * 自变量方向放大后，窗口里的第一个数据（第一个可见系列里锚点落在绘图区里的第一个）；没放大、还没测量或窗口里没有数据时为 null。
 * 按布局记忆：没有焦点时每次连接都要问它，百万点也只找一遍。
 */
function firstVisibleRef(model: CartesianModel): ChartDatumRef | null {
  const scene = model.scene
  // 没放大（窗口盖满整条自变量轴）或还没测量：没有「窗口里的第一个」
  if (!scene || isFullWindow(scene.layout.window.x))
    return null
  const owner = model.columns?.layout ?? scene
  const hit = firstVisible.get(owner)
  // 这份布局已经找过：用记下的结果（可能是 null）
  if (hit !== undefined)
    return hit
  const { plot } = scene.layout
  const vertical = model.spec.orientation === 'vertical'
  const lo = vertical ? plot.x : plot.y
  const hi = vertical ? plot.x + plot.width : plot.y + plot.height
  const along = (a: { x: number, y: number }): number => (vertical ? a.x : a.y)
  let ref: ChartDatumRef | null = null
  const c = model.columns
  // 列式数据：逐系列在露出的下标范围里找第一个锚点落进绘图区的行
  if (c?.layout) {
    const { data, layout } = c
    // 逐个系列
    for (const s of data.visible) {
      const sorted = s.x === data.key
      // 自变量有序的系列只从露出区间的起点往后扫
      for (let p = sorted ? Math.max(0, layout.from) : 0; p < data.length && !ref; p++) {
        const a = columnsAnchorAt(data, layout, s, p)
        // 锚点落在绘图区里（容差半个像素）：就是它
        if (a && along(a) >= lo - 0.5 && along(a) <= hi + 0.5)
          ref = { seriesId: s.spec.id, index: data.start + p }
        else if (a && sorted && along(a) > hi)
          // 有序时已越过绘图区的远端，后面的只会更靠外：不用再找
          break
      }
      // 已找到：不再看其余系列
      if (ref)
        break
    }
  }
  else if (!c) {
    // 对象数组：逐系列找第一个锚点落在绘图区里的位置
    for (const s of model.derived.visible) {
      const p = scene.anchors.get(s.spec.id)?.findIndex(a => a != null && along(a) >= lo - 0.5 && along(a) <= hi + 0.5) ?? -1
      // 该位置有值才算
      if (p >= 0 && s.values[p] != null) {
        ref = { seriesId: s.spec.id, index: s.rows[p]! }
        break
      }
    }
  }
  firstVisible.set(owner, ref)
  return ref
}

/** roving 锚点：锚点还有效就用它，否则退回第一个数据；放大后退回窗口里的第一个数据，Tab 进来不落在窗外。 */
export function cartesianAnchor(model: CartesianModel, focused: ChartDatumRef | null): ChartDatumRef | null {
  return cartesianPositionOf(model, focused) >= 0 ? focused : firstVisibleRef(model) ?? cartesianFirstRef(model)
}

/** 一个位置上的详情：键、数值与写成文字的值（区间、K 线、箱线各带自己的写法），散点带大小与按值着色的值。 */
function detailsOf(model: CartesianModel, s: CartesianSeriesValues, position: number): ChartDatumDetails {
  const key = model.spec.keys[keyIndexAt(s, position)]!
  const value = s.values[position] ?? null
  const row = s.rows[position]!
  const size = s.sizes?.[position]
  const color = s.colors?.[position]
  const anchor = model.scene?.anchors.get(s.spec.id)?.[position] ?? null
  const formatted: Record<string, string> = { key: model.formats.key(key), value: value == null ? '' : model.formats.value(value) }
  const values: Record<string, unknown> = { key, value }
  // 区间：写成「下 – 上」
  const low = s.lows?.[position]
  if (low != null && value != null) {
    values.low = low
    formatted.value = `${model.formats.value(low)} – ${model.formats.value(value)}`
  }
  // K 线：主值是收盘，写成文字时四个价一起写
  const ohlc = s.ohlc?.[position]
  if (ohlc) {
    Object.assign(values, ohlc)
    const text = { open: model.formats.value(ohlc.open), high: model.formats.value(ohlc.high), low: model.formats.value(ohlc.low), close: model.formats.value(ohlc.close) }
    formatted.value = model.translations.ohlcLabel(text)
  }
  // 箱线：主值是中位数，写成文字时五个数一起写
  const box = s.boxes?.[position]
  if (box) {
    Object.assign(values, { min: box.min, q1: box.q1, median: box.median, q3: box.q3, max: box.max, outliers: box.outliers })
    const f = model.formats.value
    formatted.value = model.translations.boxLabel({ min: f(box.min), q1: f(box.q1), median: f(box.median), q3: f(box.q3), max: f(box.max) })
  }
  // 气泡系列带大小
  if (size != null) {
    values.size = size
    formatted.size = model.formats.measure(size)
  }
  // 按值着色的系列带着色值
  if (color != null) {
    values.color = color
    formatted.color = model.formats.measure(color)
  }
  return {
    seriesId: s.spec.id,
    seriesName: s.spec.name,
    slot: s.spec.slot,
    tone: s.spec.tone,
    index: row,
    key,
    values,
    formatted,
    datum: model.spec.rows[row] ?? {},
    point: anchor ?? { x: 0, y: 0 },
  }
}

/**
 * 详情载荷。axis 模式下带上同一个键上的全部可见系列（按图例次序，缺失值的系列也列出、数值为空；
 * 散点取这个 x 上的第一个点，这个 x 上没有点的散点系列不列），提示框与联动据此显示；item 模式只报这一个。
 */
export function cartesianDetails(model: CartesianModel, ref: ChartDatumRef, trigger: CartesianTrigger): ChartDatumDetails | null {
  const c = model.columns
  // 列式数据：交给列视图
  if (c)
    return columnsDetails(c.data, c.layout, model.formats, model.translations, ref, trigger)
  const p = cartesianPositionOf(model, ref)
  const s = seriesOf(model, ref.seriesId)
  // 引用已失效：没有详情
  if (p < 0 || !s)
    return null
  const own = detailsOf(model, s, p)
  // item 模式只报这一个
  if (trigger === 'item')
    return own
  const j = keyIndexAt(s, p)
  const items = model.derived.visible.flatMap((v) => {
    // 这个系列就是它自己
    if (v === s)
      return [own]
    const at = positionAtKey(v, j)
    return at < 0 ? [] : [detailsOf(model, v, at)]
  })
  return { ...own, items }
}

/** 第一个在该键上有值的可见系列：联动（受控 activeKey）时的落点。 */
function refAtKey(model: CartesianModel, key: ChartKey): ChartDatumRef | null {
  // 列式数据：交给列视图
  if (model.columns)
    return columnsRefAtKey(model.columns.data, key)
  const id = cartesianKeyId(key)
  const j = id == null ? undefined : model.spec.keyIndex.get(id)
  // 键不在自变量轴上
  if (j == null)
    return null
  // 取第一个在这个键上有值的可见系列
  for (const s of model.derived.visible) {
    const ref = cartesianRefAt(model, s.spec.id, positionAtKey(s, j))
    // 找到了就是它
    if (ref)
      return ref
  }
  return null
}

export interface CartesianActive {
  readonly ref: ChartDatumRef
  /** pointer / keyboard 来自本图；linked 来自受控的 activeKey（联动的另一张图）。 */
  readonly source: 'pointer' | 'keyboard' | 'linked'
}

/** 激活的数据：指针压过键盘，二者都没有时退回受控的 activeKey；Escape 收起后都不取。 */
export function cartesianActive(model: CartesianModel, context: Pick<ChartBaseContext, 'hover' | 'focused' | 'focusWithin' | 'dismissed' | 'activeKey'>): CartesianActive | null {
  const source = chartActiveSource(context)
  // 指针悬停且悬停的数据仍存在：指针优先
  if (source === 'pointer' && context.hover && cartesianPositionOf(model, context.hover.ref) >= 0)
    return { ref: context.hover.ref, source }
  // 键盘聚焦且仍存在：其次
  if (source === 'keyboard' && context.focused && cartesianPositionOf(model, context.focused) >= 0)
    return { ref: context.focused, source }
  // 两者都没有、也没被 Escape 收起：落到受控的 activeKey（联动）
  if (source == null && !context.dismissed && context.activeKey != null) {
    const ref = refAtKey(model, context.activeKey)
    // 该键上有数据才算
    if (ref)
      return { ref, source: 'linked' }
  }
  return null
}

/**
 * 键盘导航：沿自变量方向走键（散点按点的次序走）、在同一个键上换系列；到头原地不动（返回 null）。缺失值跳过。
 * 换到散点系列时落在 x 最近的那个点上。
 */
export function cartesianNavTarget(model: CartesianModel, from: ChartDatumRef, intent: ChartNavIntent): ChartDatumRef | null {
  // 列式数据：交给列视图
  if (model.columns)
    return columnsNavTarget(model.columns.data, from, intent)
  const visible = model.derived.visible
  const at = visible.findIndex(s => s.spec.id === from.seriesId)
  const j = cartesianPositionOf(model, from)
  // 起点所在的系列或位置已失效：不导航
  if (at < 0 || j < 0)
    return null
  const s = visible[at]!
  const present = s.values.map((v, k) => (v == null ? -1 : k)).filter(k => k >= 0)
  const pos = present.indexOf(j)
  const step = (target: number): ChartDatumRef | null => (target === j ? null : cartesianRefAt(model, s.spec.id, target))
  // 按意图：沿自变量在有值的位置间走、翻页、到首尾，以及在同一个键上换系列
  switch (intent) {
    case 'next':
      return pos + 1 < present.length ? step(present[pos + 1]!) : null
    case 'prev':
      return pos > 0 ? step(present[pos - 1]!) : null
    case 'first':
      return step(present[0]!)
    case 'last':
      return step(present.at(-1)!)
    case 'page-next':
      return step(present[Math.min(present.length - 1, pos + chartPageSize(present.length))]!)
    case 'page-prev':
      return step(present[Math.max(0, pos - chartPageSize(present.length))]!)
    case 'series-next':
    case 'series-prev': {
      const dir = intent === 'series-next' ? 1 : -1
      const key = keyIndexAt(s, j)
      // 往前或往后找第一个在同一个键上有值的系列
      for (let k = at + dir; k >= 0 && k < visible.length; k += dir) {
        const other = visible[k]!
        const ref = cartesianRefAt(model, other.spec.id, other.keyAt ? nearestPosition(other, key) : key)
        // 找到了就落到它
        if (ref)
          return ref
      }
      return null
    }
    default:
      return null
  }
}

/** 散点系列里 x 离这个键最近的点；系列没有点时为 −1。 */
function nearestPosition(s: CartesianSeriesValues, keyIndex: number): number {
  let best = -1
  let distance = Number.POSITIVE_INFINITY
  s.keyAt!.forEach((k, p) => {
    const d = Math.abs(k - keyIndex)
    // 只看有值的点，取 x 离这个键最近的
    if (s.values[p] != null && d < distance) {
      best = p
      distance = d
    }
  })
  return best
}

const pickerCache = new WeakMap<object, ReturnType<typeof createPicker>>()

/**
 * 命中：指针在绘图区里的坐标换成数据引用。
 * axis 模式先按自变量方向找最近的键（类目轴落在哪条带、连续轴最近的点），再在这个键上取离指针最近的系列；
 * item 模式用引擎的拾取器，柱按柱本身外扩命中半径、折线按最近点，粗指针取 44px 命中区。
 */
export function cartesianHitTest(
  model: CartesianModel,
  x: number,
  y: number,
  trigger: CartesianTrigger,
  pointerType: string,
): { ref: ChartDatumRef, key: ChartKey } | null {
  const c = model.columns
  // 列式数据：交给列视图；还没有布局或栅格化时没有命中
  if (c)
    return c.layout && c.raster ? columnsHitTest(c.data, c.layout, c.raster, x, y, trigger, pointerType) : null
  const scene = model.scene
  // 还没有场景
  if (!scene)
    return null
  const { plot } = scene.layout
  const vertical = model.spec.orientation === 'vertical'
  // 指针在绘图区外：没有命中
  if (x < plot.x || x > plot.x + plot.width || y < plot.y || y > plot.y + plot.height)
    return null
  // item 模式：用拾取器按标记命中，拾取器按场景建一次
  if (trigger === 'item') {
    let picker = pickerCache.get(scene)
    // 首次建
    if (!picker) {
      picker = createPicker(scene.scene, { radius: scene.layout.metrics.hitMin / 2, coarseRadius: chartHitSize(scene.layout.metrics, 'touch') / 2, rectHit: 'mark', axis: vertical ? 'x' : 'y' })
      pickerCache.set(scene, picker)
    }
    const hit = picker.pick(x, y, { mode: 'item', pointerType })[0]
    const s = hit?.datum ? seriesOf(model, hit.datum.seriesId) : undefined
    // 没命中，或命中的系列已不存在
    if (!hit || !s)
      return null
    // 折线命中的是线上的点：点的键就是 x 的身份；柱与散点命中的是标记本身
    const p = hit.pointKey != null ? model.spec.keyIndex.get(hit.pointKey) ?? -1 : scene.info.get(hit.key)?.position ?? -1
    const ref = cartesianRefAt(model, s.spec.id, p)
    return ref ? { ref, key: model.spec.keys[keyIndexAt(s, p)]! } : null
  }
  const along = vertical ? x : y
  let best = -1
  let bestDistance = Number.POSITIVE_INFINITY
  scene.layout.keyCenters.forEach((center, j) => {
    const d = Math.abs(center - along)
    // axis 模式：先在自变量方向找离指针最近的键
    if (Number.isFinite(d) && d < bestDistance) {
      best = j
      bestDistance = d
    }
  })
  // 一个键都没找到
  if (best < 0)
    return null
  const across = vertical ? y : x
  let ref: ChartDatumRef | null = null
  let nearest = Number.POSITIVE_INFINITY
  // 再在这个键上取锚点离指针最近的系列
  for (const s of model.derived.visible) {
    const p = positionAtKey(s, best)
    const anchor = p < 0 ? null : scene.anchors.get(s.spec.id)?.[p]
    // 这个系列在该键上没有锚点（缺失值）
    if (!anchor)
      continue
    const d = Math.abs((vertical ? anchor.y : anchor.x) - across)
    // 离指针更近的系列胜出
    if (d < nearest) {
      nearest = d
      ref = { seriesId: s.spec.id, index: s.rows[p]! }
    }
  }
  return ref ? { ref, key: model.spec.keys[best]! } : null
}

const EMPTY_OVERLAY: CartesianOverlay = Object.freeze({ under: [], over: [] })

/**
 * 前景层：随激活、聚焦与刷选变化，不进场景、不参与记忆。
 * focus 为真时（键盘聚焦）焦点代理带 Tab 位并画焦点环；ring 为真时画焦点环（:focus-visible）。
 */
export function cartesianOverlay(
  model: CartesianModel,
  active: CartesianActive | null,
  trigger: CartesianTrigger,
  focused: { ref: ChartDatumRef, ring: boolean } | null,
  brush: PlotBox | null = null,
): CartesianOverlay {
  const c = model.columns
  if (c) {
    // 列式数据不刷选：只有准线、激活的点与焦点环
    return c.layout && (active || focused) ? columnsOverlay(c.data, c.layout, active, trigger, focused) : EMPTY_OVERLAY
  }
  const scene = model.scene
  // 没有场景，或没有要画的（无激活、无焦点、无刷选）
  if (!scene || (!active && !focused && !brush))
    return EMPTY_OVERLAY
  const { plot, metrics } = scene.layout
  const vertical = model.spec.orientation === 'vertical'
  const under: Mark[] = []
  const over: Mark[] = []
  const pointSize = Math.PI * (metrics.pointSize / 2) ** 2
  const lineSeries = new Set(model.derived.visible.filter(s => s.spec.mark === 'line').map(s => s.spec.id))
  const barOnly = model.derived.visible.every(s => s.spec.mark === 'bar')

  // 刷选框垫在最底下：框里的数据照常可读，边框标出范围
  if (brush)
    under.push({ kind: 'rect', key: 'brush', part: 'brush', ...brush })

  const activeKey = active ? cartesianKeyIndexOf(model, active.ref) : -1
  // axis 模式的准线：画在激活数据所在的键上
  if (activeKey >= 0 && trigger === 'axis') {
    const center = scene.layout.keyCenters[activeKey]!
    if (barOnly && scene.layout.bandwidth > 0) {
      // 柱图的准线是整条类目带：一条细线落在柱缝里看不出指的是哪一组
      const step = (scene.layout.keyScale as { step?: number }).step ?? scene.layout.bandwidth
      under.push(vertical
        ? { kind: 'rect', key: 'crosshair', part: 'crosshair', x: center - step / 2, y: plot.y, width: step, height: plot.height }
        : { kind: 'rect', key: 'crosshair', part: 'crosshair', x: plot.x, y: center - step / 2, width: plot.width, height: step })
    }
    else {
      const at = Math.round(center) + 0.5
      under.push({ kind: 'path', key: 'crosshair', part: 'crosshair', d: vertical ? `M${at},${plot.y}L${at},${plot.y + plot.height}` : `M${plot.x},${at}L${plot.x + plot.width},${at}` })
    }
  }

  // 激活的点：axis 模式每条折线在这个键上一个，item 模式只有命中的那一个
  const points = new Map<string, number>()
  // 激活的点：axis 模式每条折线在这个键上一个，item 模式只有命中的折线
  if (activeKey >= 0 && active) {
    // axis 模式：每条折线各一个
    if (trigger === 'axis') {
      // 逐条折线
      for (const id of lineSeries)
        points.set(id, activeKey)
    }
    else if (lineSeries.has(active.ref.seriesId)) {
      points.set(active.ref.seriesId, activeKey)
    }
  }
  // 折线的位置就是键的位置；散点的点本身可聚焦，不要焦点代理
  const focusKey = focused ? cartesianPositionOf(model, focused.ref) : -1
  // 键盘聚焦的是折线上的点：也要画出来（它是焦点代理）
  if (focused && focusKey >= 0 && lineSeries.has(focused.ref.seriesId))
    points.set(focused.ref.seriesId, focusKey)
  // 逐个点画成前景的小圆点
  for (const [id, j] of points) {
    const anchor = scene.anchors.get(id)?.[j]
    const s = model.derived.visible.find(v => v.spec.id === id)
    // 没有锚点或系列已隐藏：不画
    if (!anchor || !s)
      continue
    const paint = { ...(s.spec.slot != null ? { slot: s.spec.slot } : {}), ...(s.spec.tone != null ? { tone: s.spec.tone } : {}) }
    over.push({
      kind: 'symbol',
      key: `${id}:${cartesianDatumId(model.spec.keys[j]!)}`,
      part: 'point',
      x: anchor.x,
      y: anchor.y,
      size: pointSize,
      symbol: 'circle',
      datum: { seriesId: id, index: s.rows[j]! },
      paint,
      a11y: { label: '', focusable: focused != null && focusKey === j && focused.ref.seriesId === id },
    })
  }

  // 焦点环：画在标记外，隔一道表面间隙；形状随标记（柱是圆角矩形，点是圆）
  if (focused?.ring && focusKey >= 0) {
    const inset = metrics.gap + 1
    const key = cartesianMarkKey(model, focused.ref) ?? ''
    const bar = findMark(scene.scene.layers.data, key)
    if (bar?.kind === 'rect') {
      // 立在基线上的那一端不外扩：环越过基线会压到坐标轴与刻度标签
      const valueScale = scene.layout.valueScale
      const zero = valueScale.map(model.spec.valueScale === 'log' ? valueScale.domain[0]! : 0)
      const flush = (edge: number): boolean => zero != null && Math.abs(edge - zero) < 0.5
      const [lo, hi] = vertical ? [bar.y, bar.y + bar.height] : [bar.x, bar.x + bar.width]
      const from = flush(lo) ? lo : lo - inset
      const to = flush(hi) ? hi : hi + inset
      over.push(vertical
        ? { kind: 'rect', key: 'focus-ring', part: 'focus-ring', x: bar.x - inset, y: from, width: bar.width + inset * 2, height: to - from, cornerRadius: (bar.cornerRadius ?? 0) + inset, orientation: bar.orientation, baseline: bar.baseline }
        : { kind: 'rect', key: 'focus-ring', part: 'focus-ring', x: from, y: bar.y - inset, width: to - from, height: bar.height + inset * 2, cornerRadius: (bar.cornerRadius ?? 0) + inset, orientation: bar.orientation, baseline: bar.baseline })
    }
    else {
      // 散点的环按点本身的大小外扩：气泡大小不一
      const anchor = scene.anchors.get(focused.ref.seriesId)?.[focusKey]
      // 有锚点才画环
      if (anchor) {
        const own = bar?.kind === 'symbol' ? Math.sqrt(bar.size / Math.PI) : metrics.pointSize / 2
        const r = own + inset
        over.push({ kind: 'symbol', key: 'focus-ring', part: 'focus-ring', x: anchor.x, y: anchor.y, size: Math.PI * r * r, symbol: 'circle' })
      }
    }
  }
  return { under, over }
}

/** 绘图区里的一块矩形（px）。 */
interface PlotBox { readonly x: number, readonly y: number, readonly width: number, readonly height: number }

/** 自变量是不是类目轴（band 或 point）。 */
function isCategoryKeys(model: CartesianModel): boolean {
  return model.spec.keyScale === 'band' || model.spec.keyScale === 'point'
}

/** 类目轴上一个键的下标；不在数据里为 −1。 */
function keyIndexOfKey(model: CartesianModel, key: ChartKey): number {
  return model.spec.keys.findIndex(k => sameEnd(k, key))
}

/** 刷选范围在自变量方向上盖到的像素段（沿自变量轴，未排序前的两端）；没刷这个方向为 null。 */
function brushKeyPixels(model: CartesianModel, x: readonly [ChartKey, ChartKey]): [number, number] | null {
  const layout = model.scene!.layout
  if (isCategoryKeys(model)) {
    // 类目取首尾类目的整条带；窗外的类目夹到露出的那一段
    const a = keyIndexOfKey(model, x[0])
    const b = keyIndexOfKey(model, x[1])
    // 起止类目有一个不在轴上：这个方向没有范围
    if (a < 0 || b < 0)
      return null
    const [first, last] = layout.keyRange
    const lo = Math.max(Math.min(a, b), first)
    const hi = Math.min(Math.max(a, b), last)
    // 范围整个在露出的类目之外：没有范围
    if (lo > hi)
      return null
    const step = (layout.keyScale as { step?: number }).step ?? layout.bandwidth
    const c0 = layout.keyCenters[lo]!
    const c1 = layout.keyCenters[hi]!
    return [Math.min(c0, c1) - step / 2, Math.max(c0, c1) + step / 2]
  }
  const map = layout.keyScale.map as (v: unknown) => number | undefined
  const p0 = map(model.spec.keyScale === 'time' || model.spec.keyScale === 'utc' ? new Date(x[0].valueOf()) : x[0])
  const p1 = map(model.spec.keyScale === 'time' || model.spec.keyScale === 'utc' ? new Date(x[1].valueOf()) : x[1])
  return p0 == null || p1 == null || !Number.isFinite(p0) || !Number.isFinite(p1) ? null : [Math.min(p0, p1), Math.max(p0, p1)]
}

/**
 * 刷选范围画在绘图区里的矩形：没刷的方向铺满绘图区，类目取首尾类目的整条带，越出绘图区的部分夹掉；
 * 没有刷选或范围整个在窗外时为 null。
 */
export function cartesianBrushRect(model: CartesianModel, selection: CartesianBrushSelection | null): PlotBox | null {
  const scene = model.scene
  // 没有场景、是列式数据、没有刷选范围，或两个方向都没刷：没有矩形
  if (!scene || model.columns || !selection || (selection.x == null && selection.y == null))
    return null
  const { plot, valueScale } = scene.layout
  const vertical = model.spec.orientation === 'vertical'
  const keySpan = vertical ? [plot.x, plot.x + plot.width] : [plot.y, plot.y + plot.height]
  const valueSpan = vertical ? [plot.y, plot.y + plot.height] : [plot.x, plot.x + plot.width]
  let k: [number, number] = [keySpan[0]!, keySpan[1]!]
  let v: [number, number] = [valueSpan[0]!, valueSpan[1]!]
  // 刷了自变量方向：取范围盖到的像素段，夹到绘图区
  if (selection.x) {
    const pixels = brushKeyPixels(model, selection.x)
    // 算不出像素段：范围整个在窗外
    if (!pixels)
      return null
    k = [Math.max(k[0], pixels[0]), Math.min(k[1], pixels[1])]
  }
  // 刷了数值方向：取范围盖到的像素段，夹到绘图区
  if (selection.y) {
    const a = valueScale.map(selection.y[0])
    const b = valueScale.map(selection.y[1])
    // 算不出像素：不画
    if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b))
      return null
    v = [Math.max(v[0], Math.min(a, b)), Math.min(v[1], Math.max(a, b))]
  }
  // 夹完没有面积：范围整个在窗外
  if (k[1] <= k[0] || v[1] <= v[0])
    return null
  return vertical
    ? { x: k[0], y: v[0], width: k[1] - k[0], height: v[1] - v[0] }
    : { x: v[0], y: k[0], width: v[1] - v[0], height: k[1] - k[0] }
}

/**
 * 绘图区里拖出的一块矩形换成刷选范围（定义域里的值）：类目取中心落在框里的首尾类目，连续轴与数值轴按比例尺反算；
 * 只刷 dirs 里的方向，另一个方向为 null。自变量方向一个类目也没框到时为 null。
 */
export function cartesianBrushSelectionOf(
  model: CartesianModel,
  box: { readonly x0: number, readonly y0: number, readonly x1: number, readonly y1: number },
  dirs: { readonly x: boolean, readonly y: boolean },
): CartesianBrushSelection | null {
  const scene = model.scene
  // 没有场景或是列式数据：不支持刷选
  if (!scene || model.columns)
    return null
  const { plot, keyScale, valueScale, keyCenters } = scene.layout
  const vertical = model.spec.orientation === 'vertical'
  const clampX = (v: number): number => Math.min(plot.x + plot.width, Math.max(plot.x, v))
  const clampY = (v: number): number => Math.min(plot.y + plot.height, Math.max(plot.y, v))
  const xs = [clampX(box.x0), clampX(box.x1)].sort((a, b) => a - b) as [number, number]
  const ys = [clampY(box.y0), clampY(box.y1)].sort((a, b) => a - b) as [number, number]
  const [k0, k1] = vertical ? xs : ys
  const [v0, v1] = vertical ? ys : xs
  let x: CartesianBrushSelection['x'] = null
  // 刷自变量方向：类目取中心落在框里的首尾类目，连续轴按比例尺反算
  if (dirs.x) {
    // 类目轴
    if (isCategoryKeys(model)) {
      const inside = keyCenters.flatMap((c, j) => (Number.isFinite(c) && c >= k0 && c <= k1 ? [j] : []))
      // 一个类目也没框到：没有范围
      if (inside.length === 0)
        return null
      x = [model.spec.keys[Math.min(...inside)]!, model.spec.keys[Math.max(...inside)]!]
    }
    else {
      const invert = (keyScale as { invert: (px: number) => number | Date }).invert
      const ends = [invert(k0), invert(k1)].map(v => v.valueOf()).sort((a, b) => a - b)
      x = model.spec.keyScale === 'time' || model.spec.keyScale === 'utc' ? [new Date(ends[0]!), new Date(ends[1]!)] : [ends[0]!, ends[1]!]
    }
  }
  let y: CartesianBrushSelection['y'] = null
  // 刷数值方向：按比例尺反算
  if (dirs.y) {
    const ends = [valueScale.invert(v0), valueScale.invert(v1)].sort((a, b) => a - b)
    y = [ends[0]!, ends[1]!]
  }
  return { x, y }
}

/** 落在刷选范围里的可见数据的引用：锚点落在框里即算，按图例次序、再按位置排。 */
export function cartesianBrushedRefs(model: CartesianModel, selection: CartesianBrushSelection | null): ChartDatumRef[] {
  const scene = model.scene
  // 没有场景、是列式数据或没有刷选范围：没有被刷到的数据
  if (!scene || model.columns || !selection || (selection.x == null && selection.y == null))
    return []
  const vertical = model.spec.orientation === 'vertical'
  const category = isCategoryKeys(model)
  // 自变量按值判（窗外的数据也算），数值按锚点的像素判（堆叠、区间、K 线都以画出来的那一点为准）
  let keyIn: (j: number) => boolean = () => true
  // 自变量方向的判据：类目按序号区间，连续轴按键的值
  if (selection.x) {
    // 类目轴
    if (category) {
      const a = keyIndexOfKey(model, selection.x[0])
      const b = keyIndexOfKey(model, selection.x[1])
      // 起止类目有一个不在轴上：没有被刷到的数据
      if (a < 0 || b < 0)
        return []
      keyIn = j => j >= Math.min(a, b) && j <= Math.max(a, b)
    }
    else {
      const lo = Math.min(selection.x[0].valueOf() as number, selection.x[1].valueOf() as number)
      const hi = Math.max(selection.x[0].valueOf() as number, selection.x[1].valueOf() as number)
      keyIn = (j) => {
        const v = model.spec.keys[j]!.valueOf() as number
        return v >= lo && v <= hi
      }
    }
  }
  let valueIn: (at: { x: number, y: number }) => boolean = () => true
  // 数值方向的判据：锚点的像素落在范围里（容差半个像素）
  if (selection.y) {
    const a = scene.layout.valueScale.map(selection.y[0])
    const b = scene.layout.valueScale.map(selection.y[1])
    // 范围端点算不出像素：没有被刷到的数据
    if (a == null || b == null)
      return []
    const [lo, hi] = [Math.min(a, b), Math.max(a, b)]
    valueIn = (at) => {
      const px = vertical ? at.y : at.x
      return px >= lo - 0.5 && px <= hi + 0.5
    }
  }
  const out: ChartDatumRef[] = []
  // 逐个可见系列、逐个位置：有值、有锚点，键与数值都落在范围里才算
  for (const s of model.derived.visible) {
    const anchors = scene.anchors.get(s.spec.id)
    s.values.forEach((value, p) => {
      const at = anchors?.[p]
      // 有值、有锚点，且键与数值都在范围里
      if (value != null && at && keyIn(keyIndexAt(s, p)) && valueIn(at))
        out.push({ seriesId: s.spec.id, index: s.rows[p]! })
    })
  }
  return out
}

/** 落在刷选范围里的可见数据：报给 onBrushSelectionChange。 */
export function cartesianBrushedData(model: CartesianModel, selection: CartesianBrushSelection | null): ChartDatumDetails[] {
  return cartesianBrushedRefs(model, selection).flatMap((ref) => {
    const details = cartesianDetails(model, ref, 'item')
    return details ? [details] : []
  })
}

/** 缩放条缩略线最多取几个点：轨道只有几百像素宽，再多也画不出来。 */
const PREVIEW_POINTS = 240

const previews = new WeakMap<object, { extent: string, d: string | null }>()

/**
 * 缩放条轨道里的缩略线：第一个按键排的可见系列在整条自变量轴上的走势，写在 0–1 的单位框里
 * （横向是整条轴上的位置，纵向上下各留一成）；点多时降采样。没有这样的系列时为 null。
 */
export function cartesianZoomPreview(model: CartesianModel): string | null {
  const c = model.columns
  // 列式数据：缩略线按列视图算，按数据仓缓存
  if (c) {
    const hit = previews.get(c.data)
    // 已算过：用缓存
    if (hit)
      return hit.d
    const d = columnsZoomPreview(c.data)
    previews.set(c.data, { extent: '', d })
    return d
  }
  const layout = model.scene?.layout
  // 还没有布局：没有缩略线
  if (!layout)
    return null
  const extent = String(layout.keyExtent)
  const cached = previews.get(model.derived)
  // 同一批数据、同一个轴范围：用缓存
  if (cached && cached.extent === extent)
    return cached.d
  const keys = model.spec.keys
  const s = model.derived.visible.find(v => v.keyAt == null && v.spec.mark !== 'scatter')
  const values = s?.values ?? []
  const finite = values.filter((v): v is number => v != null && Number.isFinite(v))
  let d: string | null = null
  // 至少两个键、两个有限值才有走势可画
  if (s && keys.length > 1 && finite.length > 1) {
    const lo = Math.min(...finite)
    const span = Math.max(...finite) - lo
    const kind = model.spec.keyScale === 'log' ? 'log' : 'linear'
    // 键在整条轴上的位置 0–1
    const at = (j: number): number => {
      // 没有轴范围：按序号均分
      if (!layout.keyExtent)
        return (j + 0.5) / keys.length
      const v = keys[j]!.valueOf() as number
      return domainToWindow([v, v], layout.keyExtent, kind).start
    }
    const points = values.flatMap((v, j) => (v == null || !Number.isFinite(v) ? [] : [{ x: at(j), y: 0.9 - (span > 0 ? (v - lo) / span : 0.5) * 0.8 }]))
    const sampled = points.length > PREVIEW_POINTS ? lttb(points, PREVIEW_POINTS, p => p.x, p => p.y) : points
    d = `M${sampled.map(p => `${p.x.toFixed(4)},${p.y.toFixed(4)}`).join('L')}`
  }
  previews.set(model.derived, { extent, d })
  return d
}

/** 在标记树里按键找标记，分组递归进去；找不到为 null。 */
function findMark(marks: readonly Mark[], key: string): Mark | null {
  // 逐个标记
  for (const mark of marks) {
    // 键对上就是它
    if (mark.key === key)
      return mark
    // 分组：递归找
    if (mark.kind === 'group') {
      const hit = findMark(mark.children, key)
      // 子树里找到了
      if (hit)
        return hit
    }
  }
  return null
}

/** 数值之外的量：气泡大小与按值着色的值，各带名字，依次写出。 */
function extraMeasures(details: ChartDatumDetails, translations: CartesianChartTranslations): string[] {
  const out: string[] = []
  // 带大小的数据补上大小的值
  if (details.formatted.size != null)
    out.push(`${translations.sizeLabel} ${details.formatted.size}`)
  // 带着色值的数据补上颜色的值
  if (details.formatted.color != null)
    out.push(`${translations.colorLabel} ${details.formatted.color}`)
  return out
}

/**
 * 数据标记的可及名。缺省文案在气泡与按值着色的点上补上大小与颜色对应的值；
 * 作者整条替换了 datumLabel 时由作者自己从 formatted.size / formatted.color 取。
 */
export function cartesianDatumLabel(details: ChartDatumDetails, translations: CartesianChartTranslations): string {
  const label = translations.datumLabel(details)
  // 作者整条替换了 datumLabel：不再补，由作者自己取
  if (translations.datumLabel !== CARTESIAN_TRANSLATIONS.datumLabel)
    return label
  return [label, ...extraMeasures(details, translations)].join(', ')
}

const colorDomains = new WeakMap<object, readonly [number, number] | null>()

/** 按值着色的值域：全部可见的按值着色系列共用一把尺；没有按值着色为 null。 */
export function cartesianColorDomain(model: CartesianModel): readonly [number, number] | null {
  const columns = model.columns?.data
  // 对象数组：值域已由管线算好
  if (!columns)
    return model.domains.color
  let domain = colorDomains.get(columns)
  // 首次算，按列视图缓存
  if (domain === undefined) {
    domain = columnsColorDomain(columns)
    colorDomains.set(columns, domain)
  }
  return domain
}

/** 色阶图例：名字与两端的值；没有按值着色的系列时为 null。 */
export function cartesianLegendScale(model: CartesianModel, translations: CartesianChartTranslations): CartesianLegendScale | null {
  const domain = cartesianColorDomain(model)
  // 没有按值着色的系列：没有色阶
  if (!domain)
    return null
  return { name: translations.colorLabel, min: model.formats.measure(domain[0]), max: model.formats.measure(domain[1]) }
}

/** 提示框内容：头部是自变量，每个系列一行；缺失值写 missingValue。 */
export function cartesianTooltip(
  model: CartesianModel,
  details: ChartDatumDetails,
  translations: CartesianChartTranslations,
  order: CartesianTooltipOrder = 'series',
): CartesianTooltipModel {
  // 按数值排序只改提示框里的行序；缺失值排在最后。回调里的 items 仍按图例次序
  const value = (item: ChartDatumDetails): number | null => (typeof item.values.value === 'number' ? item.values.value : null)
  const rows = order === 'series'
    ? details.items ?? [details]
    : [...(details.items ?? [details])].sort((a, b) => {
        const [x, y] = [value(a), value(b)]
        // 缺失值排在最后；两个都有值才比较，升序或降序
        if (x == null || y == null)
          return x == null ? (y == null ? 0 : 1) : -1
        return order === 'descending' ? y - x : x - y
      })
  return {
    header: details.formatted.key ?? '',
    rows: rows.map((item) => {
      const spec = model.spec.series.find(s => s.id === item.seriesId)
      // 气泡的大小、按值着色的值跟在数值后面：同一个点的几个量，一行读完
      const extra = extraMeasures(item, translations).map(text => ` · ${text}`).join('')
      return {
        seriesId: item.seriesId,
        name: item.seriesName,
        value: item.values.value == null ? translations.missingValue : `${item.formatted.value ?? ''}${extra}`,
        slot: item.slot,
        tone: item.tone,
        mark: spec?.mark ?? 'bar',
        area: spec?.area ?? false,
        symbol: spec?.symbol ?? null,
        t: colorPosition(cartesianColorDomain(model), typeof item.values.color === 'number' ? item.values.color : null),
      }
    }),
  }
}

/** 数据层逐个成节点的标记超过它就改用画布：与单图 SVG 节点预算同一个数。 */
export const CARTESIAN_SVG_MARK_BUDGET = 3000

const nodeCounts = new WeakMap<object, number>()

/** 数据层要逐个生成的节点数：分组不算，折线与面积各算一条路径。 */
function dataNodeCount(marks: readonly Mark[]): number {
  let count = 0
  // 分组递归进去，其余每个标记算一个节点
  for (const mark of marks)
    count += mark.kind === 'group' ? dataNodeCount(mark.children) : 1
  return count
}

/** 解析渲染器：svg 与 canvas 原样；auto（缺省）在数据层逐个成节点的标记超过预算时用画布，还没测量时按 svg。 */
export function cartesianRenderer(renderer: CartesianRenderer | undefined, model: CartesianModel): 'svg' | 'canvas' {
  // 列式数据总是画在画布上（写 svg 是规格错误，由管线报出）
  if (model.columns)
    return 'canvas'
  if (renderer === 'svg' || renderer === 'canvas')
    return renderer
  const scene = model.scene
  // 还没测量：先按 svg
  if (!scene)
    return 'svg'
  let count = nodeCounts.get(scene)
  // 首次数：按场景缓存
  if (count === undefined) {
    count = dataNodeCount(scene.scene.layers.data)
    nodeCounts.set(scene, count)
  }
  return count > CARTESIAN_SVG_MARK_BUDGET ? 'canvas' : 'svg'
}

/** 没有可画的数据：规格合法、但每个可见系列都没有值。 */
export function cartesianIsEmpty(model: CartesianModel): boolean {
  const columns = model.columns?.data
  // 列式数据：每个可见系列都没有有限值才算空；对象数组：每个值都缺失才算空
  if (columns)
    return model.issues.length === 0 && columns.visible.every(s => s.extent.extent(0, columns.length) == null)
  return model.issues.length === 0 && model.derived.visible.every(s => s.values.every(v => v == null))
}

/** 拖出刷选框的最短距离（px）：更短的算点击，清掉刷选。 */
export const CARTESIAN_BRUSH_MIN_DRAG = 3

/** 正在拖的框换成范围：拖得太短（点一下）为 null。 */
export function cartesianBrushingSelection(
  model: CartesianModel,
  brushing: CartesianBrushing,
  dirs: { readonly x: boolean, readonly y: boolean },
): CartesianBrushSelection | null {
  return Math.hypot(brushing.to.x - brushing.from.x, brushing.to.y - brushing.from.y) < CARTESIAN_BRUSH_MIN_DRAG
    ? null
    : cartesianBrushSelectionOf(model, { x0: brushing.from.x, y0: brushing.from.y, x1: brushing.to.x, y1: brushing.to.y }, dirs)
}

const probeGroups = new WeakMap<object, readonly Mark[]>()

/**
 * 画布模式下绘图区里的系列分组：分组照常输出（可及名、色槽、淡出都在它上面），子标记换成样式探针。
 * 列式数据的场景里分组本来就只有探针。
 */
export function cartesianProbeGroups(model: CartesianModel): readonly Mark[] {
  const scene = model.scene
  // 还没有场景
  if (!scene)
    return []
  // 列式数据：场景里的分组本来就只有探针
  if (model.columns)
    return scene.scene.layers.data
  let groups = probeGroups.get(scene)
  // 首次建，按场景缓存
  if (!groups) {
    groups = scene.scene.layers.data.map(mark => (mark.kind === 'group' ? { ...mark, children: cartesianProbesOf(mark.children, mark.key) } : mark))
    probeGroups.set(scene, groups)
  }
  return groups
}

/** 自变量轴按什么缩放：类目轴与等距排列的列式数据按下标，连续轴按取整后的整条定义域。 */
export interface CartesianKeyDomain {
  /** 按下标：窗口取整到键，缩放条一步走一个键。 */
  readonly indexed: boolean
  /** 键的个数：类目数，或列式数据的行数。 */
  readonly count: number
  /** 第 j 个键。 */
  readonly keyAt: (j: number) => ChartKey
  readonly kind: 'linear' | 'log'
  /** 键是日期：窗口两端写 Date。 */
  readonly time: boolean
  /** 窗口一端的键落在第几个键上（按下标缩放时用）：不在数据里时取最近的那个；没有键为 −1。 */
  readonly indexOf: (key: ChartKey) => number
  /** 连续轴上键的两端（日期取时间值）；按下标缩放或没有键时为 null。 */
  readonly extent: readonly [number, number] | null
  /** 最后一个键：按下标是末位的那个，连续轴是最大的那个；没有键为 null。 */
  readonly last: ChartKey | null
}

const keyDomains = new WeakMap<object, CartesianKeyDomain>()

/** 自变量轴的概况（类目还是连续、个数、范围、末端键等），按数据缓存；窗口的缩放与跟随用它换算。 */
export function cartesianKeyDomain(model: CartesianModel): CartesianKeyDomain {
  const owner = model.columns?.data ?? model.spec
  let domain = keyDomains.get(owner)
  // 首次算，按数据缓存
  if (!domain) {
    const c = model.columns
    const { keys, keyScale } = model.spec
    // 列式数据：范围取有序键列的首末，再并上各系列自己的自变量范围
    if (c) {
      const key = c.data.key
      const n = c.data.length
      let extent: [number, number] | null = key && n > 0 ? [key[0]!, key[n - 1]!] : null
      // 逐个系列
      for (const s of c.data.visible) {
        const e = s.xExtent?.extent(0, n)
        // 范围有值才并
        if (e)
          extent = extent ? [Math.min(extent[0], e.min), Math.max(extent[1], e.max)] : [e.min, e.max]
      }
      domain = {
        indexed: c.spec.ordinal,
        count: n,
        keyAt: j => columnsKeyAt(c.data, null, j),
        kind: 'linear',
        time: c.spec.time,
        indexOf: k => (key && n > 0 ? nearestIndex(key, columnsKeyNumber(k)) : -1),
        extent: c.spec.ordinal ? null : extent,
        last: c.spec.ordinal ? (n > 0 ? columnsKeyAt(c.data, null, n - 1) : null) : extent && (c.spec.time ? new Date(extent[1]) : extent[1]),
      }
    }
    else {
      const indexed = keyScale === 'band' || keyScale === 'point'
      const numbers = indexed ? [] : keys.map(k => (k instanceof Date ? k.valueOf() : Number(k))).filter(Number.isFinite)
      domain = {
        indexed,
        count: keys.length,
        keyAt: j => keys[j]!,
        kind: keyScale === 'log' ? 'log' : 'linear',
        time: keyScale === 'time' || keyScale === 'utc',
        indexOf: (k) => {
          const i = keys.findIndex(key => sameEnd(key, k))
          return i >= 0 || keys.length === 0 ? i : keys.length - 1
        },
        extent: numbers.length > 0 ? [Math.min(...numbers), Math.max(...numbers)] : null,
        last: null,
      }
      // 类目轴的末端键是最后一个类目；连续轴的末端是范围上界（时间轴转成日期）
      if (indexed)
        domain = { ...domain, last: keys.at(-1) ?? null }
      else if (domain.extent)
        domain = { ...domain, last: domain.time ? new Date(domain.extent[1]) : domain.extent[1] }
    }
    keyDomains.set(owner, domain)
  }
  return domain
}

/**
 * 画布模式下聚焦的那个数据在 SVG 里的替身（焦点代理）与它所属的系列分组：同部件、同画法，叠在画布上同一处。
 * 折线没有逐点的标记（代理是前景里的点）、引用失效时为 null。
 */
export function cartesianProxyMark(model: CartesianModel, ref: ChartDatumRef): { mark: Mark, group: string } | null {
  const c = model.columns
  // 列式数据：交给列视图
  if (c)
    return c.layout ? columnsProxyMark(c.data, c.layout, ref) : null
  const key = cartesianMarkKey(model, ref)
  const scene = model.scene
  // 键找不到，或还没有场景
  if (key == null || !scene)
    return null
  // 逐个系列分组里找这个键的标记
  for (const group of scene.scene.layers.data) {
    // 不是系列分组
    if (group.kind !== 'group')
      continue
    const mark = group.children.find(child => child.key === key)
    // 折线与面积是整条路径，不是逐点标记：不当替身
    if (mark && mark.kind !== 'line' && mark.kind !== 'area')
      return { mark, group: group.key }
  }
  return null
}

/**
 * 标记的 data-key 换回数据引用：对象数组按场景的归属表；列式数据只有聚焦的那个数据有 SVG 替身，
 * 对上它的键即是。对不上时为 null。
 */
export function cartesianRefOfMark(model: CartesianModel, key: string, focused: ChartDatumRef | null): ChartDatumRef | null {
  // 列式数据：只有聚焦的那个数据有 SVG 替身，键对上它才算
  if (model.columns)
    return focused && cartesianMarkKey(model, focused) === key ? focused : null
  const info = model.scene?.info.get(key)
  const s = info && info.position >= 0 ? seriesOf(model, info.seriesId) : undefined
  return s ? { seriesId: s.spec.id, index: s.rows[info!.position]! } : null
}

/** 键的数值：日期取时间戳。 */
function keyValue(key: ChartKey): number {
  return key instanceof Date ? key.valueOf() : Number(key)
}

/**
 * 窗口右端是否贴着数据末端：按下标缩放时右端就是最后一个键，连续轴差不到半个平均键距。
 * 没放大（整条轴）、没有数据时也算在末端。
 */
export function cartesianWindowAtEnd(model: CartesianModel, window: CartesianWindow): boolean {
  const x = window.x
  const d = cartesianKeyDomain(model)
  // 没放大（整条轴）或没有数据：当作在末端
  if (!x || d.count === 0)
    return true
  // 类目轴：窗口右端的类目序号够到最后一个
  if (d.indexed)
    return Math.max(d.indexOf(x[0]), d.indexOf(x[1])) >= d.count - 1
  // 没有数值范围：当作在末端
  if (!d.extent)
    return true
  const [first, last] = d.extent
  const half = d.count > 1 ? (last - first) / (d.count - 1) / 2 : 0
  return Math.max(keyValue(x[0]), keyValue(x[1])) >= last - half
}

/**
 * 跟随：窗口右端移到数据末端、宽度不变——按下标缩放时按键的个数，连续轴按自变量的差。
 * reached 给了时只在窗口右端够到它（上一次数据的最后一个键）时才跟：没贴着末端的窗口不因数据变了而跳。
 * 没放大、没有数据或右端已经在末端（及更远）时为 null。
 */
export function cartesianFollowWindow(model: CartesianModel, window: CartesianWindow, reached?: ChartKey | null): CartesianWindow | null {
  const x = window.x
  const d = cartesianKeyDomain(model)
  // 没放大或没有数据：不跟随
  if (!x || d.count === 0)
    return null
  // 给了上一次的末键：只在窗口右端够到它时才跟
  if (reached !== undefined) {
    // 上一次没有数据：不跟
    if (reached == null)
      return null
    const end = d.indexed
      ? Math.max(d.indexOf(x[0]), d.indexOf(x[1])) >= d.indexOf(reached)
      : Math.max(keyValue(x[0]), keyValue(x[1])) >= keyValue(reached)
    // 窗口没贴着上次的末端：不因数据变了而跳
    if (!end)
      return null
  }
  // 类目轴：保持窗口里的类目个数，右端移到最后一个类目
  if (d.indexed) {
    const a = d.indexOf(x[0])
    const b = d.indexOf(x[1])
    const last = d.count - 1
    // 右端已在末端：不用动
    if (Math.max(a, b) >= last)
      return null
    return { ...window, x: [d.keyAt(Math.max(0, last - Math.abs(b - a))), d.keyAt(last)] }
  }
  // 没有数值范围：不跟随
  if (!d.extent)
    return null
  const end = d.extent[1]
  const lo = Math.min(keyValue(x[0]), keyValue(x[1]))
  const hi = Math.max(keyValue(x[0]), keyValue(x[1]))
  // 右端已在末端（或更远）：不用动
  if (hi >= end)
    return null
  const width = hi - lo
  return { ...window, x: d.time ? [new Date(end - width), new Date(end)] : [end - width, end] }
}
