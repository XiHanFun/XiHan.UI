/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AvatarGroupApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface AvatarGroupContext {
  api: AvatarGroupApi
}

const ctx = createStrictContext<AvatarGroupContext>('[xh] AvatarGroup 部件必须用在 XhAvatarGroupRoot 内')

export const AvatarGroupProvider = ctx.context

export const useAvatarGroupContext = ctx.use
