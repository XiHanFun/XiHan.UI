/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ListApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface ListContext {
  api: ComputedRef<ListApi>
}

const ctx = createStrictContext<ListContext>('xh-list', '[xh] List 部件必须用在 XhListRoot 内')

export const provideList = ctx.provide

export const useListContext = ctx.use
