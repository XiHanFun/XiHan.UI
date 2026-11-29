/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimePickerColumnUnit } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { TimePickerContext } from './use-time-picker'
import { createStrictContext } from '../../runtime/strict-context'

/** 列声明的单位，供列内选项取到自己所属的列。 */
export interface TimePickerColumnContext {
  unit: ComputedRef<TimePickerColumnUnit>
}

const ctx = createStrictContext<TimePickerContext>('xh-time-picker', '[xh] TimePicker 部件必须用在 XhTimePickerRoot 内')
const columnCtx = createStrictContext<TimePickerColumnContext>('xh-time-picker-column', '[xh] TimePicker 选项必须用在 XhTimePickerColumn 内')

export const provideTimePicker = ctx.provide

export const useTimePickerContext = ctx.use

export const provideTimePickerColumn = columnCtx.provide

export const useTimePickerColumnContext = columnCtx.use

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface TimePickerTagContext {
  value: () => string
}

const tagCtx = createStrictContext<TimePickerTagContext>('xh-time-picker-tag', '[xh] TimePicker 标签子部件必须用在 XhTimePickerTag 内')

export const provideTimePickerTag = tagCtx.provide

export const useTimePickerTagContext = tagCtx.use
