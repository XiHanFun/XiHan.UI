/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MenubarAnyItemProps, MenubarContentProps, MenubarGroupProps } from '@xihan-ui/headless'
import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { MenubarContext } from './use-menubar'
import { inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

/** 某一项菜单声明的身份，供它的 positioner / content 取到同一个值（两者与 trigger 依靠它互相认领）。 */
export interface MenubarMenuContext {
  menu: ComputedRef<MenubarContentProps>
  /** 这张菜单的内容节点：positioner 给它配自绘条，content 挂载后写回。 */
  contentRef: Ref<HTMLElement | null>
  /** 这张菜单此刻是否呈现（展开中，或退场还没播完）：content 的退场闸门写回，positioner 据此决定建不建视觉桥。 */
  visible: Ref<boolean>
}

/** 条目声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
export interface MenubarItemContext {
  item: ComputedRef<MenubarAnyItemProps>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface MenubarGroupContext {
  group: ComputedRef<MenubarGroupProps>
}

const ctx = createStrictContext<MenubarContext>('xh-menubar', '[xh] Menubar 部件必须用在 XhMenubarRoot 内')
const MENU_KEY: InjectionKey<MenubarMenuContext> = Symbol.for('xh-menubar-menu')
const itemCtx = createStrictContext<MenubarItemContext>('xh-menubar-item', '[xh] Menubar 条目子部件必须用在 XhMenubarItem / XhMenubarCheckboxItem / XhMenubarRadioItem 内')
const groupCtx = createStrictContext<MenubarGroupContext>('xh-menubar-group', '[xh] Menubar 分组标题必须用在 XhMenubarGroup 内')

export const provideMenubar = ctx.provide

export const useMenubarContext = ctx.use

/** 在某张菜单的 positioner 里提供这张菜单的身份、content 节点与可见性，供内部的 content、箭头与子菜单取用。 */
export function provideMenubarMenu(ctx: MenubarMenuContext): void {
  provide(MENU_KEY, ctx)
}

/** 取所属菜单项的身份，不在 positioner 内时返回 null（此时 content 须自带 value）。 */
export function useMenubarMenuContext(): MenubarMenuContext | null {
  return inject(MENU_KEY, null)
}

export const provideMenubarItem = itemCtx.provide

export const useMenubarItemContext = itemCtx.use

export const provideMenubarGroup = groupCtx.provide

export const useMenubarGroupContext = groupCtx.use

/** 子菜单触发条目要同时访问父菜单栏与本子菜单，这里保存父层句柄与它在父层中的身份。 */
export interface MenubarSubHandle {
  parent: MenubarContext
  value: string
  disabled?: boolean
}

const subCtx = createStrictContext<MenubarSubHandle>('xh-menubar-sub', '[xh] MenubarSubTrigger 必须用在 XhMenubarSub 内')

export const provideMenubarSub = subCtx.provide

export const useMenubarSubContext = subCtx.use
