/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SankeyChartContext } from './use-sankey-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SankeyChartContext>('[xh] SankeyChart 部件必须用在 XhSankeyChartRoot 内')

export const SankeyChartProvider = ctx.context

export const useSankeyChartContext = ctx.use
