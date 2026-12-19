/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  ChartDatumDetails,
  ChartKey,
  ChartMark,
  ChartRow,
  NumberFormatSpec,
  PieChartApi,
  PieChartSchema,
  PieChartTranslations,
  PieLabelContent,
  PieLabelDetails,
  PieLabels,
  PieSort,
  PieSweep,
  PieTooltipModel,
  PieVariant,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { renderChartA11y } from '../../runtime/chart-a11y'
import { providePieChart, usePieChartContext } from './context'
import { usePieChart } from './use-pie-chart'

type PieChartProps = PieChartSchema['props']

/** 默认插槽的载荷：自行摆放部件时用得上的状态与动作。 */
export type PieChartRootSlotProps = Pick<PieChartApi, 'legendItems' | 'active' | 'tooltip' | 'center' | 'empty' | 'hiddenSeries' | 'activeKey' | 'toggleSeries' | 'setFocusedDatum' | 'table'>

/** 提示框插槽的载荷：激活的扇区与缺省的内容模型。 */
export interface PieChartTooltipSlotProps {
  active: ChartDatumDetails | null
  tooltip: PieTooltipModel | null
}

/** 环形中心插槽的载荷：可见扇区的合计与说明文字，以及激活的扇区。 */
export interface PieChartCenterSlotProps {
  center: PieChartApi['center']
  active: ChartDatumDetails | null
}

/** 纹理定义：绘图区的第一个子节点，每种纹理一个 pattern、里面一条线。 */
function renderDefs(api: PieChartApi): VNode {
  return h('defs', api.getDefsProps(), api.patterns.map(pattern =>
    h('pattern', { ...api.getPatternProps(pattern), key: pattern.id }, [
      h('path', api.getPatternLineProps(pattern)),
    ])))
}

/** 一个场景标记画成 SVG 元素；文字标记带文字。 */
function renderMark(api: PieChartApi, mark: ChartMark): VNode {
  const props = { ...api.getMarkProps(mark), key: mark.key }
  // 分组标记：画成 g，递归画子标记
  if (mark.kind === 'group')
    return h('g', props, mark.children.map(child => renderMark(api, child)))
  // 文字标记：画成 text
  if (mark.kind === 'text')
    return h('text', props, mark.text)
  return h('path', props)
}

/** 缺省的提示框内容：头部是扇区名，下面是数值与占比；「其他」另列出被合并的各项。 */
function renderTooltipContent(api: PieChartApi): VNode[] {
  const tooltip = api.tooltip
  // 没有激活的扇区：不出提示框内容
  if (!tooltip)
    return []
  return [
    h('div', api.getTooltipHeaderProps(), tooltip.header),
    ...tooltip.rows.map(row => h('div', { ...api.getTooltipRowProps(row), key: row.key }, [
      h('span', api.getTooltipSwatchProps(row)),
      h('span', api.getTooltipValueProps(row), row.value),
      h('span', api.getTooltipNameProps(row), row.name),
    ])),
  ]
}

/** 标题：图表的可及名来源。 */
export const XhPieChartCaption = defineComponent({
  name: 'XhPieChartCaption',
  // 标题部件
  setup(_, { slots }) {
    const ctx = usePieChartContext()
    return () => h('figcaption', ctx.api.value.getCaptionProps(), slots.default?.())
  },
})

/** 图例：项由组件按扇区生成；只有一个扇区时整条收起。 */
export const XhPieChartLegend = defineComponent({
  name: 'XhPieChartLegend',
  // 图例部件：每个扇区一个按钮，带色标与名字
  setup() {
    const ctx = usePieChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getLegendProps(), api.legendItems.map(item =>
        h('button', { ...api.getLegendItemProps(item), key: item.id }, [
          h('span', api.getLegendSwatchProps(item)),
          h('span', api.getLegendLabelProps(item), item.name),
        ])))
    }
  },
})

/** 视口：尺寸观测的宿主，块尺寸由组件槽决定。 */
export const XhPieChartViewport = defineComponent({
  name: 'XhPieChartViewport',
  // 视口部件：登记视口引用，机器据此观测尺寸
  setup(_, { slots }) {
    const ctx = usePieChartContext()
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: (el: unknown) => { ctx.viewportRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/** 绘图区：扇区在下，引导线与标签在上，焦点环最上。 */
export const XhPieChartPlot = defineComponent({
  name: 'XhPieChartPlot',
  // 绘图区：先画纹理定义，再按数据层、前景层、叠加层的次序画标记
  setup() {
    const ctx = usePieChartContext()
    return () => {
      const api = ctx.api.value
      const marks = [...api.scene.layers.data, ...api.scene.layers.front, ...api.overlay.over]
      return h('svg', api.getPlotProps(), [renderDefs(api), ...marks.map(mark => renderMark(api, mark))])
    }
  },
})

/** 环形中心：缺省显示可见扇区的合计，作用域插槽可替换。 */
export const XhPieChartCenter = defineComponent({
  name: 'XhPieChartCenter',
  slots: Object as SlotsType<{
    default?: (props: PieChartCenterSlotProps) => VNode[]
  }>,
  // 环形中心部件：有插槽按插槽，没有就写合计 / 当前扇区的占比与名字
  setup(_, { slots }) {
    const ctx = usePieChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getCenterProps(), slots.default
        ? slots.default({ center: api.center, active: api.active })
        : [
            h('span', api.getCenterValueProps(), api.center.value),
            h('span', api.getCenterLabelProps(), api.center.label),
          ])
    }
  },
})

/** 提示框：缺省内容按激活的扇区生成，作用域插槽可替换。 */
export const XhPieChartTooltip = defineComponent({
  name: 'XhPieChartTooltip',
  slots: Object as SlotsType<{
    default?: (props: PieChartTooltipSlotProps) => VNode[]
  }>,
  // 提示框部件：有插槽按插槽，没有就写缺省内容
  setup(_, { slots }) {
    const ctx = usePieChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getTooltipProps(), slots.default
        ? slots.default({ active: api.active, tooltip: api.tooltip })
        : renderTooltipContent(api))
    }
  },
})

/** 空态：没有可画的扇区时显示，缺省文字取文案。 */
export const XhPieChartEmpty = defineComponent({
  name: 'XhPieChartEmpty',
  // 空态部件：有插槽按插槽，没有就写空态文案
  setup(_, { slots }) {
    const ctx = usePieChartContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.() ?? ctx.api.value.emptyText)
  },
})

/** 根：铺开缺省结构或交给默认插槽，并在末尾追加摘要与数据表。 */
export const XhPieChartRoot = defineComponent({
  name: 'XhPieChartRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    data: { type: Array as PropType<readonly ChartRow[]> },
    nameField: { type: String },
    valueField: { type: String },
    variant: { type: String as PropType<PieVariant> },
    rose: { type: Boolean, default: undefined },
    sweep: { type: String as PropType<PieSweep> },
    sort: { type: String as PropType<PieSort> },
    maxSlices: { type: Number },
    labels: { type: String as PropType<PieLabels> },
    /** 扇区标签写什么：内建写法之一，或自己拼的函数。 */
    labelContent: { type: [String, Function] as PropType<PieLabelContent | ((details: PieLabelDetails) => string)> },
    format: { type: [Object, Function] as PropType<NumberFormatSpec | ((value: number) => string)> },
    hiddenSeries: { type: Array as PropType<string[]> },
    defaultHiddenSeries: { type: Array as PropType<string[]> },
    activeKey: { type: [String, Number, Date, null] as PropType<ChartKey | null> },
    loading: { type: Boolean, default: undefined },
    animated: { type: Boolean, default: undefined },
    locale: { type: String },
    translations: { type: Object as PropType<Partial<PieChartTranslations>> },
  },
  // hidden-series-change / active-key-change 携带 details；update:* 携带裸值，支持 v-model
  emits: {
    'hidden-series-change': (_details: PayloadOf<PieChartProps, 'onHiddenSeriesChange'>) => true,
    'update:hiddenSeries': (_hidden: PayloadOf<PieChartProps, 'onHiddenSeriesChange'>['hiddenSeries']) => true,
    'active-key-change': (_details: PayloadOf<PieChartProps, 'onActiveKeyChange'>) => true,
    'update:activeKey': (_key: PayloadOf<PieChartProps, 'onActiveKeyChange'>['activeKey']) => true,
    'datum-active': (_details: PayloadOf<PieChartProps, 'onDatumActive'>) => true,
    'datum-press': (_details: PayloadOf<PieChartProps, 'onDatumPress'>) => true,
  },
  slots: Object as SlotsType<{
    /** 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区、环形中心与空态）、提示框。 */
    default?: (props: PieChartRootSlotProps) => VNode[]
    /** 缺省结构里的标题内容。 */
    caption?: () => VNode[]
    /** 缺省结构里的环形中心内容。 */
    center?: (props: PieChartCenterSlotProps) => VNode[]
    /** 缺省结构里的提示框内容。 */
    tooltip?: (props: PieChartTooltipSlotProps) => VNode[]
    /** 缺省结构里的空态内容。 */
    empty?: () => VNode[]
  }>,
  // setup 按顺序：把机器的变更回调转成事件与 update:* 两路，建机器并注入子部件，最后渲染 figure：有默认插槽按插槽，没有就铺缺省结构，末尾追加给读屏的摘要与数据表
  setup(props, { slots, emit }) {
    const ctx = usePieChart(withXhConfig('pie-chart', props) as PieChartProps, {
      onHiddenSeriesChange: (details) => {
        emit('hidden-series-change', details)
        emit('update:hiddenSeries', details.hiddenSeries)
      },
      onActiveKeyChange: (details) => {
        emit('active-key-change', details)
        emit('update:activeKey', details.activeKey)
      },
      onDatumActive: details => emit('datum-active', details),
      onDatumPress: details => emit('datum-press', details),
    })
    providePieChart(ctx)
    return () => {
      const api = ctx.api.value
      const content = slots.default
        ? slots.default({
            legendItems: api.legendItems,
            active: api.active,
            tooltip: api.tooltip,
            center: api.center,
            empty: api.empty,
            table: api.table,
            hiddenSeries: api.hiddenSeries,
            activeKey: api.activeKey,
            toggleSeries: api.toggleSeries,
            setFocusedDatum: api.setFocusedDatum,
          })
        : [
            ...(slots.caption ? [h(XhPieChartCaption, null, () => slots.caption?.())] : []),
            h(XhPieChartLegend),
            // 环形中心与空态放进视口：叠在绘图区上，标题与图例不被盖住
            h(XhPieChartViewport, null, () => [
              h(XhPieChartPlot),
              h(XhPieChartCenter, null, slots.center ? { default: slots.center } : undefined),
              h(XhPieChartEmpty, null, slots.empty ? () => slots.empty?.() : undefined),
            ]),
            h(XhPieChartTooltip, null, slots.tooltip ? { default: slots.tooltip } : undefined),
          ]
      return h('figure', {
        ...api.getRootProps(),
        ref: (el: unknown) => { ctx.rootRef.value = el as HTMLElement },
      }, [...content, ...renderChartA11y(api)])
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhPieChartCaptionProps = PropsOf<typeof XhPieChartCaption>
export type XhPieChartCenterProps = PropsOf<typeof XhPieChartCenter>
export type XhPieChartEmptyProps = PropsOf<typeof XhPieChartEmpty>
export type XhPieChartLegendProps = PropsOf<typeof XhPieChartLegend>
export type XhPieChartPlotProps = PropsOf<typeof XhPieChartPlot>
export type XhPieChartRootProps = PropsOf<typeof XhPieChartRoot>
export type XhPieChartTooltipProps = PropsOf<typeof XhPieChartTooltip>
export type XhPieChartViewportProps = PropsOf<typeof XhPieChartViewport>
