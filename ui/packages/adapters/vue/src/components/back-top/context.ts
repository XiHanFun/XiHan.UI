/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { BackTopContext } from './use-back-top'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<BackTopContext>('xh-back-top', '[xh] BackTop 部件必须用在 XhBackTopRoot 内')

export const provideBackTop = ctx.provide

export const useBackTopContext = ctx.use
