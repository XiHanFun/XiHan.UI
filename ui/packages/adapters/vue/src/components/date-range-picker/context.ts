/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CalendarCellProps, DatePickerTimeUnit, DateRangePickerEndIndex } from '@xihan-ui/headless'
import type { ComputedRef, InjectionKey } from 'vue'
import type { DateRangePickerContext } from './use-date-range-picker'
import { computed, inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
export interface DateRangePickerCellContext {
  cell: ComputedRef<CalendarCellProps>
}

/** 分段容器声明的组号，供组内的段位与隐藏输入认领起止两组之一。 */
export interface DateRangePickerSegmentGroupContext {
  /** 0 是起点组，1 是终点组。 */
  index: ComputedRef<0 | 1>
}

/** 日历声明的面板号，供面板内的标题、网格与格子认领自己属于并排的第几张。 */
export interface DateRangePickerPanelContext {
  index: ComputedRef<number>
}

/** 时间组声明的端号，供组内的小标题、时间列与时间项认领起止之一。 */
export interface DateRangePickerColumnGroupContext {
  /** 0 是起点组，1 是终点组。 */
  index: ComputedRef<DateRangePickerEndIndex>
}

/** 时间列声明的单位，供列里的时间项认领。 */
export interface DateRangePickerTimeColumnContext {
  unit: ComputedRef<DatePickerTimeUnit>
}

const ctx = createStrictContext<DateRangePickerContext>('xh-date-range-picker', '[xh] DateRangePicker 部件必须用在 XhDateRangePickerRoot 内')
const cellCtx = createStrictContext<DateRangePickerCellContext>('xh-date-range-picker-cell', '[xh] DateRangePicker 日期触发器必须用在 XhDateRangePickerCell 内')
const SEGMENT_GROUP_KEY: InjectionKey<DateRangePickerSegmentGroupContext> = Symbol.for('xh-date-range-picker-segment-group')
const PANEL_KEY: InjectionKey<DateRangePickerPanelContext> = Symbol.for('xh-date-range-picker-panel')
const columnGroupCtx = createStrictContext<DateRangePickerColumnGroupContext>('xh-date-range-picker-column-group', '[xh] DateRangePicker 的时间列与小标题要放在 XhDateRangePickerColumnGroup 里')
const timeColumnCtx = createStrictContext<DateRangePickerTimeColumnContext>('xh-date-range-picker-time-column', '[xh] XhDateRangePickerTimeItem 要放在 XhDateRangePickerTimeColumn 里')

/** 没有分段容器时的组号，段位与隐藏输入落到起点组。 */
const START_GROUP: DateRangePickerSegmentGroupContext = { index: computed<0 | 1>(() => 0) }

/** 日历未声明面板号时的落点，与单面板时一致。 */
const FIRST_PANEL: DateRangePickerPanelContext = { index: computed(() => 0) }

export const provideDateRangePicker = ctx.provide

export const useDateRangePickerContext = ctx.use

export const provideDateRangePickerCell = cellCtx.provide

export const useDateRangePickerCellContext = cellCtx.use

/** 分段容器把自己的组号提供给组内的段位与隐藏输入。 */
export function provideDateRangePickerSegmentGroup(ctx: DateRangePickerSegmentGroupContext): void {
  provide(SEGMENT_GROUP_KEY, ctx)
}

/** 取所在分段容器的组号；没有分段容器时落到起点组。 */
export function useDateRangePickerSegmentGroupContext(): DateRangePickerSegmentGroupContext {
  return inject(SEGMENT_GROUP_KEY, START_GROUP)
}

/** 日历把自己的面板号提供给面板里的标题、网格与格子。 */
export function provideDateRangePickerPanel(ctx: DateRangePickerPanelContext): void {
  provide(PANEL_KEY, ctx)
}

/** 取所在日历的面板号；没有声明时落到第 0 张面板。 */
export function useDateRangePickerPanelContext(): DateRangePickerPanelContext {
  return inject(PANEL_KEY, FIRST_PANEL)
}

export const provideDateRangePickerColumnGroup = columnGroupCtx.provide

export const useDateRangePickerColumnGroupContext = columnGroupCtx.use

export const provideDateRangePickerTimeColumn = timeColumnCtx.provide

export const useDateRangePickerTimeColumnContext = timeColumnCtx.use
