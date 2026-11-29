/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { StatisticApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface StatisticContext {
  api: ComputedRef<StatisticApi>
}

const ctx = createStrictContext<StatisticContext>('xh-statistic', '[xh] Statistic 部件必须用在 XhStatisticRoot 内')

export const provideStatistic = ctx.provide

export const useStatisticContext = ctx.use
