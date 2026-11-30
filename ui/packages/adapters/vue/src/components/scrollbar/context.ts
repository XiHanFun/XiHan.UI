/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ScrollbarContext } from './use-scrollbar'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ScrollbarContext>('xh-scrollbar', '[xh] Scrollbar 部件必须用在 XhScrollbarRoot 内')

export const provideScrollbar = ctx.provide

export const useScrollbarContext = ctx.use
