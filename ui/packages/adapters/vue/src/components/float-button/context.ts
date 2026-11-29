/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FloatButtonContext } from './use-float-button'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FloatButtonContext>('xh-float-button', '[xh] FloatButton 部件必须用在 XhFloatButtonRoot 内')

export const provideFloatButton = ctx.provide

export const useFloatButtonContext = ctx.use
