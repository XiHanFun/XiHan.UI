/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MenubarAnyItemProps, MenubarContentProps, MenubarGroupProps } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { MenubarContext } from './use-menubar'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MenubarContext>('[xh] Menubar 部件必须用在 XhMenubarRoot 内')

export const MenubarProvider = ctx.context

export const useMenubarContext = ctx.use

/** 某一项菜单声明的身份，供它的 content 与 arrow 取到同一个值（两者与 trigger 依靠它互相认领）。 */
const MenuCtx = createContext<MenubarContentProps | undefined>(undefined)

export const MenubarMenuProvider = MenuCtx

/** 取所属菜单项的身份，不在 positioner 内时返回 null（此时 content 须自带 value）。 */
export function useMenubarMenuContext(): MenubarContentProps | null {
  return useContext(MenuCtx) ?? null
}

/** positioner 交给 content 的回写口：content 挂载后写回内容节点、退场闸门写回呈现与否。 */
export interface MenubarPositionerLink {
  /** 这张菜单的内容节点：positioner 按它配自绘条。 */
  contentRef: RefObject<HTMLElement | null>
  /** 这张菜单此刻是否呈现（展开中，或退场还没播完）：positioner 据此决定建不建视觉桥。 */
  setPresent: (present: boolean) => void
}

const PositionerCtx = createContext<MenubarPositionerLink | undefined>(undefined)

export const MenubarPositionerProvider = PositionerCtx

/** 取外层 positioner 的回写口，不在 positioner 内时返回 null。 */
export function useMenubarPositionerContext(): MenubarPositionerLink | null {
  return useContext(PositionerCtx) ?? null
}

/** 条目声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
const itemCtx = createStrictContext<MenubarAnyItemProps>('[xh] Menubar 条目子部件必须用在 XhMenubarItem / XhMenubarCheckboxItem / XhMenubarRadioItem 内')

export const MenubarItemProvider = itemCtx.context

export const useMenubarItemContext = itemCtx.use

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
const groupCtx = createStrictContext<MenubarGroupProps>('[xh] Menubar 分组标题必须用在 XhMenubarGroup 内')

export const MenubarGroupProvider = groupCtx.context

export const useMenubarGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父菜单栏与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface MenubarSubHandle {
  parent: MenubarContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<MenubarSubHandle>('[xh] MenubarSubTrigger 必须用在 XhMenubarSub 内')

export const MenubarSubProvider = subCtx.context

export const useMenubarSubContext = subCtx.use
