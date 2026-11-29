/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MenuAnyItemProps, MenuGroupProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { MenuContext } from './use-menu'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text / item-indicator / item-description 等子部件复用同一份声明。 */
export interface MenuItemContext {
  item: ComputedRef<MenuAnyItemProps>
}

const ctx = createStrictContext<MenuContext>('xh-menu', '[xh] Menu 部件必须用在 XhMenuRoot 内')
const itemCtx = createStrictContext<MenuItemContext>('xh-menu-item', '[xh] Menu 条目子部件必须用在 XhMenuItem / XhMenuCheckboxItem / XhMenuRadioItem 内')

export const provideMenu = ctx.provide

export const useMenuContext = ctx.use

export const provideMenuItem = itemCtx.provide

export const useMenuItemContext = itemCtx.use

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface MenuGroupContext {
  group: ComputedRef<MenuGroupProps>
}

const groupCtx = createStrictContext<MenuGroupContext>('xh-menu-group', '[xh] Menu 分组标题必须用在 XhMenuGroup 内')

export const provideMenuGroup = groupCtx.provide

export const useMenuGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父菜单与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface MenuSubHandle {
  parent: MenuContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<MenuSubHandle>('xh-menu-sub', '[xh] MenuSubTrigger 必须用在 XhMenuSub 内')

export const provideMenuSub = subCtx.provide

export const useMenuSubContext = subCtx.use
