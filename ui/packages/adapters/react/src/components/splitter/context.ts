/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SplitterContext } from './use-splitter'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SplitterContext>('[xh] Splitter 部件必须用在 XhSplitterRoot 内')

export const SplitterProvider = ctx.context

export const useSplitterContext = ctx.use
