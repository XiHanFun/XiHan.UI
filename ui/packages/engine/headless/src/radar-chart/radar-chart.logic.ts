/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 雷达图的交互逻辑：取模型、数据引用的换算、详情载荷、激活来源、键盘导航、命中测试、前景层与提示框内容。
// 只算值，不写属性：属性字典都在连接层。数据引用的 index 是指标的下标，系列 id 是实体名。

import type { PropFn, Scope } from '@xihan-ui/core'
import type { Mark } from '@xihan-ui/viz'
import type { ChartBaseContext, ChartDatumDetails, ChartDatumRef, ChartNavIntent } from '../shared/chart'
import type { RadarModel, RadarSeriesSpec } from './radar-chart.model'
import type { RadarChartSchema, RadarOverlay } from './radar-chart.schema'
import type { RadarChartTranslations, RadarSummary, RadarTooltipModel } from './radar-chart.types'
import { resolveLocale } from '@xihan-ui/core'
import { RADAR_CHART_EN_US } from '../locale/en-US'
import { chartActiveSource, chartHitSize, resolveChartTranslations } from '../shared/chart'
import { radarPointKey } from './radar-chart.model'

/** 缺省摘要，取自英文语言包。 */
export function defaultRadarSummary(model: RadarSummary): string {
  return RADAR_CHART_EN_US.summary(model)
}

export const RADAR_TRANSLATIONS: RadarChartTranslations = Object.freeze({ ...RADAR_CHART_EN_US })

const translationsCache = new WeakMap<object, RadarChartTranslations>()

/** 合并作者给的文案；同一个覆盖对象只合并一次，管线的无障碍段才不会因为文案对象每次新建而重算。 */
export function radarTranslations(overrides: Partial<RadarChartTranslations> | undefined): RadarChartTranslations {
  // 没给覆盖文案：直接用缺省
  if (!overrides)
    return RADAR_TRANSLATIONS
  let hit = translationsCache.get(overrides)
  // 第一次见这个覆盖对象：合并并记下
  if (!hit) {
    hit = resolveChartTranslations(RADAR_TRANSLATIONS, overrides)
    translationsCache.set(overrides, hit)
  }
  return hit
}

/** 取模型要读的那几处：机器的参数与连接层的服务都满足它。 */
export interface RadarModelSource {
  prop: PropFn<RadarChartSchema>
  context: { get: <K extends keyof ChartBaseContext>(key: K) => ChartBaseContext[K] }
  refs: { get: <K extends keyof RadarChartSchema['refs']>(key: K) => RadarChartSchema['refs'][K] }
  scope: Scope
}

/** 跑一遍管线：各段按输入引用记忆，悬停与聚焦只是读缓存。 */
export function radarModelOf(source: RadarModelSource): RadarModel {
  const { prop, context, refs, scope } = source
  return refs.get('pipeline')({
    data: prop('data'),
    nameField: prop('nameField'),
    indicators: prop('indicators'),
    shape: prop('shape'),
    area: prop('area'),
    scale: prop('scale'),
    curve: prop('curve'),
    rings: prop('rings'),
    ringLabels: prop('ringLabels'),
    format: prop('format'),
    hiddenSeries: context.get('hiddenSeries'),
    size: context.get('size'),
    metrics: context.get('metrics'),
    measurer: refs.get('measurer'),
    measurerVersion: context.get('measurerVersion'),
    locale: resolveLocale(prop('locale'), scope),
    translations: radarTranslations(prop('translations')),
  })
}

/** 在可见系列里按 id 找系列；隐藏的系列找不到。 */
function seriesOf(model: RadarModel, id: string): RadarSeriesSpec | undefined {
  return model.derived.visible.find(s => s.id === id)
}

/** 引用是否还指着一个画出来的顶点：系列可见、指标在、值不缺。 */
export function radarHasDatum(model: RadarModel, ref: ChartDatumRef | null | undefined): ref is ChartDatumRef {
  // 没有引用
  if (!ref)
    return false
  const s = seriesOf(model, ref.seriesId)
  return s != null && ref.index >= 0 && ref.index < model.spec.indicators.length && s.values[ref.index] != null
}

/** 数据引用 → 标记键（焦点与 data-key）。 */
export function radarMarkKey(model: RadarModel, ref: ChartDatumRef): string | null {
  return radarHasDatum(model, ref) ? radarPointKey(ref.seriesId, model.spec.indicators[ref.index]!.key) : null
}

/** 第一个可见系列在第一个有值的指标上：Tab 首次进来落在它上面。 */
export function radarFirstRef(model: RadarModel): ChartDatumRef | null {
  // 按数据次序依次看每个可见系列
  for (const s of model.derived.visible) {
    const j = s.values.findIndex(v => v != null)
    // 这个系列至少有一个指标有值
    if (j >= 0)
      return { seriesId: s.id, index: j }
  }
  return null
}

/** 悬停、聚焦或点击到某个顶点时报告的内容：键是指标，值是这个实体在它上面的值。 */
export function radarDetails(model: RadarModel, ref: ChartDatumRef): ChartDatumDetails | null {
  // 引用已失效（系列隐藏、指标不在或值缺失）：没有可报告的内容
  if (!radarHasDatum(model, ref))
    return null
  const s = seriesOf(model, ref.seriesId)!
  const indicator = model.spec.indicators[ref.index]!
  const value = s.values[ref.index]!
  const point = model.scene?.layout.points.get(s.id)?.[ref.index] ?? { x: 0, y: 0 }
  return {
    seriesId: s.id,
    seriesName: s.name,
    slot: s.slot,
    tone: null,
    index: s.row,
    key: indicator.key,
    values: { key: indicator.key, value },
    formatted: { key: indicator.label, value: model.formats.value(value) },
    datum: model.spec.data[s.row] ?? {},
    point,
  }
}

export interface RadarActive {
  readonly ref: ChartDatumRef
  /** 联动过来的键不算本图的激活：不通知、不画焦点环。 */
  readonly source: 'pointer' | 'keyboard' | 'linked'
}

/** 激活的顶点：指针优先，其次键盘，都没有时看受控的 activeKey（另一张图联动过来的指标）。 */
export function radarActive(model: RadarModel, context: Pick<ChartBaseContext, 'hover' | 'focused' | 'focusWithin' | 'dismissed' | 'activeKey'>): RadarActive | null {
  const source = chartActiveSource(context)
  // 指针悬停且悬停的顶点还在
  if (source === 'pointer' && context.hover && radarHasDatum(model, context.hover.ref))
    return { ref: context.hover.ref, source }
  // 键盘聚焦且聚焦的顶点还在
  if (source === 'keyboard' && radarHasDatum(model, context.focused))
    return { ref: context.focused!, source }
  // 没有指针与键盘，也没被 Escape 收起：看受控的 activeKey 指向哪个指标
  if (source == null && !context.dismissed && context.activeKey != null) {
    const j = model.spec.indicators.findIndex(ind => ind.key === String(context.activeKey))
    const s = j < 0 ? undefined : model.derived.visible.find(v => v.values[j] != null)
    // 取第一个在该指标上有值的可见系列
    if (s)
      return { ref: { seriesId: s.id, index: j }, source: 'linked' }
  }
  return null
}

/**
 * 键盘导航：左右键沿顺时针在同一个实体的指标之间走，上下键在同一个指标上换实体；
 * 跳过缺失的值，到头原地不动（返回 null）。
 */
export function radarNavTarget(model: RadarModel, from: ChartDatumRef, intent: ChartNavIntent): ChartDatumRef | null {
  const s = seriesOf(model, from.seriesId)
  // 起点系列不在可见系列里：不动
  if (!s)
    return null
  const n = model.spec.indicators.length
  const defined = (series: RadarSeriesSpec, j: number): boolean => series.values[j] != null
  // 上下键：在同一个指标上换到相邻的、有值的系列
  if (intent === 'series-next' || intent === 'series-prev') {
    const visible = model.derived.visible
    const at = visible.indexOf(s)
    const step = intent === 'series-next' ? 1 : -1
    // 沿方向往后找，直到越过两端就是到头了
    for (let k = at + step; k >= 0 && k < visible.length; k += step) {
      // 在这个指标上缺值的系列跳过
      if (defined(visible[k]!, from.index))
        return { seriesId: visible[k]!.id, index: from.index }
    }
    return null
  }
  // 左右键、首尾、翻页：只在这个系列有值的指标之间走，次序是顺时针
  const order = Array.from({ length: n }, (_, j) => j).filter(j => defined(s, j))
  const at = order.indexOf(from.index)
  const target = intent === 'next'
    ? at + 1
    : intent === 'prev'
      ? at - 1
      : intent === 'first'
        ? 0
        : intent === 'last'
          ? order.length - 1
          : intent === 'page-next'
            ? order.length - 1
            : intent === 'page-prev' ? 0 : at
  // 没动，或越过了两端：到头原地不动
  if (target === at || target < 0 || target >= order.length)
    return null
  return { seriesId: s.id, index: order[target]! }
}

/**
 * 指针命中：先按角度落到最近的指标轴，再在这根轴上取离指针最近的顶点；
 * 指针在网格外一圈之外不算命中。
 */
export function radarHitTest(model: RadarModel, x: number, y: number, pointerType?: string): ChartDatumRef | null {
  const scene = model.scene
  // 还没量过尺寸：不命中
  if (!scene)
    return null
  const { cx, cy, radius, angles, metrics } = scene.layout
  const n = angles.length
  const r = Math.hypot(x - cx, y - cy)
  // 没有指标，或指针在网格外一圈（含命中余量）之外：不命中
  if (n === 0 || r > radius + chartHitSize(metrics, pointerType))
    return null
  // 角度 0 在 12 点、顺时针为正，与指标轴同一套
  const angle = (Math.atan2(x - cx, -(y - cy)) + 2 * Math.PI) % (2 * Math.PI)
  const j = Math.round(angle / ((2 * Math.PI) / n)) % n
  let best: ChartDatumRef | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  // 在这根轴上找离指针最近的有值顶点
  for (const s of model.derived.visible) {
    const p = scene.layout.points.get(s.id)?.[j]
    // 这个系列在该指标上缺值：跳过
    if (!p || s.values[j] == null)
      continue
    const d = Math.hypot(p.x - x, p.y - y)
    // 比目前最近的更近就换
    if (d < bestDistance) {
      bestDistance = d
      best = { seriesId: s.id, index: j }
    }
  }
  return best
}

const EMPTY_OVERLAY: RadarOverlay = Object.freeze({ under: [], over: [] })

/** 前景层：激活的指标那根轴加粗成准线；键盘聚焦时在顶点外画一圈焦点环，隔一道表面间隙。 */
export function radarOverlay(model: RadarModel, active: RadarActive | null, focused: { ref: ChartDatumRef, ring: boolean } | null): RadarOverlay {
  const scene = model.scene
  // 没有场景，或既没有激活也不需要画焦点环：没有前景可画
  if (!scene || (!active && !focused?.ring))
    return EMPTY_OVERLAY
  const { cx, cy, radius, angles, metrics, points } = scene.layout
  const under: Mark[] = []
  const over: Mark[] = []
  // 有激活的顶点：把它所在的那根轴加粗成准线
  if (active) {
    const angle = angles[active.ref.index]
    // 指标已不存在：不画
    if (angle != null) {
      under.push({
        kind: 'line',
        key: 'crosshair',
        part: 'crosshair',
        curve: 'linear',
        points: [{ key: 'center', x: cx, y: cy }, { key: 'end', x: cx + Math.sin(angle) * radius, y: cy - Math.cos(angle) * radius }],
      })
    }
  }
  // 键盘聚焦且要显示焦点环：在顶点外画一圈
  if (focused?.ring && radarHasDatum(model, focused.ref)) {
    const p = points.get(focused.ref.seriesId)?.[focused.ref.index]
    // 该系列在这根轴上有落点
    if (p) {
      const r = metrics.pointSize / 2 + metrics.gap + 1
      over.push({ kind: 'symbol', key: 'focus-ring', part: 'focus-ring', x: p.x, y: p.y, size: Math.PI * r * r, symbol: 'circle' })
    }
  }
  return { under, over }
}

/** 提示框的内容：头部是指标名，每个可见系列一行，没有值的写缺失值。 */
export function radarTooltip(model: RadarModel, active: RadarActive | null, translations: RadarChartTranslations): RadarTooltipModel | null {
  // 没有激活的顶点：没有提示框
  if (!active)
    return null
  const indicator = model.spec.indicators[active.ref.index]
  // 指标已不存在：没有提示框
  if (!indicator)
    return null
  return {
    header: indicator.label,
    rows: model.derived.visible.map(s => ({
      seriesId: s.id,
      name: s.name,
      value: s.values[active.ref.index] == null ? translations.missingValue : model.formats.value(s.values[active.ref.index]!),
      slot: s.slot,
    })),
  }
}
