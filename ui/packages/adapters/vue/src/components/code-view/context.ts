/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CodeViewContext } from './use-code-view'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CodeViewContext>('xh-code-view', '[xh] CodeView 部件必须用在 XhCodeViewRoot 内')

export const provideCodeView = ctx.provide

export const useCodeViewContext = ctx.use
