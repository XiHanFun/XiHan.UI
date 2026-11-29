/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { RadarChartContext } from './use-radar-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<RadarChartContext>('xh-radar-chart', '[xh] RadarChart 部件必须用在 XhRadarChartRoot 内')

export const provideRadarChart = ctx.provide

export const useRadarChartContext = ctx.use
