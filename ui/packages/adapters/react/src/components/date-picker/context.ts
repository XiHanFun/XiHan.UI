/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CalendarCellProps, DatePickerTimeUnit } from '@xihan-ui/headless'
import type { DatePickerContext } from './use-date-picker'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DatePickerContext>('[xh] DatePicker 部件必须用在 XhDatePickerRoot 内')
/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
const cellCtx = createStrictContext<CalendarCellProps>('[xh] DatePicker 日期触发器必须用在 XhDatePickerCell 内')
/** 日历未声明面板号时的落点，与单面板时一致。 */
const PanelCtx = createContext<number>(0)
const tagCtx = createStrictContext<string>('[xh] DatePicker 标签子部件必须用在 XhDatePickerTag 内')
/** 时间项所在那一列的单位，由 XhDatePickerTimeColumn 提供。 */
const timeunitCtx = createStrictContext<DatePickerTimeUnit>('[xh] XhDatePickerTimeItem 要放在 XhDatePickerTimeColumn 里')

export const DatePickerProvider = ctx.context
export const DatePickerCellProvider = cellCtx.context
export const DatePickerPanelProvider = PanelCtx
export const DatePickerTagProvider = tagCtx.context
export const DatePickerTimeUnitProvider = timeunitCtx.context

export const useDatePickerContext = ctx.use

export const useDatePickerCellContext = cellCtx.use

/** 读取所在日历面板的序号；没写 index 的标题、网格与格子靠它跟随所在的日历。 */
export function useDatePickerPanelContext(): number {
  return useContext(PanelCtx)
}

export const useDatePickerTagContext = tagCtx.use

export const useDatePickerTimeUnitContext = timeunitCtx.use
