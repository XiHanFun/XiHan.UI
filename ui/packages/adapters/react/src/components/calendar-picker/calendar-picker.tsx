/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { CalendarGranularity, CalendarPickerApi, CalendarPickerSchema, CalendarPickerTranslations, CalendarView, CalendarWeekdayFormat } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { useMemo } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { renderSlot } from '../../runtime/slot-content'
import { CalendarPickerCellProvider, CalendarPickerProvider, useCalendarPickerCellContext, useCalendarPickerContext } from './context'
import { useCalendarPicker } from './use-calendar-picker'

type CalendarPickerProps = CalendarPickerSchema['props']

/** 函数式 children 的载荷：选中值与聚焦日、展示月的日期矩阵与表头，以及选中、聚焦、翻月的动作。 */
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

export interface XhCalendarPickerRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue'> {
  value?: string | string[]
  defaultValue?: string | string[]
  multiple?: boolean
  /** multiple 下最多选几个周期；选满后没选中的格子不可再加选。 */
  maxSelected?: number
  focusedValue?: string
  defaultFocusedValue?: string
  min?: string
  max?: string
  isDateUnavailable?: (value: string) => boolean
  /** 校验失败：根带 data-invalid。 */
  invalid?: boolean
  locale?: string
  /** 周首日，0 = 星期日 … 6 = 星期六；不给按 locale。 */
  firstDayOfWeek?: number
  timeZone?: string
  disabled?: boolean
  readOnly?: boolean
  /** 尺寸档：日期格的圆、星期行、字号与标题栏的钮随档换，缺省 md。 */
  size?: Size
  weekdayFormat?: CalendarWeekdayFormat
  fixedWeeks?: boolean
  /** 选择粒度；与 multiple 正交。区间选择是另一个组件（XhCalendarRangePicker）。 */
  granularity?: CalendarGranularity
  /** 面板当前所处的层级；给定即受控，默认跟随 granularity。 */
  activeView?: CalendarView
  /** 非受控初值，默认同 granularity。 */
  defaultActiveView?: CalendarView
  /** 并排展示几页，默认 1。 */
  visibleCount?: number
  translations?: Partial<CalendarPickerTranslations>
  onValueChange?: CalendarPickerProps['onValueChange']
  onFocusedValueChange?: CalendarPickerProps['onFocusedValueChange']
  onActiveViewChange?: CalendarPickerProps['onActiveViewChange']
  children?: SlotChildren<CalendarPickerRootSlotProps>
}

/** 网格与表头由作者按 children 载荷中的 weeks（日视图）/ rows（周期视图）/ weekDays 自行渲染。 */
export function XhCalendarPickerRoot({
  value,
  defaultValue,
  multiple,
  maxSelected,
  focusedValue,
  defaultFocusedValue,
  min,
  max,
  isDateUnavailable,
  invalid,
  locale,
  firstDayOfWeek,
  timeZone,
  disabled,
  readOnly,
  size,
  weekdayFormat,
  fixedWeeks,
  granularity,
  activeView,
  defaultActiveView,
  visibleCount,
  translations,
  onValueChange,
  onFocusedValueChange,
  onActiveViewChange,
  children,
  ...rest
}: XhCalendarPickerRootProps): ReactNode {
  const ctx = useCalendarPicker(withXhConfig('calendar-picker', {
    value,
    defaultValue,
    multiple,
    maxSelected,
    focusedValue,
    defaultFocusedValue,
    min,
    max,
    isDateUnavailable,
    invalid,
    locale,
    firstDayOfWeek,
    timeZone,
    disabled,
    readOnly,
    size,
    weekdayFormat,
    fixedWeeks,
    granularity,
    activeView,
    defaultActiveView,
    visibleCount,
    translations,
    onValueChange,
    onFocusedValueChange,
    onActiveViewChange,
  }) as CalendarPickerProps)
  const api = ctx.api
  return (
    <CalendarPickerProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children == null
          ? null
          : renderSlot(children, {
              value: api.value,
              focusedValue: api.focusedValue,
              visibleMonth: api.visibleMonth,
              panels: api.panels,
              periods: api.periods,
              rows: api.rows,
              weeks: api.weeks,
              weekDays: api.weekDays,
              headingLabel: api.headingLabel,
              canGoPrev: api.canGoPrev,
              canGoNext: api.canGoNext,
              isSelected: api.isSelected,
              isUnavailable: api.isUnavailable,
              setValue: api.setValue,
              select: api.select,
              focus: api.focus,
              goToPrevMonth: api.goToPrevMonth,
              goToNextMonth: api.goToNextMonth,
            })}
      </div>
    </CalendarPickerProvider>
  )
}

XhCalendarPickerRoot.xhEvents = ['value-change'] as const

export interface XhCalendarPickerHeaderProps extends ComponentPropsWithRef<'div'> {}
/** 头部：月份导航钮与标题所在的容器。 */
export function XhCalendarPickerHeader({ children, ...rest }: XhCalendarPickerHeaderProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <div {...mergeReactProps(ctx.api.getHeaderProps(), rest)}>{children}</div>
}

export interface XhCalendarPickerPrevYearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 大步往前翻按钮：日期层翻一年，其余层级一次翻十页。 */
export function XhCalendarPickerPrevYearTrigger({ children, ...rest }: XhCalendarPickerPrevYearTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <button {...mergeReactProps(ctx.api.getPrevYearTriggerProps(), rest)}>{children}</button>
}

export interface XhCalendarPickerPrevTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 上一页按钮：按当前层级往前翻一页（日期层是一个月）。 */
export function XhCalendarPickerPrevTrigger({ children, ...rest }: XhCalendarPickerPrevTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <button {...mergeReactProps(ctx.api.getPrevTriggerProps(), rest)}>{children}</button>
}

export interface XhCalendarPickerNextTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 下一页按钮：按当前层级往后翻一页（日期层是一个月）。 */
export function XhCalendarPickerNextTrigger({ children, ...rest }: XhCalendarPickerNextTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <button {...mergeReactProps(ctx.api.getNextTriggerProps(), rest)}>{children}</button>
}

export interface XhCalendarPickerNextYearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 大步往后翻按钮：日期层翻一年，其余层级一次翻十页。 */
export function XhCalendarPickerNextYearTrigger({ children, ...rest }: XhCalendarPickerNextYearTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <button {...mergeReactProps(ctx.api.getNextYearTriggerProps(), rest)}>{children}</button>
}

export interface XhCalendarPickerHeadingProps extends ComponentPropsWithRef<'div'> {
  /** 属于第几个面板，默认 0。单面板时不必写。 */
  index?: number
}
/** 有内容时使用内容，否则渲染本面板的标题。 */
export function XhCalendarPickerHeading({ index = 0, children, ...rest }: XhCalendarPickerHeadingProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const api = ctx.api
  return (
    <div {...mergeReactProps(api.getHeadingProps({ index }), rest)}>
      {children ?? (api.panels[index]?.headingLabel ?? api.headingLabel)}
    </div>
  )
}

export interface XhCalendarPickerHeadingYearTriggerProps extends ComponentPropsWithRef<'button'> {
  /** 属于第几个面板，默认 0。单面板时不必写。 */
  index?: number
}
/** 有内容时使用内容，否则渲染标题中年份的部分；年视图下它是整个十年跨度。 */
export function XhCalendarPickerHeadingYearTrigger({ index = 0, children, ...rest }: XhCalendarPickerHeadingYearTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const api = ctx.api
  return (
    <button {...mergeReactProps(api.getHeadingYearTriggerProps({ index }), rest)}>
      {children ?? api.panels[index]?.headingYear}
    </button>
  )
}

export interface XhCalendarPickerHeadingMonthTriggerProps extends ComponentPropsWithRef<'button'> {
  /** 属于第几个面板，默认 0。单面板时不必写。 */
  index?: number
}
/** 面板标题里的月份按钮：index 选第几块面板，不写内容时显示该面板的月份名。 */
export function XhCalendarPickerHeadingMonthTrigger({ index = 0, children, ...rest }: XhCalendarPickerHeadingMonthTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const api = ctx.api
  return (
    <button {...mergeReactProps(api.getHeadingMonthTriggerProps({ index }), rest)}>
      {children ?? api.panels[index]?.headingMonth}
    </button>
  )
}

export interface XhCalendarPickerGridProps extends ComponentPropsWithRef<'div'> {
  /** 属于第几个面板，默认 0。单面板时不必写。 */
  index?: number
}
/** 日期网格：index 选第几块面板；第一块把 ref 交给上下文，键盘在它上面收口。 */
export function XhCalendarPickerGrid({ index = 0, children, ...rest }: XhCalendarPickerGridProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getGridProps({ index }),
        rest,
        // 键盘在首个网格上收口；其余面板只渲染，方向键仍能跨面板走（落点按值现查）
        index === 0 ? { ref: (el: HTMLDivElement | null) => { ctx.gridRef.current = el } } : {},
      )}
    >
      {children}
    </div>
  )
}

export interface XhCalendarPickerGridHeadProps extends ComponentPropsWithRef<'div'> {}
/** 网格表头：星期名所在的行。 */
export function XhCalendarPickerGridHead({ children, ...rest }: XhCalendarPickerGridHeadProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <div {...mergeReactProps(ctx.api.getGridHeadProps(), rest)}>{children}</div>
}

export interface XhCalendarPickerGridBodyProps extends ComponentPropsWithRef<'div'> {}
/** 网格主体：各周的格子所在的容器。 */
export function XhCalendarPickerGridBody({ children, ...rest }: XhCalendarPickerGridBodyProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <div {...mergeReactProps(ctx.api.getGridBodyProps(), rest)}>{children}</div>
}

export interface XhCalendarPickerWeekRowProps extends ComponentPropsWithRef<'div'> {}
/** 表头行与日期行共用同一个 role=row。 */
export function XhCalendarPickerWeekRow({ children, ...rest }: XhCalendarPickerWeekRowProps): ReactNode {
  const ctx = useCalendarPickerContext()
  return <div {...mergeReactProps(ctx.api.getWeekRowProps(), rest)}>{children}</div>
}

export interface XhCalendarPickerWeekNumberProps extends ComponentPropsWithRef<'span'> {
  /** 该行行首那一天的 ISO 串。 */
  value: string
}
/** 有内容时使用内容，否则显示该行的周序号。 */
export function XhCalendarPickerWeekNumber({ value, children, ...rest }: XhCalendarPickerWeekNumberProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const api = ctx.api
  return (
    <span {...mergeReactProps(api.getWeekNumberProps({ value }), rest)}>
      {children ?? api.getWeekNumberText({ value })}
    </span>
  )
}

export interface XhCalendarPickerWeekDayProps extends Omit<ComponentPropsWithRef<'span'>, 'value'> {
  /** 列序 0-6，兼收字符串。 */
  value: number | string
}
/** 星期名：value 是星期序号，不写内容时显示 connect 给的星期标签。 */
export function XhCalendarPickerWeekDay({ value, children, ...rest }: XhCalendarPickerWeekDayProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const api = ctx.api
  const index = Number(value)
  return (
    <span {...mergeReactProps(api.getWeekDayProps({ value: index }), rest)}>
      {children ?? api.weekDays[index]?.label}
    </span>
  )
}

export interface XhCalendarPickerCellProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** ISO 日期串。 */
  value: string
  /**
   * 属于第几个面板，默认 0。多面板时必须提供：同一天会同时出现在两个面板中
   * （8 月末的几天也铺在 9 月的首行），是否为本月只有连同面板一起看才能判定。
   */
  index?: number
}
/** 不上报格子卸载，翻月后由状态机按聚焦日重新落点。 */
export function XhCalendarPickerCell({ value, index = 0, children, ...rest }: XhCalendarPickerCellProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const cell = useMemo(() => ({ value, index }), [value, index])
  return (
    <CalendarPickerCellProvider value={cell}>
      <div {...mergeReactProps(ctx.api.getCellProps(cell), rest)}>{children}</div>
    </CalendarPickerCellProvider>
  )
}

export interface XhCalendarPickerCellTriggerProps extends ComponentPropsWithRef<'div'> {}
/** 单元格的可交互层：取当前格子的上下文，把 onFocus 装成原生监听（聚焦上报不冒泡）。 */
export function XhCalendarPickerCellTrigger({ children, ...rest }: XhCalendarPickerCellTriggerProps): ReactNode {
  const ctx = useCalendarPickerContext()
  const cell = useCalendarPickerCellContext()
  // 格子的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(
    ctx.api.getCellTriggerProps(cell),
    ['onFocus'],
  )
  return (
    <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children}
    </div>
  )
}
