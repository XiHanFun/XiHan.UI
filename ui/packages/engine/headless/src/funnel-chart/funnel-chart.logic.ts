/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 漏斗图的交互逻辑：取模型、阶段与数据引用的换算、详情载荷、激活来源、键盘导航、命中测试、焦点环与提示框内容。
// 只算值，不写属性：属性字典都在连接层。数据引用的 seriesId 是阶段名，index 是它在数据里的行。

import type { PropFn, Scope } from '@xihan-ui/core'
import type { ChartBaseContext, ChartDatumDetails, ChartDatumRef, ChartNavIntent } from '../shared/chart'
import type { FunnelModel, FunnelStage } from './funnel-chart.model'
import type { FunnelChartSchema, FunnelOverlay } from './funnel-chart.schema'
import type { FunnelChartTranslations, FunnelSummary, FunnelTooltipModel } from './funnel-chart.types'
import { resolveLocale } from '@xihan-ui/core'
import { FUNNEL_CHART_EN_US } from '../locale/en-US'
import { chartActiveSource, chartPageSize, resolveChartTranslations } from '../shared/chart'
import { funnelStageKey } from './funnel-chart.model'

/** 数据标记的缺省可及名，取自英文语言包。 */
export function defaultFunnelDatumLabel(details: ChartDatumDetails): string {
  return FUNNEL_CHART_EN_US.datumLabel(details)
}

/** 缺省摘要，取自英文语言包。 */
export function defaultFunnelSummary(model: FunnelSummary): string {
  return FUNNEL_CHART_EN_US.summary(model)
}

export const FUNNEL_TRANSLATIONS: FunnelChartTranslations = Object.freeze({ ...FUNNEL_CHART_EN_US })

const translationsCache = new WeakMap<object, FunnelChartTranslations>()

/** 合并作者给的文案；同一个覆盖对象只合并一次，管线的无障碍段才不会因为文案对象每次新建而重算。 */
export function funnelTranslations(overrides: Partial<FunnelChartTranslations> | undefined): FunnelChartTranslations {
  // 作者没给覆盖：直接用缺省文案
  if (!overrides)
    return FUNNEL_TRANSLATIONS
  let hit = translationsCache.get(overrides)
  // 这个覆盖对象还没合并过：合并后记下，下次直接取
  if (!hit) {
    hit = resolveChartTranslations(FUNNEL_TRANSLATIONS, overrides)
    translationsCache.set(overrides, hit)
  }
  return hit
}

/** 取模型要读的那几处：机器的参数与连接层的服务都满足它。 */
export interface FunnelModelSource {
  prop: PropFn<FunnelChartSchema>
  context: { get: <K extends keyof ChartBaseContext>(key: K) => ChartBaseContext[K] }
  refs: { get: <K extends keyof FunnelChartSchema['refs']>(key: K) => FunnelChartSchema['refs'][K] }
  scope: Scope
}

/** 跑一遍管线：各段按输入引用记忆，悬停与聚焦只是读缓存。 */
export function funnelModelOf(source: FunnelModelSource): FunnelModel {
  const { prop, context, refs, scope } = source
  return refs.get('pipeline')({
    data: prop('data'),
    nameField: prop('nameField'),
    valueField: prop('valueField'),
    shape: prop('shape'),
    align: prop('align'),
    direction: prop('direction'),
    conversion: prop('conversion'),
    labels: prop('labels'),
    format: prop('format'),
    hiddenSeries: context.get('hiddenSeries'),
    size: context.get('size'),
    metrics: context.get('metrics'),
    measurer: refs.get('measurer'),
    measurerVersion: context.get('measurerVersion'),
    locale: resolveLocale(prop('locale'), scope),
    translations: funnelTranslations(prop('translations')),
  })
}

/** 引用在可见阶段里的次序；隐藏或已不在数据里的阶段返回 −1。 */
export function funnelStageIndex(model: FunnelModel, ref: ChartDatumRef | null | undefined): number {
  // 没给引用：不在任何阶段上
  if (!ref)
    return -1
  return model.derived.visible.findIndex(s => s.spec.id === ref.seriesId)
}

/** 阶段 → 数据引用：序列名取阶段名，序号取它在原数据里的行。 */
function refOf(stage: FunnelStage): ChartDatumRef {
  return { seriesId: stage.spec.id, index: stage.spec.row }
}

/** 数据引用 → 标记键（焦点与 data-key）。 */
export function funnelMarkKey(model: FunnelModel, ref: ChartDatumRef): string | null {
  return funnelStageIndex(model, ref) >= 0 ? funnelStageKey(ref.seriesId) : null
}

/** 第一个可见阶段：Tab 首次进来落在它上面。 */
export function funnelFirstRef(model: FunnelModel): ChartDatumRef | null {
  const first = model.derived.visible[0]
  return first ? refOf(first) : null
}

/** 悬停、聚焦或点击到某个阶段时报告的内容：数值与两种转化率。 */
export function funnelDetails(model: FunnelModel, ref: ChartDatumRef): ChartDatumDetails | null {
  const at = funnelStageIndex(model, ref)
  // 阶段被隐藏或已不在数据里：没有可报告的内容
  if (at < 0)
    return null
  const stage = model.derived.visible[at]!
  const anchor = model.scene?.geometry.get(stage.spec.id)?.anchor ?? { x: 0, y: 0 }
  const formatted: Record<string, string> = { key: stage.spec.name, value: model.formats.value(stage.spec.value) }
  // 第一阶段没有相对上一阶段的转化率，有值才写入
  if (stage.previous != null)
    formatted.previous = model.formats.rate(stage.previous)
  // 相对第一阶段的转化率同理，有值才写入
  if (stage.first != null)
    formatted.first = model.formats.rate(stage.first)
  return {
    seriesId: stage.spec.id,
    seriesName: stage.spec.name,
    slot: null,
    tone: null,
    index: stage.spec.row,
    key: stage.spec.name,
    values: { value: stage.spec.value, previous: stage.previous, first: stage.first },
    formatted,
    datum: model.spec.data[stage.spec.row] ?? {},
    point: anchor,
  }
}

export interface FunnelActive {
  readonly ref: ChartDatumRef
  /** 联动过来的键不算本图的激活：不通知、不画焦点环。 */
  readonly source: 'pointer' | 'keyboard' | 'linked'
}

/** 激活的阶段：指针优先，其次键盘，都没有时看受控的 activeKey（另一张图联动过来的阶段名）。 */
export function funnelActive(model: FunnelModel, context: Pick<ChartBaseContext, 'hover' | 'focused' | 'focusWithin' | 'dismissed' | 'activeKey'>): FunnelActive | null {
  const source = chartActiveSource(context)
  // 指针悬停优先：悬停的阶段还在图里才算
  if (source === 'pointer' && context.hover && funnelStageIndex(model, context.hover.ref) >= 0)
    return { ref: context.hover.ref, source }
  // 其次是键盘焦点的阶段
  if (source === 'keyboard' && context.focused && funnelStageIndex(model, context.focused) >= 0)
    return { ref: context.focused, source }
  // 都没有时看外部联动：没被收起、给了 activeKey 才查
  if (source == null && !context.dismissed && context.activeKey != null) {
    const stage = model.derived.visible.find(s => s.spec.name === String(context.activeKey))
    // 按阶段名在可见阶段里找，找得到才算（来源记为 linked）
    if (stage)
      return { ref: refOf(stage), source: 'linked' }
  }
  return null
}

/**
 * 键盘导航：沿阶段的先后走。右键总是下一阶段、左键上一阶段；上下键按画面：
 * 漏斗往下排时下键是下一阶段，金字塔往上排时上键是下一阶段。到头原地不动（返回 null）。
 */
export function funnelNavTarget(model: FunnelModel, from: ChartDatumRef, intent: ChartNavIntent): ChartDatumRef | null {
  const visible = model.derived.visible
  const at = funnelStageIndex(model, from)
  // 起点不在可见阶段里（已隐藏）：没处可走
  if (at < 0)
    return null
  const page = chartPageSize(visible.length)
  const target = intent === 'next'
    ? at + 1
    : intent === 'prev'
      ? at - 1
      : intent === 'first'
        ? 0
        : intent === 'last'
          ? visible.length - 1
          : intent === 'page-next'
            ? Math.min(visible.length - 1, at + page)
            : intent === 'page-prev'
              ? Math.max(0, at - page)
              : at
  // 原地不动，或越过了两端：不移动
  if (target === at || target < 0 || target >= visible.length)
    return null
  return refOf(visible[target]!)
}

/** 指针命中：落在哪个阶段的那一行里就是哪个阶段，窄的阶段两侧的空白也算，指着那一行就能读。 */
export function funnelHitTest(model: FunnelModel, _x: number, y: number): ChartDatumRef | null {
  const scene = model.scene
  // 还没排好版：命中不了
  if (!scene)
    return null
  const gap = scene.layout.metrics.gap
  // 落在某个阶段那一行里（含上下各半个间隙）就命中它，只看纵向
  for (const g of scene.layout.stages) {
    // 阶段行的纵向范围：含上下各半个间隙
    if (y >= g.y - gap / 2 && y <= g.y + g.height + gap / 2)
      return refOf(g.stage)
  }
  return null
}

const EMPTY_OVERLAY: FunnelOverlay = Object.freeze({ over: [] })

/** 前景层：键盘聚焦时在阶段外画一圈焦点环，隔一道表面间隙；形状随阶段。 */
export function funnelOverlay(model: FunnelModel, focused: { ref: ChartDatumRef, ring: boolean } | null): FunnelOverlay {
  const scene = model.scene
  // 还没排好版，或不需要画焦点环（鼠标聚焦）：不画
  if (!scene || !focused?.ring)
    return EMPTY_OVERLAY
  const g = scene.geometry.get(focused.ref.seriesId)
  // 聚焦的阶段不在图里：不画
  if (!g)
    return EMPTY_OVERLAY
  const inset = scene.layout.metrics.gap + 1
  const [tl, tr, br, bl] = g.corners
  return {
    over: [{
      kind: 'line',
      key: 'focus-ring',
      part: 'focus-ring',
      curve: 'linearClosed',
      points: [
        { key: 'tl', x: tl.x - inset, y: tl.y - inset },
        { key: 'tr', x: tr.x + inset, y: tr.y - inset },
        { key: 'br', x: br.x + inset, y: br.y + inset },
        { key: 'bl', x: bl.x - inset, y: bl.y + inset },
      ],
    }],
  }
}

/** 提示框的内容：头部是阶段名，下面是数值与两种转化率（第一阶段只有数值）。 */
export function funnelTooltip(model: FunnelModel, active: FunnelActive | null, translations: FunnelChartTranslations): FunnelTooltipModel | null {
  // 没有激活的阶段：没有提示框
  if (!active)
    return null
  const at = funnelStageIndex(model, active.ref)
  // 激活的阶段已不在可见阶段里：没有提示框
  if (at < 0)
    return null
  const stage = model.derived.visible[at]!
  const rows: FunnelTooltipModel['rows'][number][] = [{ key: 'value', name: translations.valueLabel, value: model.formats.value(stage.spec.value) }]
  // 有相对上一阶段的转化率才加这一行
  if (stage.previous != null)
    rows.push({ key: 'previous', name: translations.previousLabel, value: model.formats.rate(stage.previous) })
  // 有相对第一阶段的转化率才加这一行
  if (stage.first != null)
    rows.push({ key: 'first', name: translations.firstLabel, value: model.formats.rate(stage.first) })
  return { header: stage.spec.name, rows }
}
