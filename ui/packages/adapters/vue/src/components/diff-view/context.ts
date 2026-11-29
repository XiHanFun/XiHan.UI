/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { DiffViewContext } from './use-diff-view'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DiffViewContext>('xh-diff-view', '[xh] DiffView 部件必须用在 XhDiffViewRoot 内')

export const provideDiffView = ctx.provide

export const useDiffViewContext = ctx.use
