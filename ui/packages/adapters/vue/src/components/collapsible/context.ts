/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CollapsibleContext } from './use-collapsible'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CollapsibleContext>('xh-collapsible', '[xh] Collapsible 部件必须用在 XhCollapsibleRoot 内')

export const provideCollapsible = ctx.provide

export const useCollapsibleContext = ctx.use
