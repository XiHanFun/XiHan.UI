/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SkeletonContext } from './use-skeleton'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SkeletonContext>('xh-skeleton', '[xh] Skeleton 部件必须用在 XhSkeletonRoot 内')

export const provideSkeleton = ctx.provide

export const useSkeletonContext = ctx.use
