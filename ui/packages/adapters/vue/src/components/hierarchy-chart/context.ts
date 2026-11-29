/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { HierarchyChartContext } from './use-hierarchy-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<HierarchyChartContext>('xh-hierarchy-chart', '[xh] HierarchyChart 部件必须用在 XhHierarchyChartRoot 内')

export const provideHierarchyChart = ctx.provide

export const useHierarchyChartContext = ctx.use
