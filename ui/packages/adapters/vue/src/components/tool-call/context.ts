/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ToolCallContext } from './use-tool-call'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ToolCallContext>('xh-tool-call', '[xh] ToolCall 部件必须用在 XhToolCallRoot 内')

export const provideToolCall = ctx.provide

export const useToolCallContext = ctx.use
