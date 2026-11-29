/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ContextMenuAnyItemProps, ContextMenuGroupProps } from '@xihan-ui/headless'
import type { ContextMenuContext } from './use-context-menu'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ContextMenuContext>('[xh] ContextMenu 部件必须用在 XhContextMenuRoot 内')

export const ContextMenuProvider = ctx.context

export const useContextMenuContext = ctx.use

/** 条目声明的值与禁用，供 item-text / item-indicator / item-description 复用同一份声明。 */
const itemCtx = createStrictContext<ContextMenuAnyItemProps>('[xh] ContextMenu 条目子部件必须用在 XhContextMenuItem / XhContextMenuCheckboxItem / XhContextMenuRadioItem 内')

export const ContextMenuItemProvider = itemCtx.context

export const useContextMenuItemContext = itemCtx.use

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
const groupCtx = createStrictContext<ContextMenuGroupProps>('[xh] ContextMenu 分组标题必须用在 XhContextMenuGroup 内')

export const ContextMenuGroupProvider = groupCtx.context

export const useContextMenuGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父上下文菜单与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface ContextMenuSubHandle {
  parent: ContextMenuContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<ContextMenuSubHandle>('[xh] ContextMenuSubTrigger 必须用在 XhContextMenuSub 内')

export const ContextMenuSubProvider = subCtx.context

export const useContextMenuSubContext = subCtx.use
