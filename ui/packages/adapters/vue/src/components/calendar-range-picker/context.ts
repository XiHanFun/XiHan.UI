/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CalendarCellProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { CalendarRangePickerContext } from './use-calendar-range-picker'
import { createStrictContext } from '../../runtime/strict-context'

/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
export interface CalendarRangePickerCellContext {
  cell: ComputedRef<CalendarCellProps>
}

const ctx = createStrictContext<CalendarRangePickerContext>('xh-calendar-range-picker', '[xh] CalendarRangePicker 部件必须用在 XhCalendarRangePickerRoot 内')
const cellCtx = createStrictContext<CalendarRangePickerCellContext>('xh-calendar-range-picker-cell', '[xh] CalendarRangePicker 日期触发器必须用在 XhCalendarRangePickerCell 内')

export const provideCalendarRangePicker = ctx.provide

export const useCalendarRangePickerContext = ctx.use

export const provideCalendarRangePickerCell = cellCtx.provide

export const useCalendarRangePickerCellContext = cellCtx.use
