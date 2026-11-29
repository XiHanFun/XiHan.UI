/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { GridListRowProps } from '@xihan-ui/headless'
import type { GridListContext } from './use-grid-list'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<GridListContext>('[xh] GridList 部件必须用在 XhGridListRoot 内')
const rowCtx = createStrictContext<GridListRowProps>('[xh] GridList 行子部件必须用在 XhGridListRow 内')

export const GridListProvider = ctx.context
export const GridListRowProvider = rowCtx.context

export const useGridListContext = ctx.use

export const useGridListRow = rowCtx.use
