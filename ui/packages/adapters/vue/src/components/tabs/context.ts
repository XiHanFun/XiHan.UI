/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TabsContext } from './use-tabs'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TabsContext>('xh-tabs', '[xh] Tabs 部件必须用在 XhTabsRoot 内')

export const provideTabs = ctx.provide

export const useTabsContext = ctx.use
