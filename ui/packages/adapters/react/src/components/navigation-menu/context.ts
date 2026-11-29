/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { NavigationMenuContext } from './use-navigation-menu'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<NavigationMenuContext>('[xh] NavigationMenu 部件必须用在 XhNavigationMenuRoot 内')

export const NavigationMenuProvider = ctx.context

export const useNavigationMenuContext = ctx.use
