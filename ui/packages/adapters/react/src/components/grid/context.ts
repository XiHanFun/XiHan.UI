/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { GridApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface GridContext {
  api: GridApi
}

const ctx = createStrictContext<GridContext>('[xh] Grid 部件必须用在 XhGridRoot 内')

export const GridProvider = ctx.context

export const useGridContext = ctx.use
