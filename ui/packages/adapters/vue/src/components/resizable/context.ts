/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ResizableContext } from './use-resizable'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ResizableContext>('xh-resizable', '[xh] Resizable 部件必须用在 XhResizableRoot 内')

export const provideResizable = ctx.provide

export const useResizableContext = ctx.use
