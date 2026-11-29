/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { DescriptionsApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface DescriptionsContext {
  api: ComputedRef<DescriptionsApi>
}

const ctx = createStrictContext<DescriptionsContext>('xh-descriptions', '[xh] Descriptions 部件必须用在 XhDescriptionsRoot 内')

export const provideDescriptions = ctx.provide

export const useDescriptionsContext = ctx.use
