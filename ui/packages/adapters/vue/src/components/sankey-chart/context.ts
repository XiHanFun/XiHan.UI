/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SankeyChartContext } from './use-sankey-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SankeyChartContext>('xh-sankey-chart', '[xh] SankeyChart 部件必须用在 XhSankeyChartRoot 内')

export const provideSankeyChart = ctx.provide

export const useSankeyChartContext = ctx.use
