/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MarqueeApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface MarqueeContext {
  api: ComputedRef<MarqueeApi>
}

const ctx = createStrictContext<MarqueeContext>('xh-marquee', '[xh] Marquee 部件必须用在 XhMarqueeRoot 内')

export const provideMarquee = ctx.provide

export const useMarqueeContext = ctx.use
