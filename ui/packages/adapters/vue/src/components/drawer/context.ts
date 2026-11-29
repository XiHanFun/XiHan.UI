/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { DrawerContext } from './use-drawer'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DrawerContext>('xh-drawer', '[xh] Drawer 部件必须用在 XhDrawerRoot 内')

export const provideDrawer = ctx.provide

export const useDrawerContext = ctx.use
