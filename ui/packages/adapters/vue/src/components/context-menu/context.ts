/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ContextMenuAnyItemProps, ContextMenuGroupProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { ContextMenuContext } from './use-context-menu'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
export interface ContextMenuItemContext {
  item: ComputedRef<ContextMenuAnyItemProps>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface ContextMenuGroupContext {
  group: ComputedRef<ContextMenuGroupProps>
}

const ctx = createStrictContext<ContextMenuContext>('xh-context-menu', '[xh] ContextMenu 部件必须用在 XhContextMenuRoot 内')
const itemCtx = createStrictContext<ContextMenuItemContext>('xh-context-menu-item', '[xh] ContextMenu 条目子部件必须用在 XhContextMenuItem / XhContextMenuCheckboxItem / XhContextMenuRadioItem 内')
const groupCtx = createStrictContext<ContextMenuGroupContext>('xh-context-menu-group', '[xh] ContextMenu 分组标题必须用在 XhContextMenuGroup 内')

export const provideContextMenu = ctx.provide

export const useContextMenuContext = ctx.use

export const provideContextMenuItem = itemCtx.provide

export const useContextMenuItemContext = itemCtx.use

export const provideContextMenuGroup = groupCtx.provide

export const useContextMenuGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父上下文菜单与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface ContextMenuSubHandle {
  parent: ContextMenuContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<ContextMenuSubHandle>('xh-context-menu-sub', '[xh] ContextMenuSubTrigger 必须用在 XhContextMenuSub 内')

export const provideContextMenuSub = subCtx.provide

export const useContextMenuSubContext = subCtx.use
