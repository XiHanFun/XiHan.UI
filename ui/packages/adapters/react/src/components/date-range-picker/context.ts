/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CalendarCellProps, DatePickerTimeUnit, DateRangePickerEndIndex } from '@xihan-ui/headless'
import type { DateRangePickerContext } from './use-date-range-picker'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

/** 分段容器声明的组号：0 是起点组，1 是终点组。 */
export type DateRangePickerGroupIndex = 0 | 1

const ctx = createStrictContext<DateRangePickerContext>('[xh] DateRangePicker 部件必须用在 XhDateRangePickerRoot 内')
/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
const cellCtx = createStrictContext<CalendarCellProps>('[xh] DateRangePicker 日期触发器必须用在 XhDateRangePickerCell 内')
/** 没有分段容器时的组号，段位与隐藏输入落到起点组。 */
const SegmentGroupCtx = createContext<DateRangePickerGroupIndex>(0)
/** 日历未声明面板号时的落点，与单面板时一致。 */
const PanelCtx = createContext<number>(0)
/** 时间组声明的端号，供组内的小标题、时间列与时间项认领起止之一。 */
const columngroupCtx = createStrictContext<DateRangePickerEndIndex>('[xh] DateRangePicker 的时间列与小标题要放在 XhDateRangePickerColumnGroup 里')
/** 时间列声明的单位，供列里的时间项认领。 */
const timecolumnCtx = createStrictContext<DatePickerTimeUnit>('[xh] XhDateRangePickerTimeItem 要放在 XhDateRangePickerTimeColumn 里')

export const DateRangePickerProvider = ctx.context
export const DateRangePickerCellProvider = cellCtx.context
export const DateRangePickerSegmentGroupProvider = SegmentGroupCtx
export const DateRangePickerPanelProvider = PanelCtx
export const DateRangePickerColumnGroupProvider = columngroupCtx.context
export const DateRangePickerTimeColumnProvider = timecolumnCtx.context

export const useDateRangePickerContext = ctx.use

export const useDateRangePickerCellContext = cellCtx.use

/** 取所在分段容器声明的组号；没有分段容器时落到起点组。 */
export function useDateRangePickerSegmentGroupContext(): DateRangePickerGroupIndex {
  return useContext(SegmentGroupCtx)
}

/** 取所在日历声明的面板号；没有声明时落到第 0 张面板。 */
export function useDateRangePickerPanelContext(): number {
  return useContext(PanelCtx)
}

export const useDateRangePickerColumnGroupContext = columngroupCtx.use

export const useDateRangePickerTimeColumnContext = timecolumnCtx.use
