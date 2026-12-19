/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 直角坐标图的注释几何：参考线、参考带、标出的点、平均线与趋势线；标签交给标签落位，与数据标签一起排。

import type { KeyedPoint, LineMark, Mark } from '@xihan-ui/viz'
import type { ChartKey, ChartLabelBox } from '../shared/chart'
import type { CartesianSeriesValues } from './cartesian-chart.derive'
import type { CartesianLayout } from './cartesian-chart.layout'
import type { CartesianAnnotationInfo, CartesianLabelValue, LabelAt, LabelCandidate } from './cartesian-chart.scene-types'
import { linearRegression, movingAverage } from '@xihan-ui/viz'
import { labelBox } from '../shared/chart'
import { isCategoryScale } from './cartesian-chart.layout'
import { cartesianDatumId, crisp } from './cartesian-chart.marks'
import { cartesianKeyId } from './cartesian-chart.normalize'

/** 注释的产物：垫在数据下的参考带、压在数据上的线与点、待落位的标签，以及每个标记归哪种注释。 */
interface CartesianAnnotationMarks {
  readonly back: Mark[]
  readonly front: Mark[]
  readonly labels: LabelCandidate[]
  readonly info: Map<string, CartesianAnnotationInfo>
}

/** 趋势线移动平均的缺省窗口。 */
const TREND_WINDOW = 3

/** 注释的标签排在数据标签之前落位：数据标签挤不下时让给注释。 */
const ANNOTATION_LABEL_PRIORITY = 4

/**
 * 注释的几何：参考线横跨（纵贯）绘图区，参考带铺满另一个方向；标出的点画一圈环；平均线是系列均值处的一条线；
 * 趋势线是最小二乘直线或移动平均折线。标签缺省写值，与数据标签一起按重要性落位，注释优先。
 * 指向隐藏系列、不在轴上的注释不画（后者由规格那一段报诊断）。
 */
export function cartesianAnnotations(
  layout: CartesianLayout,
  anchors: ReadonlyMap<string, readonly ({ x: number, y: number } | null)[]>,
): CartesianAnnotationMarks {
  const { domains, plot, metrics, formats, font, measurer, annotations, averageLabel } = layout
  const { spec, visible } = domains.derived
  const vertical = spec.orientation === 'vertical'
  const gap = metrics.labelGap
  const out: CartesianAnnotationMarks = { back: [], front: [], labels: [], info: new Map() }
  // 没有注释：直接交回空结果
  if (annotations.length === 0)
    return out
  const category = isCategoryScale(layout.keyScale)
  const time = spec.keyScale === 'time' || spec.keyScale === 'utc'
  const step = category ? ((layout.keyScale as { step?: number }).step ?? layout.bandwidth) : 0
  const [valueLo, valueHi] = [Math.min(...layout.valueScale.range), Math.max(...layout.valueScale.range)]
  const clampAcross = (v: number): number => Math.min(valueHi, Math.max(valueLo, v))

  // 数值轴上的一个值 → 像素；自变量轴上的一个键（或它的数值）→ 像素中心
  const valueAt = (v: unknown): number => {
    const n = v instanceof Date ? v.valueOf() : v
    return typeof n === 'number' && Number.isFinite(n) ? layout.valueScale.map(n) ?? Number.NaN : Number.NaN
  }
  /** 自变量轴上的一个键（或数值）→ 像素；不在轴上返回 NaN。 */
  const keyAt = (k: unknown): number => {
    // 类目轴按键找序号再取该类目的中心；找不到的键算不在轴上
    if (category) {
      const id = cartesianKeyId(k)
      const j = id == null ? undefined : spec.keyIndex.get(id)
      return j == null ? Number.NaN : layout.keyCenters[j]!
    }
    const n = k instanceof Date ? k.valueOf() : k
    // 连续轴上不是有限数值的键没有位置
    if (typeof n !== 'number' || !Number.isFinite(n))
      return Number.NaN
    return (layout.keyScale.map as (v: unknown) => number | undefined)(time ? new Date(n) : n) ?? Number.NaN
  }
  /** 一个位置在趋势计算里的横坐标：类目轴取键的序号，连续轴取键的数值。 */
  const trendX = (s: CartesianSeriesValues, p: number): number => {
    const j = s.keyAt ? s.keyAt[p]! : p
    // 类目轴上趋势的横坐标用序号，让点位均匀排布
    if (category)
      return j
    const key = spec.keys[j]!
    return key instanceof Date ? key.valueOf() : Number(key)
  }
  const trendAlong = (x: number): number => (category ? layout.keyCenters[Math.round(x)] ?? Number.NaN : keyAt(x))
  const pointOf = (along: number, across: number): { x: number, y: number } => (vertical ? { x: along, y: across } : { x: across, y: along })

  /** 标签：主落点越出视口（线或点贴着上沿、右沿）时改用备选落点，翻到线或点的另一侧。 */
  const label = (key: string, text: CartesianLabelValue, at: LabelAt, fallback?: LabelAt): void => {
    const shown = text.format(text.value)
    const width = measurer.measure(shown, font).width
    const boxOf = ([x, y, anchor, baseline]: LabelAt): ChartLabelBox => labelBox(x, y, width, font.lineHeight, anchor, baseline)
    const fits = (box: ChartLabelBox): boolean => box.x >= 0 && box.y >= 0 && box.x + box.width <= layout.size.width && box.y + box.height <= layout.size.height
    const chosen = fallback && !fits(boxOf(at)) ? fallback : at
    const [x, y, anchor, baseline] = chosen
    out.labels.push({
      mark: { kind: 'text', key, part: 'annotation-label', x, y, text: shown, anchor, baseline },
      box: boxOf(chosen),
      priority: ANNOTATION_LABEL_PRIORITY,
      placement: 'end',
      label: text,
    })
  }
  const fixed = (text: string): CartesianLabelValue => ({ value: 0, format: () => text })
  const twoPoints = (key: string, a: { x: number, y: number }, b: { x: number, y: number }): LineMark => ({
    kind: 'line',
    key,
    part: 'annotation',
    curve: 'linear',
    points: [{ key: 'a', ...a }, { key: 'b', ...b }],
  })
  /** 一条横跨（纵贯）绘图区的线：cross 为真时它沿自变量方向铺开（落在数值轴上的某个值处）。 */
  const spanLine = (key: string, at: number, onValueAxis: boolean): LineMark => {
    const horizontal = onValueAxis === vertical
    const c = crisp(at)
    return horizontal
      ? twoPoints(key, { x: plot.x, y: c }, { x: plot.x + plot.width, y: c })
      : twoPoints(key, { x: c, y: plot.y }, { x: c, y: plot.y + plot.height })
  }
  /** 线的标签：横线写在右端的上方（贴着上沿时写在下方），竖线写在上端的右侧（贴着右沿时写在左侧）。 */
  const spanLabelAt = (at: number, onValueAxis: boolean): [LabelAt, LabelAt] => (onValueAxis === vertical
    ? [[plot.x + plot.width - gap, at - gap, 'end', 'bottom'], [plot.x + plot.width - gap, at + gap, 'end', 'top']]
    : [[at + gap, plot.y + gap, 'start', 'top'], [at - gap, plot.y + gap, 'end', 'top']])

  annotations.forEach((a, index) => {
    const key = `annotation:${index}`
    const labelKey = `annotation-label:${index}`
    // 参考线：横跨绘图区的一条线，值落在轴外则不画；标签缺省写值
    if (a.kind === 'line') {
      const onValueAxis = a.axis === 'y'
      const at = onValueAxis ? valueAt(a.value) : keyAt(a.value)
      // 值映射不到轴上：不画
      if (!Number.isFinite(at))
        return
      out.front.push(spanLine(key, at, onValueAxis))
      out.info.set(key, { kind: 'line', seriesId: null })
      const n = a.value instanceof Date ? a.value.valueOf() : a.value
      const text: CartesianLabelValue = a.label != null
        ? fixed(a.label)
        : onValueAxis && typeof n === 'number'
          ? { value: n, format: formats.value }
          : fixed(formats.key(a.value))
      label(labelKey, text, ...spanLabelAt(at, onValueAxis))
      out.info.set(labelKey, { kind: 'line', seriesId: null })
      return
    }
    // 参考带：盖住 from 到 to 之间的整条带，超出绘图区的部分裁掉
    if (a.kind === 'band') {
      const onValueAxis = a.axis === 'y'
      let [from, to] = onValueAxis ? [valueAt(a.from), valueAt(a.to)] : [keyAt(a.from), keyAt(a.to)]
      // 任一端落在轴外：不画
      if (!Number.isFinite(from) || !Number.isFinite(to))
        return
      // 类目轴上的参考带盖满两端类目的整条带
      if (!onValueAxis && category) {
        const [lo, hi] = [Math.min(from, to), Math.max(from, to)]
        ;[from, to] = [lo - step / 2, hi + step / 2]
      }
      const lo = Math.min(from, to)
      const hi = Math.max(from, to)
      const horizontal = onValueAxis === vertical
      const rect = horizontal
        ? { x: plot.x, y: Math.max(plot.y, lo), width: plot.width, height: Math.max(0, Math.min(plot.y + plot.height, hi) - Math.max(plot.y, lo)) }
        : { x: Math.max(plot.x, lo), y: plot.y, width: Math.max(0, Math.min(plot.x + plot.width, hi) - Math.max(plot.x, lo)), height: plot.height }
      out.back.push({ kind: 'rect', key, part: 'annotation', ...rect })
      out.info.set(key, { kind: 'band', seriesId: null })
      const format = (v: unknown): string => (onValueAxis && typeof v === 'number' ? formats.value(v) : formats.key(v as ChartKey))
      const toNumber = (v: unknown): unknown => (v instanceof Date && onValueAxis ? v.valueOf() : v)
      label(labelKey, fixed(a.label ?? `${format(toNumber(a.from))} – ${format(toNumber(a.to))}`), [rect.x + gap, rect.y + gap, 'start', 'top'])
      out.info.set(labelKey, { kind: 'band', seriesId: null })
      return
    }
    const s = visible.find(v => v.spec.id === a.series)
    // 后面几种注释都针对某个系列：系列不存在（或被隐藏）就不画
    if (!s)
      return
    const seriesAnchors = anchors.get(s.spec.id) ?? []
    const present = s.values.map((v, p) => (v == null ? -1 : p)).filter(p => p >= 0)
    // 系列没有任何有值的点：没东西可标
    if (present.length === 0)
      return
    // 标出的点：按 at 选中一个位置，在其锚点上画一圈环并标出值
    if (a.kind === 'point') {
      let p = -1
      // last 取最后一个有值的点；max / min 取极值；否则按给定的自变量键找位置
      if (a.at === 'last') {
        p = present.at(-1)!
      }
      else if (a.at === 'max' || a.at === 'min') {
        const sign = a.at === 'max' ? 1 : -1
        p = present.reduce((best, q) => (sign * s.values[q]! > sign * s.values[best]! ? q : best), present[0]!)
      }
      else {
        const id = cartesianKeyId(a.at.x)
        const j = id == null ? undefined : spec.keyIndex.get(id)
        p = j == null ? -1 : s.keyAt ? s.keyAt.indexOf(j) : j
      }
      const anchor = p < 0 || s.values[p] == null ? null : seriesAnchors[p]
      // 选不到位置（键不在轴上、该处没有值或没有锚点）：不画
      if (!anchor)
        return
      const r = metrics.pointSize / 2 + metrics.gap * 2
      out.front.push({ kind: 'symbol', key, part: 'annotation', x: anchor.x, y: anchor.y, size: Math.PI * r * r, symbol: 'circle' })
      out.info.set(key, { kind: 'point', seriesId: s.spec.id })
      const value = s.values[p]!
      const text: CartesianLabelValue = a.label != null ? fixed(a.label) : { value, format: formats.value }
      label(
        labelKey,
        text,
        vertical ? [anchor.x, anchor.y - r - gap, 'middle', 'bottom'] : [anchor.x + r + gap, anchor.y, 'start', 'middle'],
        vertical ? [anchor.x, anchor.y + r + gap, 'middle', 'top'] : [anchor.x - r - gap, anchor.y, 'end', 'middle'],
      )
      out.info.set(labelKey, { kind: 'point', seriesId: s.spec.id })
      return
    }
    // 平均线：系列有值点的均值处横贯一条线
    if (a.kind === 'average') {
      let sum = 0
      // 只对有值的点求和
      for (const p of present)
        sum += s.values[p]!
      const mean = sum / present.length
      const at = valueAt(mean)
      // 均值在轴外：不画
      if (!Number.isFinite(at))
        return
      out.front.push(spanLine(key, at, true))
      out.info.set(key, { kind: 'average', seriesId: s.spec.id })
      const own = a.label
      label(labelKey, { value: mean, format: v => own ?? `${averageLabel} ${formats.value(v)}` }, ...spanLabelAt(at, true))
      out.info.set(labelKey, { kind: 'average', seriesId: s.spec.id })
      return
    }
    // 趋势线：最小二乘直线从最左画到最右；移动平均沿每个位置一个点，凑不满窗口的位置断开
    let line: LineMark | null = null
    // 趋势线：linear 取最小二乘直线，否则按窗口算移动平均折线
    if (a.method === 'linear') {
      const fit = linearRegression(present.map(p => ({ x: trendX(s, p), y: s.values[p]! })))
      // 点数不足以拟合直线：不画
      if (!fit)
        return
      const xs = present.map(p => trendX(s, p))
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
      const a0 = pointOf(trendAlong(x0), clampAcross(valueAt(fit.predict(x0))))
      const a1 = pointOf(trendAlong(x1), clampAcross(valueAt(fit.predict(x1))))
      // 端点换算失败：不画
      if (![a0.x, a0.y, a1.x, a1.y].every(Number.isFinite))
        return
      line = twoPoints(key, a0, a1)
    }
    else {
      const smooth = movingAverage(s.values, Math.max(1, Math.floor(a.window ?? TREND_WINDOW)))
      const points: KeyedPoint[] = s.values.map((_, p) => {
        const v = smooth[p]
        const at = pointOf(trendAlong(trendX(s, p)), v == null ? Number.NaN : valueAt(v))
        return { key: s.pointIds?.[p] ?? cartesianDatumId(spec.keys[p]!), x: at.x, y: at.y, defined: v != null && Number.isFinite(at.x) && Number.isFinite(at.y) }
      })
      line = { kind: 'line', key, part: 'annotation', curve: 'linear', points }
    }
    out.front.push(line)
    out.info.set(key, { kind: 'trend', seriesId: s.spec.id, method: a.method })
    const last = [...line.points].reverse().find(p => p.defined !== false)
    // 只有写了标签、且线上有定义的点时才标；标签放在趋势线的末端
    if (a.label != null && last)
      label(labelKey, fixed(a.label), vertical ? [last.x, last.y - gap, 'end', 'bottom'] : [last.x + gap, last.y, 'start', 'middle'])
    out.info.set(labelKey, { kind: 'trend', seriesId: s.spec.id })
  })
  return out
}
