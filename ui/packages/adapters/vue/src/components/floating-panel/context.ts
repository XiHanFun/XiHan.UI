/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FloatingPanelContext } from './use-floating-panel'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FloatingPanelContext>('xh-floating-panel', '[xh] FloatingPanel 部件必须用在 XhFloatingPanelRoot 内')

export const provideFloatingPanel = ctx.provide

export const useFloatingPanelContext = ctx.use
