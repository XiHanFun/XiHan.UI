/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { CalendarCellProps, CalendarGranularity, CalendarPickerApi, CalendarPickerSchema, CalendarPickerTranslations, CalendarView, CalendarWeekdayFormat } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideCalendarPicker, provideCalendarPickerCell, useCalendarPickerCellContext, useCalendarPickerContext } from './context'
import { useCalendarPicker } from './use-calendar-picker'

type CalendarPickerProps = CalendarPickerSchema['props']

/** 默认插槽的载荷：选中值与聚焦日、展示月的日期矩阵与表头，以及选中、聚焦、翻月的动作。 */
export type CalendarPickerRootSlotProps = Pick<
  CalendarPickerApi,
  | 'value'
  | 'focusedValue'
  | 'visibleMonth'
  | 'panels'
  | 'periods'
  | 'rows'
  | 'weeks'
  | 'weekDays'
  | 'headingLabel'
  | 'canGoPrev'
  | 'canGoNext'
  | 'isSelected'
  | 'isUnavailable'
  | 'setValue'
  | 'select'
  | 'focus'
  | 'goToPrevMonth'
  | 'goToNextMonth'
>

export const XhCalendarPickerRoot = defineComponent({
  name: 'XhCalendarPickerRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    value: { type: [String, Array] as PropType<string | string[]> },
    defaultValue: { type: [String, Array] as PropType<string | string[]> },
    multiple: { type: Boolean, default: undefined },
    /** multiple 下最多选几个周期；选满后没选中的格子不可再加选。 */
    maxSelected: { type: Number },
    focusedValue: { type: String },
    defaultFocusedValue: { type: String },
    min: { type: String },
    max: { type: String },
    isDateUnavailable: { type: Function as PropType<(value: string) => boolean> },
    /** 校验失败：根带 data-invalid。 */
    invalid: Boolean,
    locale: { type: String },
    /** 周首日，0 = 星期日 … 6 = 星期六；不给按 locale。 */
    firstDayOfWeek: { type: Number },
    timeZone: { type: String },
    disabled: Boolean,
    readOnly: Boolean,
    /** 尺寸档：日期格的圆、星期行、字号与标题栏的钮随档换，缺省 md。 */
    size: { type: String as PropType<Size> },
    weekdayFormat: { type: String as PropType<CalendarWeekdayFormat> },
    fixedWeeks: Boolean,
    /** 选择粒度；与 multiple 正交。区间选择是另一个组件（XhCalendarRangePicker）。 */
    granularity: { type: String as PropType<CalendarGranularity> },
    /** 面板当前所处的层级；给定即受控，默认跟随 granularity。 */
    activeView: { type: String as PropType<CalendarView> },
    /** 非受控初值，默认同 granularity。 */
    defaultActiveView: { type: String as PropType<CalendarView> },
    /** 并排展示几页，默认 1。 */
    visibleCount: { type: Number },
    translations: { type: Object as PropType<Partial<CalendarPickerTranslations>> },
  },
  // *-change 携带 details 对象，update:* 携带裸值；选中值恒为数组，单选时长度 ≤ 1
  emits: {
    'value-change': (_details: PayloadOf<CalendarPickerProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<CalendarPickerProps, 'onValueChange'>['value']) => true,
    'focused-value-change': (_details: PayloadOf<CalendarPickerProps, 'onFocusedValueChange'>) => true,
    'update:focusedValue': (_focusedValue: PayloadOf<CalendarPickerProps, 'onFocusedValueChange'>['focusedValue']) => true,
    'active-view-change': (_details: PayloadOf<CalendarPickerProps, 'onActiveViewChange'>) => true,
    'update:activeView': (_activeView: PayloadOf<CalendarPickerProps, 'onActiveViewChange'>['activeView']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: CalendarPickerRootSlotProps) => VNode[]
  }>,
  // 先建三个通知函数，把值、聚焦日、层级的变化同时发成 *-change 与 update:*；再建机器并 provide，渲染根节点，状态与方法交给默认插槽
  setup(props, { slots, emit }) {
    const notifyValue: CalendarPickerProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyFocus: CalendarPickerProps['onFocusedValueChange'] = (details) => {
      emit('focused-value-change', details)
      emit('update:focusedValue', details.focusedValue)
    }
    const notifyActiveView: CalendarPickerProps['onActiveViewChange'] = (details) => {
      emit('active-view-change', details)
      emit('update:activeView', details.activeView)
    }
    useFieldsetDisabled()
    const ctx = useCalendarPicker(withXhConfig('calendar-picker', props) as CalendarPickerProps, notifyValue, notifyFocus, notifyActiveView)
    provideCalendarPicker(ctx)
    // 网格与表头由作者照插槽里的 weeks（日视图）/ rows（周期视图）/ weekDays 自行渲染
    return () => h('div', { ...ctx.api.value.getRootProps(), ref: ctx.rootRef }, slots.default?.({
      value: ctx.api.value.value,
      focusedValue: ctx.api.value.focusedValue,
      visibleMonth: ctx.api.value.visibleMonth,
      panels: ctx.api.value.panels,
      periods: ctx.api.value.periods,
      rows: ctx.api.value.rows,
      weeks: ctx.api.value.weeks,
      weekDays: ctx.api.value.weekDays,
      headingLabel: ctx.api.value.headingLabel,
      canGoPrev: ctx.api.value.canGoPrev,
      canGoNext: ctx.api.value.canGoNext,
      isSelected: ctx.api.value.isSelected,
      isUnavailable: ctx.api.value.isUnavailable,
      setValue: ctx.api.value.setValue,
      select: ctx.api.value.select,
      focus: ctx.api.value.focus,
      goToPrevMonth: ctx.api.value.goToPrevMonth,
      goToNextMonth: ctx.api.value.goToNextMonth,
    }))
  },
})

export const XhCalendarPickerHeader = defineComponent({
  name: 'XhCalendarPickerHeader',
  // 取上下文，渲染头部容器
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhCalendarPickerPrevYearTrigger = defineComponent({
  name: 'XhCalendarPickerPrevYearTrigger',
  // 取上下文，渲染大步往前翻按钮
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('button', ctx.api.value.getPrevYearTriggerProps(), slots.default?.())
  },
})

export const XhCalendarPickerPrevTrigger = defineComponent({
  name: 'XhCalendarPickerPrevTrigger',
  // 取上下文，渲染上一页按钮
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('button', ctx.api.value.getPrevTriggerProps(), slots.default?.())
  },
})

export const XhCalendarPickerNextTrigger = defineComponent({
  name: 'XhCalendarPickerNextTrigger',
  // 取上下文，渲染下一页按钮
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('button', ctx.api.value.getNextTriggerProps(), slots.default?.())
  },
})

export const XhCalendarPickerNextYearTrigger = defineComponent({
  name: 'XhCalendarPickerNextYearTrigger',
  // 取上下文，渲染大步往后翻按钮
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('button', ctx.api.value.getNextYearTriggerProps(), slots.default?.())
  },
})

export const XhCalendarPickerHeading = defineComponent({
  name: 'XhCalendarPickerHeading',
  props: {
    /** 属于第几个面板，默认 0。单面板时不必写。 */
    index: { type: Number, default: 0 },
  },
  // 取上下文，面板标题按 index 取属性；有插槽用插槽
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    // 有插槽用插槽，否则渲染本面板的标题
    return () => h(
      'div',
      ctx.api.value.getHeadingProps({ index: props.index }),
      slots.default?.() ?? (ctx.api.value.panels[props.index]?.headingLabel ?? ctx.api.value.headingLabel),
    )
  },
})

export const XhCalendarPickerHeadingYearTrigger = defineComponent({
  name: 'XhCalendarPickerHeadingYearTrigger',
  props: {
    /** 属于第几个面板，默认 0。单面板时不必写。 */
    index: { type: Number, default: 0 },
  },
  // 取上下文，渲染标题里的年份按钮（点它钻到年层）
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    // 有插槽用插槽，否则渲染标题里年那一截；年视图下它是整个十年跨度
    return () => h(
      'button',
      ctx.api.value.getHeadingYearTriggerProps({ index: props.index }),
      slots.default?.() ?? ctx.api.value.panels[props.index]?.headingYear,
    )
  },
})

export const XhCalendarPickerHeadingMonthTrigger = defineComponent({
  name: 'XhCalendarPickerHeadingMonthTrigger',
  props: {
    /** 属于第几个面板，默认 0。单面板时不必写。 */
    index: { type: Number, default: 0 },
  },
  // 取上下文，渲染标题里的月份按钮（点它钻到月层）
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h(
      'button',
      ctx.api.value.getHeadingMonthTriggerProps({ index: props.index }),
      slots.default?.() ?? ctx.api.value.panels[props.index]?.headingMonth,
    )
  },
})

export const XhCalendarPickerGrid = defineComponent({
  name: 'XhCalendarPickerGrid',
  props: {
    /** 属于第几个面板，默认 0。单面板时不必写。 */
    index: { type: Number, default: 0 },
  },
  // 取上下文，渲染日期网格；第一块把 ref 交给上下文，键盘在它上面收口
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h(
      'div',
      {
        ...ctx.api.value.getGridProps({ index: props.index }),
        // 键盘在首个网格上收口；其余面板只渲染，方向键仍能跨面板走（落点按值现查）
        ref: props.index === 0 ? ctx.gridRef : undefined,
      },
      slots.default?.(),
    )
  },
})

export const XhCalendarPickerGridHead = defineComponent({
  name: 'XhCalendarPickerGridHead',
  // 取上下文，渲染网格表头
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('div', ctx.api.value.getGridHeadProps(), slots.default?.())
  },
})

export const XhCalendarPickerGridBody = defineComponent({
  name: 'XhCalendarPickerGridBody',
  // 取上下文，渲染网格主体
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('div', ctx.api.value.getGridBodyProps(), slots.default?.())
  },
})

// 表头行与日期行共用同一个 role=row
export const XhCalendarPickerWeekRow = defineComponent({
  name: 'XhCalendarPickerWeekRow',
  // 取上下文，渲染一行（表头行与日期行共用 role=row）
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    return () => h('div', ctx.api.value.getWeekRowProps(), slots.default?.())
  },
})

export const XhCalendarPickerWeekNumber = defineComponent({
  name: 'XhCalendarPickerWeekNumber',
  props: {
    /** 该行行首那一天的 ISO 串。 */
    value: { type: String, required: true },
  },
  // 取上下文，渲染行首的周序号格
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    // 有插槽用插槽，否则显示这一行的周序号
    return () => h(
      'span',
      ctx.api.value.getWeekNumberProps({ value: props.value }),
      slots.default?.() ?? ctx.api.value.getWeekNumberText({ value: props.value }),
    )
  },
})

export const XhCalendarPickerWeekDay = defineComponent({
  name: 'XhCalendarPickerWeekDay',
  props: {
    // 列序 0-6，兼收字符串
    value: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 取上下文，列序转成数字，渲染星期名
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    const index = computed(() => Number(props.value))
    return () => h(
      'span',
      ctx.api.value.getWeekDayProps({ value: index.value }),
      slots.default?.() ?? ctx.api.value.weekDays[index.value]?.label,
    )
  },
})

export const XhCalendarPickerCell = defineComponent({
  name: 'XhCalendarPickerCell',
  props: {
    /** ISO 日期串。 */
    value: { type: String, required: true },
    /**
     * 属于第几个面板，默认 0。多面板时必须提供：同一天会同时出现在两个面板中
     * （8 月末的几天也铺在 9 月的首行），是否为本月只有连同面板一起看才能判定。
     */
    index: { type: Number, default: 0 },
  },
  // 取上下文，把当前格子（日期 + 面板）provide 给格内的可交互层，再渲染格子
  setup(props, { slots }) {
    const ctx = useCalendarPickerContext()
    const cell = computed<CalendarCellProps>(() => ({ value: props.value, index: props.index }))
    provideCalendarPickerCell({ cell })
    // 不上报格子卸载，翻月后由机器按聚焦日重新落点
    return () => h('div', ctx.api.value.getCellProps(cell.value), slots.default?.())
  },
})

export const XhCalendarPickerCellTrigger = defineComponent({
  name: 'XhCalendarPickerCellTrigger',
  // 取上下文与当前格子，渲染格内的可交互层
  setup(_, { slots }) {
    const ctx = useCalendarPickerContext()
    const { cell } = useCalendarPickerCellContext()
    return () => h('div', ctx.api.value.getCellTriggerProps(cell.value), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhCalendarPickerCellProps = PropsOf<typeof XhCalendarPickerCell>
export type XhCalendarPickerCellTriggerProps = PropsOf<typeof XhCalendarPickerCellTrigger>
export type XhCalendarPickerGridProps = PropsOf<typeof XhCalendarPickerGrid>
export type XhCalendarPickerGridBodyProps = PropsOf<typeof XhCalendarPickerGridBody>
export type XhCalendarPickerGridHeadProps = PropsOf<typeof XhCalendarPickerGridHead>
export type XhCalendarPickerHeaderProps = PropsOf<typeof XhCalendarPickerHeader>
export type XhCalendarPickerHeadingProps = PropsOf<typeof XhCalendarPickerHeading>
export type XhCalendarPickerHeadingMonthTriggerProps = PropsOf<typeof XhCalendarPickerHeadingMonthTrigger>
export type XhCalendarPickerHeadingYearTriggerProps = PropsOf<typeof XhCalendarPickerHeadingYearTrigger>
export type XhCalendarPickerNextTriggerProps = PropsOf<typeof XhCalendarPickerNextTrigger>
export type XhCalendarPickerNextYearTriggerProps = PropsOf<typeof XhCalendarPickerNextYearTrigger>
export type XhCalendarPickerPrevTriggerProps = PropsOf<typeof XhCalendarPickerPrevTrigger>
export type XhCalendarPickerPrevYearTriggerProps = PropsOf<typeof XhCalendarPickerPrevYearTrigger>
export type XhCalendarPickerRootProps = PropsOf<typeof XhCalendarPickerRoot>
export type XhCalendarPickerWeekDayProps = PropsOf<typeof XhCalendarPickerWeekDay>
export type XhCalendarPickerWeekNumberProps = PropsOf<typeof XhCalendarPickerWeekNumber>
export type XhCalendarPickerWeekRowProps = PropsOf<typeof XhCalendarPickerWeekRow>
