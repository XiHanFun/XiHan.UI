/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { GridApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface GridContext {
  api: ComputedRef<GridApi>
}

const ctx = createStrictContext<GridContext>('xh-grid', '[xh] Grid 部件必须用在 XhGridRoot 内')

export const provideGrid = ctx.provide

export const useGridContext = ctx.use
