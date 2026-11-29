/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { DateFieldContext } from './use-date-field'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DateFieldContext>('xh-date-field', '[xh] DateField 部件必须用在 XhDateFieldRoot 内')

export const provideDateField = ctx.provide

export const useDateFieldContext = ctx.use
