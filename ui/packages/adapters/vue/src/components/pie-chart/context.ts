/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PieChartContext } from './use-pie-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PieChartContext>('xh-pie-chart', '[xh] PieChart 部件必须用在 XhPieChartRoot 内')

export const providePieChart = ctx.provide

export const usePieChartContext = ctx.use
