/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SpinnerContext } from './use-spinner'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SpinnerContext>('xh-spinner', '[xh] Spinner 部件必须用在 XhSpinner 内')

export const provideSpinner = ctx.provide

export const useSpinnerContext = ctx.use
