/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PaginationContext } from './use-pagination'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PaginationContext>('xh-pagination', '[xh] Pagination 部件必须用在 XhPaginationRoot 内')

export const providePagination = ctx.provide

export const usePaginationContext = ctx.use
