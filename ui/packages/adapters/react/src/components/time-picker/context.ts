/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimePickerColumnUnit } from '@xihan-ui/headless'
import type { TimePickerContext } from './use-time-picker'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TimePickerContext>('[xh] TimePicker 部件必须用在 XhTimePickerRoot 内')
/** 列声明的单位，供列内选项取到自己所属的列。 */
const columnCtx = createStrictContext<TimePickerColumnUnit>('[xh] TimePicker 选项必须用在 XhTimePickerColumn 内')
const tagCtx = createStrictContext<string>('[xh] TimePicker 标签子部件必须用在 XhTimePickerTag 内')

export const TimePickerProvider = ctx.context
export const TimePickerColumnProvider = columnCtx.context
export const TimePickerTagProvider = tagCtx.context

export const useTimePickerContext = ctx.use

export const useTimePickerColumnContext = columnCtx.use

export const useTimePickerTagContext = tagCtx.use
