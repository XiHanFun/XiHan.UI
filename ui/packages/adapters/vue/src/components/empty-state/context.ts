/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { EmptyStateContext } from './use-empty-state'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<EmptyStateContext>('xh-empty-state', '[xh] EmptyState 部件必须用在 XhEmptyStateRoot 内')

export const provideEmptyState = ctx.provide

export const useEmptyStateContext = ctx.use
