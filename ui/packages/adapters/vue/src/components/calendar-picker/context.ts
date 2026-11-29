/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CalendarCellProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { CalendarPickerContext } from './use-calendar-picker'
import { createStrictContext } from '../../runtime/strict-context'

/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
export interface CalendarPickerCellContext {
  cell: ComputedRef<CalendarCellProps>
}

const ctx = createStrictContext<CalendarPickerContext>('xh-calendar-picker', '[xh] CalendarPicker 部件必须用在 XhCalendarPickerRoot 内')
const cellCtx = createStrictContext<CalendarPickerCellContext>('xh-calendar-picker-cell', '[xh] CalendarPicker 日期触发器必须用在 XhCalendarPickerCell 内')

export const provideCalendarPicker = ctx.provide

export const useCalendarPickerContext = ctx.use

export const provideCalendarPickerCell = cellCtx.provide

export const useCalendarPickerCellContext = cellCtx.use
