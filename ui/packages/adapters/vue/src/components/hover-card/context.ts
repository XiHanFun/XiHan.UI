/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { HoverCardContext } from './use-hover-card'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<HoverCardContext>('xh-hover-card', '[xh] HoverCard 部件必须用在 XhHoverCardRoot 内')

export const provideHoverCard = ctx.provide

export const useHoverCardContext = ctx.use
