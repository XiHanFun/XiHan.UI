/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AnchorContext } from './use-anchor'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AnchorContext>('xh-anchor', '[xh] Anchor 部件必须用在 XhAnchorRoot 内')

export const provideAnchor = ctx.provide

export const useAnchorContext = ctx.use
