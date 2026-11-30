/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SkeletonContext } from './use-skeleton'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SkeletonContext>('[xh] Skeleton 部件必须用在 XhSkeletonRoot 内')

export const SkeletonProvider = ctx.context

export const useSkeletonContext = ctx.use
