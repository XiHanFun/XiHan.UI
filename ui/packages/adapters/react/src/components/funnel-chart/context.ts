/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FunnelChartContext } from './use-funnel-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FunnelChartContext>('[xh] FunnelChart 部件必须用在 XhFunnelChartRoot 内')

export const FunnelChartProvider = ctx.context

export const useFunnelChartContext = ctx.use
