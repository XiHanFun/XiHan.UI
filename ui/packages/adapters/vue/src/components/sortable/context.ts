/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SortableContext } from './use-sortable'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SortableContext>('xh-sortable', '[xh] Sortable 部件必须用在 XhSortableRoot 内')

export const provideSortable = ctx.provide

export const useSortableContext = ctx.use
