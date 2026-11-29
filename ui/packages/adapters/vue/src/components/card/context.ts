/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CardApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface CardContext {
  api: ComputedRef<CardApi>
}

const ctx = createStrictContext<CardContext>('xh-card', '[xh] Card 部件必须用在 XhCardRoot 内')

export const provideCard = ctx.provide

export const useCardContext = ctx.use
