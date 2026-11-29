/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PromptInputContext } from './use-prompt-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PromptInputContext>('xh-prompt-input', '[xh] PromptInput 部件必须用在 XhPromptInputRoot 内')

export const providePromptInput = ctx.provide

export const usePromptInputContext = ctx.use
