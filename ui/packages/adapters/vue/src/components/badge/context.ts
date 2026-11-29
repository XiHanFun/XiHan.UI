/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { BadgeApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface BadgeContext {
  api: ComputedRef<BadgeApi>
}

const ctx = createStrictContext<BadgeContext>('xh-badge', '[xh] Badge 部件必须用在 XhBadgeRoot 内')

export const provideBadge = ctx.provide

export const useBadgeContext = ctx.use
