/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { GraphChartContext } from './use-graph-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<GraphChartContext>('xh-graph-chart', '[xh] GraphChart 部件必须用在 XhGraphChartRoot 内')

export const provideGraphChart = ctx.provide

export const useGraphChartContext = ctx.use
