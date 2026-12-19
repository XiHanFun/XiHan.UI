/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CalendarCellProps } from '@xihan-ui/headless'
import type { ComputedRef, InjectionKey } from 'vue'
import type { DatePickerContext } from './use-date-picker'
import { computed, inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

/** 格子声明的那一天，供 cell-trigger 复用同一份声明（作者只写一次 value）。 */
export interface DatePickerCellContext {
  cell: ComputedRef<CalendarCellProps>
}

/** 日历声明的面板号，供面板内的标题、网格与格子认领自己属于并排的第几张。 */
export interface DatePickerPanelContext {
  index: ComputedRef<number>
}

const ctx = createStrictContext<DatePickerContext>('xh-date-picker', '[xh] DatePicker 部件必须用在 XhDatePickerRoot 内')
const cellCtx = createStrictContext<DatePickerCellContext>('xh-date-picker-cell', '[xh] DatePicker 日期触发器必须用在 XhDatePickerCell 内')
const PANEL_KEY: InjectionKey<DatePickerPanelContext> = Symbol.for('xh-date-picker-panel')

/** 日历未声明面板号时的落点，与单面板时一致。 */
const FIRST_PANEL: DatePickerPanelContext = { index: computed(() => 0) }

export const provideDatePicker = ctx.provide

export const useDatePickerContext = ctx.use

export const provideDatePickerCell = cellCtx.provide

export const useDatePickerCellContext = cellCtx.use

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface DatePickerTagContext {
  value: () => string
}

const tagCtx = createStrictContext<DatePickerTagContext>('xh-date-picker-tag', '[xh] DatePicker 标签子部件必须用在 XhDatePickerTag 内')

export const provideDatePickerTag = tagCtx.provide

export const useDatePickerTagContext = tagCtx.use

/** 向后代提供所在日历面板的序号。 */
export function provideDatePickerPanel(ctx: DatePickerPanelContext): void {
  provide(PANEL_KEY, ctx)
}

/** 读取所在日历面板的序号；不在日历里时取首个面板。 */
export function useDatePickerPanelContext(): DatePickerPanelContext {
  return inject(PANEL_KEY, FIRST_PANEL)
}
