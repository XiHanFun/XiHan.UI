/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  CartesianAnnotation,
  CartesianAxis,
  CartesianBrush,
  CartesianBrushSelection,
  CartesianChartApi,
  CartesianChartSchema,
  CartesianChartTranslations,
  CartesianOrientation,
  CartesianRenderer,
  CartesianSeries,
  CartesianTooltipModel,
  CartesianTooltipOrder,
  CartesianTrigger,
  CartesianWindow,
  CartesianZoom,
  ChartDatumDetails,
  ChartKey,
  ChartMark,
  ChartPalette,
  ChartRow,
  ColumnSource,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { renderChartA11y } from '../../runtime/chart-a11y'
import { provideCartesianChart, useCartesianChartContext } from './context'
import { useCartesianChart } from './use-cartesian-chart'

type CartesianChartProps = CartesianChartSchema['props']

/** 默认插槽的载荷：自行摆放部件时用得上的状态与动作。 */
export type CartesianChartRootSlotProps = Pick<CartesianChartApi, 'legendItems' | 'active' | 'tooltip' | 'empty' | 'hiddenSeries' | 'activeKey' | 'toggleSeries' | 'setFocusedDatum' | 'table'>

/** 提示框插槽的载荷：激活的数据（axis 模式带 items）与缺省的内容模型。 */
export interface CartesianChartTooltipSlotProps {
  active: ChartDatumDetails | null
  tooltip: CartesianTooltipModel | null
}

/** 纹理定义：绘图区的第一个子节点，每种纹理一个 pattern、里面一条线。 */
function renderDefs(api: CartesianChartApi): VNode {
  return h('defs', api.getDefsProps(), [
    ...api.patterns.map(pattern =>
      h('pattern', { ...api.getPatternProps(pattern), key: pattern.id }, [
        h('path', api.getPatternLineProps(pattern)),
      ])),
    // 缩放后的裁剪区：窗外的系列与注释按它裁掉
    ...(api.clip ? [h('clipPath', { ...api.getClipPathProps(), key: 'clip' }, [h('rect', api.getClipRectProps())])] : []),
  ])
}

/** 一个场景标记画成 SVG 元素；分组递归画子标记，文字标记带文字。 */
function renderMark(api: CartesianChartApi, mark: ChartMark): VNode {
  const props = { ...api.getMarkProps(mark), key: mark.key }
  // 分组标记：递归画出子标记
  if (mark.kind === 'group')
    return h('g', props, mark.children.map(child => renderMark(api, child)))
  // 文字标记写出文字；其余几何标记（线、面、矩形、符号）统一画成 path
  if (mark.kind === 'text')
    return h('text', props, mark.text)
  return h('path', props)
}

/** 缺省的提示框内容：头部是自变量，每个系列一行（色标、数值、系列名）。 */
function renderTooltipContent(api: CartesianChartApi): VNode[] {
  const tooltip = api.tooltip
  // 还没有激活的数据：不显示提示内容
  if (!tooltip)
    return []
  return [
    h('div', api.getTooltipHeaderProps(), tooltip.header),
    ...tooltip.rows.map(row => h('div', { ...api.getTooltipRowProps(row), key: row.seriesId }, [
      h('span', api.getTooltipSwatchProps(row)),
      h('span', api.getTooltipValueProps(row), row.value),
      h('span', api.getTooltipNameProps(row), row.name),
    ])),
  ]
}

/** 标题：图表的可及名来源。 */
export const XhCartesianChartCaption = defineComponent({
  name: 'XhCartesianChartCaption',
  // 取图表上下文，渲染标题 figcaption
  setup(_, { slots }) {
    const ctx = useCartesianChartContext()
    return () => h('figcaption', ctx.api.value.getCaptionProps(), slots.default?.())
  },
})

/** 色阶图例：按值着色时跟在图例项后面；没有按值着色时整块收起，节点常在。 */
function renderLegendScale(api: CartesianChartApi): VNode {
  const scale = api.legendScale
  return h('div', { ...api.getLegendScaleProps(), key: 'legend-scale' }, scale
    ? [
        h('span', api.getLegendScaleNameProps(), scale.name),
        h('span', api.getLegendScaleValueProps('min'), scale.min),
        h('span', api.getLegendScaleBarProps()),
        h('span', api.getLegendScaleValueProps('max'), scale.max),
      ]
    : [])
}

/** 图例：项由组件按系列生成；只有一个系列时整条收起。 */
export const XhCartesianChartLegend = defineComponent({
  name: 'XhCartesianChartLegend',
  // 取图表上下文；每次渲染按当前系列生成图例项，末尾附色阶
  setup() {
    const ctx = useCartesianChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getLegendProps(), [
        ...api.legendItems.map(item =>
          h('button', { ...api.getLegendItemProps(item), key: item.id }, [
            h('span', api.getLegendSwatchProps(item)),
            h('span', api.getLegendLabelProps(item), item.name),
          ])),
        renderLegendScale(api),
      ])
    }
  },
})

/** 视口：尺寸观测的宿主，块尺寸由组件槽决定、含坐标轴带。 */
export const XhCartesianChartViewport = defineComponent({
  name: 'XhCartesianChartViewport',
  // 取图表上下文；视口节点登记进上下文，供机器观测尺寸
  setup(_, { slots }) {
    const ctx = useCartesianChartContext()
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: (el: unknown) => { ctx.viewportRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

/**
 * 绘图区：按场景生成网格、坐标轴、系列与前景层，层序由连接层分好。
 * 数据层画在画布上时前面再垫一层 svg（网格、坐标轴、参考带、准线）与画布；绘图区始终以同一个 key 在最后，
 * 渲染器切换时它不重建，焦点不丢。
 */
export const XhCartesianChartPlot = defineComponent({
  name: 'XhCartesianChartPlot',
  // 绘图区按渲染器分两种：svg 只有一层绘图区，画布模式前面再垫上垫层 svg 与画布
  setup() {
    const ctx = useCartesianChartContext()
    const bindCanvas = (el: unknown): void => {
      ctx.canvasRef.value = el as HTMLCanvasElement | null
    }
    return () => {
      const api = ctx.api.value
      const plot = h('svg', { ...api.getPlotProps(), key: 'plot' }, [renderDefs(api), ...api.layers.plot.map(mark => renderMark(api, mark))])
      // 数据层画在 svg 上：只渲染绘图区
      if (api.renderer !== 'canvas')
        return [plot]
      return [
        h('svg', { ...api.getUnderlayProps(), key: 'underlay' }, api.layers.underlay.map(mark => renderMark(api, mark))),
        h('canvas', { ...api.getCanvasProps(), key: 'canvas', ref: bindCanvas }),
        plot,
      ]
    }
  },
})

/** 缩放条：一条轨道上的窗口与两端的手柄；自变量方向不能缩放时收起。 */
export const XhCartesianChartZoomSlider = defineComponent({
  name: 'XhCartesianChartZoomSlider',
  // 取图表上下文；每次渲染生成轨道、窗口、两端手柄与缩略线
  setup() {
    const ctx = useCartesianChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getZoomSliderProps(), [
        h('div', api.getZoomTrackProps(), [
          h('div', api.getZoomWindowProps(), [
            h('span', api.getZoomHandleProps('start')),
            h('span', api.getZoomHandleProps('end')),
          ]),
          h('svg', api.getZoomPreviewProps(), [
            h('path', api.getZoomPreviewLineProps()),
          ]),
        ]),
      ])
    }
  },
})

/** 提示框：缺省内容按激活的数据生成，作用域插槽可替换。 */
export const XhCartesianChartTooltip = defineComponent({
  name: 'XhCartesianChartTooltip',
  slots: Object as SlotsType<{
    default?: (props: CartesianChartTooltipSlotProps) => VNode[]
  }>,
  // 取图表上下文；有作用域插槽时交给插槽，否则画缺省的提示内容
  setup(_, { slots }) {
    const ctx = useCartesianChartContext()
    return () => {
      const api = ctx.api.value
      return h('div', api.getTooltipProps(), slots.default
        ? slots.default({ active: api.active, tooltip: api.tooltip })
        : renderTooltipContent(api))
    }
  },
})

/** 空态：没有可画的数据时显示，缺省文字取文案。 */
export const XhCartesianChartEmpty = defineComponent({
  name: 'XhCartesianChartEmpty',
  // 取图表上下文；插槽没写内容时显示文案里的缺省空态文字
  setup(_, { slots }) {
    const ctx = useCartesianChartContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.() ?? ctx.api.value.emptyText)
  },
})

/** 根：铺开缺省结构或交给默认插槽，并在末尾追加摘要与数据表。 */
export const XhCartesianChartRoot = defineComponent({
  name: 'XhCartesianChartRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    data: { type: [Array, Object] as PropType<readonly ChartRow[] | ColumnSource> },
    series: { type: Array as PropType<readonly CartesianSeries[]> },
    xAxis: { type: Object as PropType<CartesianAxis> },
    yAxis: { type: Object as PropType<CartesianAxis> },
    orientation: { type: String as PropType<CartesianOrientation> },
    renderer: { type: String as PropType<CartesianRenderer> },
    trigger: { type: String as PropType<CartesianTrigger> },
    totals: { type: Boolean, default: undefined },
    tooltipOrder: { type: String as PropType<CartesianTooltipOrder> },
    palette: { type: String as PropType<ChartPalette> },
    annotations: { type: Array as PropType<readonly CartesianAnnotation[]> },
    zoom: { type: String as PropType<CartesianZoom> },
    window: { type: Object as PropType<CartesianWindow> },
    defaultWindow: { type: Object as PropType<CartesianWindow> },
    follow: { type: Boolean, default: undefined },
    defaultFollow: { type: Boolean, default: undefined },
    brush: { type: String as PropType<CartesianBrush> },
    brushSelection: { type: Object as PropType<CartesianBrushSelection | null> },
    defaultBrushSelection: { type: Object as PropType<CartesianBrushSelection | null> },
    hiddenSeries: { type: Array as PropType<string[]> },
    defaultHiddenSeries: { type: Array as PropType<string[]> },
    activeKey: { type: [String, Number, Date, null] as PropType<ChartKey | null> },
    loading: { type: Boolean, default: undefined },
    animated: { type: Boolean, default: undefined },
    locale: { type: String },
    translations: { type: Object as PropType<Partial<CartesianChartTranslations>> },
  },
  // hidden-series-change / active-key-change 携带 details；update:* 携带裸值，支持 v-model
  emits: {
    'hidden-series-change': (_details: PayloadOf<CartesianChartProps, 'onHiddenSeriesChange'>) => true,
    'update:hiddenSeries': (_hidden: PayloadOf<CartesianChartProps, 'onHiddenSeriesChange'>['hiddenSeries']) => true,
    'active-key-change': (_details: PayloadOf<CartesianChartProps, 'onActiveKeyChange'>) => true,
    'update:activeKey': (_key: PayloadOf<CartesianChartProps, 'onActiveKeyChange'>['activeKey']) => true,
    'window-change': (_details: PayloadOf<CartesianChartProps, 'onWindowChange'>) => true,
    'update:window': (_window: PayloadOf<CartesianChartProps, 'onWindowChange'>['window']) => true,
    'follow-change': (_details: PayloadOf<CartesianChartProps, 'onFollowChange'>) => true,
    'update:follow': (_follow: PayloadOf<CartesianChartProps, 'onFollowChange'>['follow']) => true,
    'brush-selection-change': (_details: PayloadOf<CartesianChartProps, 'onBrushSelectionChange'>) => true,
    'update:brushSelection': (_selection: PayloadOf<CartesianChartProps, 'onBrushSelectionChange'>['selection']) => true,
    'datum-active': (_details: PayloadOf<CartesianChartProps, 'onDatumActive'>) => true,
    'datum-press': (_details: PayloadOf<CartesianChartProps, 'onDatumPress'>) => true,
  },
  slots: Object as SlotsType<{
    /** 自行摆放部件；不写时铺开缺省结构：图例、视口（绘图区与空态）、提示框。 */
    default?: (props: CartesianChartRootSlotProps) => VNode[]
    /** 缺省结构里的标题内容。 */
    caption?: () => VNode[]
    /** 缺省结构里的提示框内容。 */
    tooltip?: (props: CartesianChartTooltipSlotProps) => VNode[]
    /** 缺省结构里的空态内容。 */
    empty?: () => VNode[]
  }>,
  // 按顺序：建机器并把变化事件同时发成带详情的事件与 v-model 用的裸值事件；注入上下文；渲染根 figure
  setup(props, { slots, emit }) {
    const ctx = useCartesianChart(withXhConfig('cartesian-chart', props) as CartesianChartProps, {
      onHiddenSeriesChange: (details) => {
        emit('hidden-series-change', details)
        emit('update:hiddenSeries', details.hiddenSeries)
      },
      onActiveKeyChange: (details) => {
        emit('active-key-change', details)
        emit('update:activeKey', details.activeKey)
      },
      onWindowChange: (details) => {
        emit('window-change', details)
        emit('update:window', details.window)
      },
      onFollowChange: (details) => {
        emit('follow-change', details)
        emit('update:follow', details.follow)
      },
      onBrushSelectionChange: (details) => {
        emit('brush-selection-change', details)
        emit('update:brushSelection', details.selection)
      },
      onDatumActive: details => emit('datum-active', details),
      onDatumPress: details => emit('datum-press', details),
    })
    provideCartesianChart(ctx)
    return () => {
      const api = ctx.api.value
      const content = slots.default
        ? slots.default({
            legendItems: api.legendItems,
            active: api.active,
            tooltip: api.tooltip,
            empty: api.empty,
            table: api.table,
            hiddenSeries: api.hiddenSeries,
            activeKey: api.activeKey,
            toggleSeries: api.toggleSeries,
            setFocusedDatum: api.setFocusedDatum,
          })
        : [
            ...(slots.caption ? [h(XhCartesianChartCaption, null, () => slots.caption?.())] : []),
            h(XhCartesianChartLegend),
            // 空态放进视口：叠在绘图区上居中，标题与图例不被盖住
            h(XhCartesianChartViewport, null, () => [
              h(XhCartesianChartPlot),
              h(XhCartesianChartEmpty, null, slots.empty ? () => slots.empty?.() : undefined),
            ]),
            h(XhCartesianChartZoomSlider),
            h(XhCartesianChartTooltip, null, slots.tooltip ? { default: slots.tooltip } : undefined),
          ]
      return h('figure', {
        ...api.getRootProps(),
        ref: (el: unknown) => { ctx.rootRef.value = el as HTMLElement },
      }, [...content, ...renderChartA11y(api)])
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhCartesianChartCaptionProps = PropsOf<typeof XhCartesianChartCaption>
export type XhCartesianChartEmptyProps = PropsOf<typeof XhCartesianChartEmpty>
export type XhCartesianChartLegendProps = PropsOf<typeof XhCartesianChartLegend>
export type XhCartesianChartPlotProps = PropsOf<typeof XhCartesianChartPlot>
export type XhCartesianChartRootProps = PropsOf<typeof XhCartesianChartRoot>
export type XhCartesianChartTooltipProps = PropsOf<typeof XhCartesianChartTooltip>
export type XhCartesianChartViewportProps = PropsOf<typeof XhCartesianChartViewport>
export type XhCartesianChartZoomSliderProps = PropsOf<typeof XhCartesianChartZoomSlider>
