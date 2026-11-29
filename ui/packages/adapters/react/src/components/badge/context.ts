/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { BadgeApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface BadgeContext {
  api: BadgeApi
}

const ctx = createStrictContext<BadgeContext>('[xh] Badge 部件必须用在 XhBadgeRoot 内')

export const BadgeProvider = ctx.context

export const useBadgeContext = ctx.use
