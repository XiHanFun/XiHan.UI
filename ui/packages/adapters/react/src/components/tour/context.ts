/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { TourContext } from './use-tour'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TourContext>('[xh] Tour 部件必须用在 XhTourRoot 内')

export const TourProvider = ctx.context

export const useTourContext = ctx.use
