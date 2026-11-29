/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MenuAnyItemProps, MenuGroupProps } from '@xihan-ui/headless'
import type { MenuContext } from './use-menu'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MenuContext>('[xh] Menu 部件必须用在 XhMenuRoot 内')

export const MenuProvider = ctx.context

export const useMenuContext = ctx.use

/** 条目声明的值与禁用，供 item-text / item-indicator / item-description 复用同一份声明。 */
const itemCtx = createStrictContext<MenuAnyItemProps>('[xh] Menu 条目子部件必须用在 XhMenuItem / XhMenuCheckboxItem / XhMenuRadioItem 内')

export const MenuItemProvider = itemCtx.context

export const useMenuItemContext = itemCtx.use

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
const groupCtx = createStrictContext<MenuGroupProps>('[xh] Menu 分组标题必须用在 XhMenuGroup 内')

export const MenuGroupProvider = groupCtx.context

export const useMenuGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父菜单与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface MenuSubHandle {
  parent: MenuContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<MenuSubHandle>('[xh] MenuSubTrigger 必须用在 XhMenuSub 内')

export const MenuSubProvider = subCtx.context

export const useMenuSubContext = subCtx.use
