/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type {
  HeatmapApi,
  HeatmapAxisInput,
  HeatmapCellMeta,
  HeatmapDatumDetails,
  HeatmapLegendBound,
  HeatmapMatrixCellMeta,
  HeatmapPalette,
  HeatmapPolarity,
  HeatmapRowProps,
  HeatmapScaleMode,
  HeatmapSchema,
  HeatmapTranslations,
  HeatmapValue,
  HeatmapVariant,
  NumberFormatSpec,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { heatmapStructure, normalizeHeatmapNumber, normalizeHeatmapString } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { renderStructure } from '../../runtime/structure'
import {
  provideHeatmap,
  provideHeatmapMonth,
  provideHeatmapRow,
  useHeatmapContext,
  useHeatmapMonth,
  useHeatmapRow,
} from './context'
import { useHeatmap } from './use-heatmap'

type HeatmapProps = HeatmapSchema['props']

/**
 * 默认插槽的载荷：三张网格模型与锚点、当前详情，以及移动锚点的动作。
 * 三形态通用的一组（`focusedCell` / `anchorCell` / `setFocusedCell`）也包含在内：
 * 矩阵形态下带 Date 的一组恒为 null，自行铺设矩阵时只有这一组能读取、移动锚点。
 */
export type HeatmapRootSlotProps = Pick<
  HeatmapApi,
  | 'variant'
  | 'grid'
  | 'monthGrid'
  | 'matrixGrid'
  | 'focusedCell'
  | 'focusedDate'
  | 'anchorCell'
  | 'anchorDate'
  | 'activeCell'
  | 'activeKey'
  | 'empty'
  | 'detailOpen'
  | 'scaleMode'
  | 'legendItems'
  | 'cellAt'
  | 'setFocusedCell'
  | 'setFocusedDate'
>

/**
 * `cell` 插槽的载荷：日期形态给日历的格子，矩阵形态给矩阵的格子。
 * 两者的坐标不同，用 `'date' in cell` 区分。
 */
export type HeatmapCellSlotProps = HeatmapCellMeta | HeatmapMatrixCellMeta

export const XhHeatmapRoot = defineComponent({
  name: 'XhHeatmapRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    variant: { type: String as PropType<HeatmapVariant> },
    value: { type: Array as PropType<HeatmapValue[]> },
    rows: { type: Array as PropType<HeatmapAxisInput[]> },
    columns: { type: Array as PropType<HeatmapAxisInput[]> },
    startDate: { type: String },
    endDate: { type: String },
    levels: { type: Number },
    thresholds: { type: Array as PropType<number[]> },
    scale: { type: String as PropType<HeatmapScaleMode> },
    midpoint: { type: Number },
    continuous: { type: Boolean, default: undefined },
    firstDayOfWeek: { type: Number },
    locale: { type: String },
    dir: { type: String as PropType<Direction> },
    tone: { type: String as PropType<Tone> },
    palette: { type: String as PropType<HeatmapPalette> },
    size: { type: String as PropType<Size> },
    animated: { type: Boolean, default: undefined },
    format: { type: [Object, Function] as PropType<NumberFormatSpec | ((value: number) => string)> },
    loading: { type: Boolean, default: undefined },
    activeKey: { type: [String, null] as PropType<string | null> },
    translations: { type: Object as PropType<Partial<HeatmapTranslations>> },
  },
  // 热力图不产生值：报详情、按下与激活的键落在哪一格，激活的键可双向绑定
  emits: {
    'datum-active': (_details: PayloadOf<HeatmapProps, 'onDatumActive'>) => true,
    'datum-press': (_details: PayloadOf<HeatmapProps, 'onDatumPress'>) => true,
    'active-key-change': (_details: PayloadOf<HeatmapProps, 'onActiveKeyChange'>) => true,
    'update:activeKey': (_key: PayloadOf<HeatmapProps, 'onActiveKeyChange'>['activeKey']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: HeatmapRootSlotProps) => VNode[]
    /** 铺开网格时每一格的内容插槽，默认是空格子；三种形态都铺设。 */
    cell?: (props: HeatmapCellSlotProps) => VNode[]
    /** 详情条的内容插槽；写了它才会铺设 tooltip 部件。 */
    tooltip?: (props: HeatmapDatumDetails | null) => VNode[]
    /** 缺省结构里的空态内容；未写时是空态文案。 */
    empty?: () => VNode[]
  }>,
  // 先合并全局缺省配置再登记机器，把详情、按下与激活键的回调转成事件（activeKey 另发 update:activeKey 供 v-model），
  // 再提供上下文，渲染 root 容器
  setup(props, { slots, emit }) {
    const ctx = useHeatmap(withXhConfig('heatmap', props) as HeatmapProps, {
      onDatumActive: details => emit('datum-active', details),
      onDatumPress: details => emit('datum-press', details),
      onActiveKeyChange: (details) => {
        emit('active-key-change', details)
        emit('update:activeKey', details.activeKey)
      },
    })
    provideHeatmap(ctx)
    return () => {
      const api = ctx.api.value
      return h(
        'div',
        {
          ...api.getRootProps(),
          ref: (el: unknown) => { ctx.rootRef.value = el as HTMLElement },
        },
        // 写了默认插槽就把网格数据交给作者摆放，否则铺开缺省结构
        slots.default
          ? slots.default({
              variant: api.variant,
              grid: api.grid,
              monthGrid: api.monthGrid,
              matrixGrid: api.matrixGrid,
              focusedCell: api.focusedCell,
              focusedDate: api.focusedDate,
              anchorCell: api.anchorCell,
              anchorDate: api.anchorDate,
              activeCell: api.activeCell,
              activeKey: api.activeKey,
              empty: api.empty,
              detailOpen: api.detailOpen,
              scaleMode: api.scaleMode,
              legendItems: api.legendItems,
              cellAt: api.cellAt,
              setFocusedCell: api.setFocusedCell,
              setFocusedDate: api.setFocusedDate,
            })
          : renderDefaultStructure(api, slots.cell, slots.tooltip, slots.empty),
      )
    }
  },
})

/** role=grid 的容器：键盘在这里收口，可及名字也挂在它上面。 */
export const XhHeatmapGrid = defineComponent({
  name: 'XhHeatmapGrid',
  // 渲染 role=grid 的容器，键盘与焦点的接线都在 getGridProps 里
  setup(_, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('div', ctx.api.value.getGridProps(), slots.default?.())
  },
})

/** 月历形态中的一个自然月块，块内的行从这里取月份身份。 */
export const XhHeatmapMonthBlock = defineComponent({
  name: 'XhHeatmapMonthBlock',
  props: {
    /** 月份身份 YYYY-MM。 */
    value: { type: String, required: true },
  },
  // 把月份身份提供给块内的行，再渲染月块
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    provideHeatmapMonth(computed(() => props.value))
    return () => h('div', ctx.api.value.getMonthBlockProps({ value: props.value }), slots.default?.())
  },
})

/**
 * 一行。身份写在 value 上，解释方式由形态决定：
 * 日历形态是行序 0-6，月历形态是月内第几周，矩阵形态是行身份；未写即坐标轴行。
 */
export const XhHeatmapRow = defineComponent({
  name: 'XhHeatmapRow',
  props: {
    value: { type: [Number, String] as PropType<number | string> },
    /** 月历形态：所属月份 YYYY-MM；写在月块中时不必再写一遍。 */
    month: { type: String },
  },
  // 按形态算出行的坐标，并把行身份提供给行内的格子
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    const blockMonth = useHeatmapMonth()
    const row = computed<HeatmapRowProps>(() => {
      const variant = ctx.api.value.variant
      // value 的含义随形态：矩阵是行身份，月历是月内第几周（月份取自属性或所在月块），日历是行序 0-6
      if (variant === 'matrix')
        return { row: normalizeHeatmapString(props.value) }
      if (variant === 'month')
        return { month: props.month ?? blockMonth?.value, week: normalizeHeatmapNumber(props.value) }
      return { weekDay: normalizeHeatmapNumber(props.value) }
    })
    provideHeatmapRow(computed(() => row.value.row))
    return () => h('div', ctx.api.value.getRowProps(row.value), slots.default?.())
  },
})

/** 行首的星期名。未提供行序即坐标轴行行首的占位，它只负责让月份与格子对齐。 */
export const XhHeatmapWeekDay = defineComponent({
  name: 'XhHeatmapWeekDay',
  props: {
    value: { type: [Number, String] as PropType<number | string> },
  },
  // 渲染星期名；不写 value 即坐标轴行行首的占位
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    const weekDay = computed(() => normalizeHeatmapNumber(props.value))
    return () => h('span', ctx.api.value.getWeekDayProps({ weekDay: weekDay.value }), slots.default?.())
  },
})

/** 月份名。日历形态中横跨该月所占的列，月历形态中是一块的标题。 */
export const XhHeatmapMonthLabel = defineComponent({
  name: 'XhHeatmapMonthLabel',
  props: {
    value: { type: String, required: true },
  },
  // 渲染月份名，value 是 YYYY-MM
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('span', ctx.api.value.getMonthLabelProps({ value: props.value }), slots.default?.())
  },
})

/** 矩阵的行名。未写 value 即表头行行首的角落占位。 */
export const XhHeatmapRowLabel = defineComponent({
  name: 'XhHeatmapRowLabel',
  props: {
    value: { type: String },
  },
  // 渲染矩阵的行名；不写 value 即表头行行首的角落占位
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('span', ctx.api.value.getRowLabelProps({ value: props.value }), slots.default?.())
  },
})

/** 矩阵的列名。 */
export const XhHeatmapColumnLabel = defineComponent({
  name: 'XhHeatmapColumnLabel',
  props: {
    value: { type: String, required: true },
  },
  // 渲染矩阵的列名
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('span', ctx.api.value.getColumnLabelProps({ value: props.value }), slots.default?.())
  },
})

/**
 * 一格。日期形态中 value 是 ISO 日期，矩阵形态中 value 是列身份、
 * 行身份从所在的行取（也可以写在 row 上）。数值与档位由 connect 查询网格。
 */
export const XhHeatmapCell = defineComponent({
  name: 'XhHeatmapCell',
  props: {
    value: { type: String, required: true },
    /** 矩阵形态：行身份；写在行中时不必再写一遍。 */
    row: { type: String },
  },
  // 矩阵形态的行身份取自 row 属性或所在行，列身份是 value；其余形态 value 就是日期
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    const parentRow = useHeatmapRow()
    const cell = computed(() => ctx.api.value.variant === 'matrix'
      ? { row: props.row ?? parentRow?.value, column: props.value }
      : { date: props.value })
    return () => h('div', ctx.api.value.getCellProps(cell.value), slots.default?.())
  },
})

/** 详情条：悬停或聚焦到某一格时显示，位置由连接层测量后写为内联样式。 */
export const XhHeatmapTooltip = defineComponent({
  name: 'XhHeatmapTooltip',
  // 渲染详情条，位置由 connect 量测后写成内联样式
  setup(_, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('div', ctx.api.value.getTooltipProps(), slots.default?.())
  },
})

/** 色阶对照条。 */
export const XhHeatmapLegend = defineComponent({
  name: 'XhHeatmapLegend',
  // 渲染色阶对照条的容器
  setup(_, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('div', ctx.api.value.getLegendProps(), slots.default?.())
  },
})

/** 对照条一端的文字：value 写 low 或 high，文字从 api.legendText 取。 */
export const XhHeatmapLegendLabel = defineComponent({
  name: 'XhHeatmapLegendLabel',
  props: {
    /** 挂在哪一端：low 是色阶起点，high 是终点。 */
    value: { type: String as PropType<HeatmapLegendBound>, required: true },
  },
  // 渲染对照条一端的文字，low / high 决定取哪一端
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('span', ctx.api.value.getLegendLabelProps({ bound: props.value }), slots.default?.())
  },
})

/** 对照条中的一格，与网格中同档（发散色阶下同侧同档）的格子同色。 */
export const XhHeatmapLegendItem = defineComponent({
  name: 'XhHeatmapLegendItem',
  props: {
    /** 档位，兼收字符串。 */
    value: { type: [Number, String] as PropType<number | string>, required: true },
    /** 发散色阶下这一格在中点的哪一侧；顺序色阶与中点那一格不写。 */
    polarity: { type: String as PropType<HeatmapPolarity> },
  },
  // 档位兼收字符串，不是数字时按 0 档；侧别缺省当作没有（顺序色阶或中点那一格）
  setup(props, { slots }) {
    const ctx = useHeatmapContext()
    const level = computed(() => Number(props.value) || 0)
    return () => h('span', ctx.api.value.getLegendItemProps({ level: level.value, polarity: props.polarity ?? null }), slots.default?.())
  },
})

/** 空态：网格里一条数据都没有时叠在网格上，取数中改写加载文案。 */
export const XhHeatmapEmpty = defineComponent({
  name: 'XhHeatmapEmpty',
  // 渲染空态容器，是否显示由 getEmptyProps 按有无数据决定
  setup(_, { slots }) {
    const ctx = useHeatmapContext()
    return () => h('div', ctx.api.value.getEmptyProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const HEATMAP_PARTS = {
  'grid': XhHeatmapGrid,
  'month-block': XhHeatmapMonthBlock,
  'row': XhHeatmapRow,
  'week-day': XhHeatmapWeekDay,
  'month-label': XhHeatmapMonthLabel,
  'row-label': XhHeatmapRowLabel,
  'column-label': XhHeatmapColumnLabel,
  'cell': XhHeatmapCell,
  'tooltip': XhHeatmapTooltip,
  'legend': XhHeatmapLegend,
  'legend-label': XhHeatmapLegendLabel,
  'legend-item': XhHeatmapLegendItem,
  'empty': XhHeatmapEmpty,
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 heatmapStructure 渲，
 * 与 Web Components 只写 root 时元素生成的节点出自同一份。格子、详情条与空态的内容由对应插槽接管。
 */
function renderDefaultStructure(
  api: HeatmapApi,
  cellSlot?: (node: HeatmapCellSlotProps) => VNode[],
  tooltipSlot?: (details: HeatmapDatumDetails | null) => VNode[],
  emptySlot?: () => VNode[],
): VNode[] {
  return renderStructure(heatmapStructure(api, { tooltip: !!tooltipSlot }), HEATMAP_PARTS, (node) => {
    // 按部件决定内容：格子、详情条、空态交给对应的插槽，其余部件返回 undefined 走结构的缺省渲染
    // 格子在矩阵里没有对应数据时（data 为 null）不渲染内容
    if (node.part === 'cell')
      return node.data == null ? [] : cellSlot?.(node.data as HeatmapCellSlotProps) ?? []
    // 详情条内容取自当前激活的那一格
    if (node.part === 'tooltip')
      return tooltipSlot?.(api.tooltipCell)
    // 空态：作者的插槽优先，否则用空态文案（取数中是加载文案）
    if (node.part === 'empty')
      return emptySlot?.() ?? api.emptyText
    return undefined
  })
}

// 各组件接受的 props，与 React 同名
export type XhHeatmapCellProps = PropsOf<typeof XhHeatmapCell>
export type XhHeatmapColumnLabelProps = PropsOf<typeof XhHeatmapColumnLabel>
export type XhHeatmapEmptyProps = PropsOf<typeof XhHeatmapEmpty>
export type XhHeatmapGridProps = PropsOf<typeof XhHeatmapGrid>
export type XhHeatmapLegendProps = PropsOf<typeof XhHeatmapLegend>
export type XhHeatmapLegendItemProps = PropsOf<typeof XhHeatmapLegendItem>
export type XhHeatmapLegendLabelProps = PropsOf<typeof XhHeatmapLegendLabel>
export type XhHeatmapMonthBlockProps = PropsOf<typeof XhHeatmapMonthBlock>
export type XhHeatmapMonthLabelProps = PropsOf<typeof XhHeatmapMonthLabel>
export type XhHeatmapRootProps = PropsOf<typeof XhHeatmapRoot>
export type XhHeatmapRowProps = PropsOf<typeof XhHeatmapRow>
export type XhHeatmapRowLabelProps = PropsOf<typeof XhHeatmapRowLabel>
export type XhHeatmapTooltipProps = PropsOf<typeof XhHeatmapTooltip>
export type XhHeatmapWeekDayProps = PropsOf<typeof XhHeatmapWeekDay>
