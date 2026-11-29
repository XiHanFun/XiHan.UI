/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { QuestionFlowContext } from './use-question-flow'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<QuestionFlowContext>('[xh] QuestionFlow 部件必须用在 XhQuestionFlowRoot 内')

export const QuestionFlowProvider = ctx.context

export const useQuestionFlowContext = ctx.use
