/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TextFieldContext } from './use-text-field'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TextFieldContext>('xh-text-field', '[xh] TextField 部件必须用在 XhTextFieldRoot 内')

export const provideTextField = ctx.provide

export const useTextFieldContext = ctx.use
