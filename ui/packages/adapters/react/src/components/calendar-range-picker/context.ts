/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CalendarCellProps } from '@xihan-ui/headless'
import type { CalendarRangePickerContext } from './use-calendar-range-picker'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CalendarRangePickerContext>('[xh] CalendarRangePicker 部件必须用在 XhCalendarRangePickerRoot 内')
/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
const cellCtx = createStrictContext<CalendarCellProps>('[xh] CalendarRangePicker 日期触发器必须用在 XhCalendarRangePickerCell 内')

export const CalendarRangePickerProvider = ctx.context
export const CalendarRangePickerCellProvider = cellCtx.context

export const useCalendarRangePickerContext = ctx.use

export const useCalendarRangePickerCellContext = cellCtx.use
