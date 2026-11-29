/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AvatarContext } from './use-avatar'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AvatarContext>('xh-avatar', '[xh] Avatar 部件必须用在 XhAvatarRoot 内')

export const provideAvatar = ctx.provide

export const useAvatarContext = ctx.use
