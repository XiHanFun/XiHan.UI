/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimePickerColumnUnit, TimeRangePickerEndIndex } from '@xihan-ui/headless'
import type { TimeRangePickerContext } from './use-time-range-picker'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TimeRangePickerContext>('[xh] TimeRangePicker 部件必须用在 XhTimeRangePickerRoot 内')
/** 段位容器与时列外壳声明的端号：0 是起点组，1 是终点组；没有容器时落到起点组。 */
const EndCtx = createContext<TimeRangePickerEndIndex>(0)
/** 列声明的单位，供列内选项取到自己所属的列。 */
const columnCtx = createStrictContext<TimePickerColumnUnit>('[xh] TimeRangePicker 选项必须用在 XhTimeRangePickerColumn 内')

export const TimeRangePickerProvider = ctx.context
export const TimeRangePickerEndProvider = EndCtx
export const TimeRangePickerColumnProvider = columnCtx.context

export const useTimeRangePickerContext = ctx.use

export function useTimeRangePickerEndContext(): TimeRangePickerEndIndex {
  return useContext(EndCtx)
}

export const useTimeRangePickerColumnContext = columnCtx.use
