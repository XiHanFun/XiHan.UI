/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimePickerColumnUnit, TimeRangePickerEndIndex } from '@xihan-ui/headless'
import type { ComputedRef, InjectionKey } from 'vue'
import type { TimeRangePickerContext } from './use-time-range-picker'
import { computed, inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

/** 段位容器与时列外壳声明的端号，供组内的段位、列与选项认领自己属于起点还是终点。 */
export interface TimeRangePickerEndContext {
  /** 0 是起点组，1 是终点组。 */
  index: ComputedRef<TimeRangePickerEndIndex>
}

/** 列声明的单位，供列内选项取到自己所属的列。 */
export interface TimeRangePickerColumnContext {
  unit: ComputedRef<TimePickerColumnUnit>
}

const ctx = createStrictContext<TimeRangePickerContext>('xh-time-range-picker', '[xh] TimeRangePicker 部件必须用在 XhTimeRangePickerRoot 内')
const END_KEY: InjectionKey<TimeRangePickerEndContext> = Symbol.for('xh-time-range-picker-end')
const columnCtx = createStrictContext<TimeRangePickerColumnContext>('xh-time-range-picker-column', '[xh] TimeRangePicker 选项必须用在 XhTimeRangePickerColumn 内')

/** 没有段位容器 / 时列外壳时的端号，落到起点组。 */
const START_END: TimeRangePickerEndContext = { index: computed<TimeRangePickerEndIndex>(() => 0) }

export const provideTimeRangePicker = ctx.provide

export const useTimeRangePickerContext = ctx.use

export function provideTimeRangePickerEnd(ctx: TimeRangePickerEndContext): void {
  provide(END_KEY, ctx)
}

export function useTimeRangePickerEndContext(): TimeRangePickerEndContext {
  return inject(END_KEY, START_END)
}

export const provideTimeRangePickerColumn = columnCtx.provide

export const useTimeRangePickerColumnContext = columnCtx.use
