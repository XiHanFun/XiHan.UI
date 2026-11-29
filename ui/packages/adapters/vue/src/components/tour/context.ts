/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TourContext } from './use-tour'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TourContext>('xh-tour', '[xh] Tour 部件必须用在 XhTourRoot 内')

export const provideTour = ctx.provide

export const useTourContext = ctx.use
