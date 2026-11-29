/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PasswordInputContext } from './use-password-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PasswordInputContext>('xh-password-input', '[xh] PasswordInput 部件必须用在 XhPasswordInputRoot 内')

export const providePasswordInput = ctx.provide

export const usePasswordInputContext = ctx.use
