/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ReasoningContext } from './use-reasoning'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ReasoningContext>('xh-reasoning', '[xh] Reasoning 部件必须用在 XhReasoningRoot 内')

export const provideReasoning = ctx.provide

export const useReasoningContext = ctx.use
