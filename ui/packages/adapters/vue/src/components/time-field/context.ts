/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimeFieldContext } from './use-time-field'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TimeFieldContext>('xh-time-field', '[xh] TimeField 部件必须用在 XhTimeFieldRoot 内')

export const provideTimeField = ctx.provide

export const useTimeFieldContext = ctx.use
