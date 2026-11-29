/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { StatisticApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface StatisticContext {
  api: StatisticApi
}

const ctx = createStrictContext<StatisticContext>('[xh] Statistic 部件必须用在 XhStatisticRoot 内')

export const StatisticProvider = ctx.context

export const useStatisticContext = ctx.use
