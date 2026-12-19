/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Service } from '@xihan-ui/core'
import type { MenuSchema, MenuTreeNode } from '@xihan-ui/headless'

export interface MenuSubmenuChild {
  readonly trigger: HTMLElement
  /** 菜单行为由 headless 节点统一维护；本桥只负责宿主元素接线。 */
  readonly tree: MenuTreeNode
  readonly getDisabled: () => boolean | undefined
}

export interface MenuSubmenuRegistration {
  /** 父机在子机属性之后重铺一次，确保跨 scope 的父 item 身份胜出。 */
  sync: () => void
  dispose: Cleanup
}

export interface MenuSubmenuOwner {
  readonly tree: MenuTreeNode
  registerSubmenu: (child: MenuSubmenuChild) => MenuSubmenuRegistration
  /** 子菜单的触发条目离场或换了一个时由子元素告知；next 是顶替它的新触发条目，没有时为 null。 */
  submenuTriggerLost: (lost: HTMLElement, next: HTMLElement | null) => void
  /** 子菜单没写 fitAvailableHeight 时跟着它：菜单栏为真，菜单取自己的值。 */
  fitAvailableHeight?: () => boolean | undefined
}

const owners = new WeakMap<Element, MenuSubmenuOwner>()

/** 登记（或撤销）元素所属的菜单宿主。 */
export function setMenuSubmenuOwner(element: Element, owner: MenuSubmenuOwner | null): void {
  if (owner)
    owners.set(element, owner)
  else
    owners.delete(element)
}

/** 沿真实祖先或 Portal 壳找最近逻辑菜单宿主，不按标签名猜测。 */
export function findMenuSubmenuOwner(element: Element): MenuSubmenuOwner | null {
  // 沿祖先往上找最近登记过的
  for (let node = element.parentElement; node; node = node.parentElement) {
    const owner = owners.get(node)
    if (owner)
      return owner
  }
  return null
}

/**
 * 子菜单的触发条目从所属菜单里走了、焦点锚点还停在它身上：与普通条目离场同样上报，由机器重挑锚点并取回焦点。
 * 它归子元素管，不会出现在菜单自己的部件释放里，所以由子元素告诉父菜单。
 * next 是顶替它的新触发条目：锚点先交给新的那一个，焦点随后落到它身上，开着的子菜单不受影响；没有顶替的给 null。
 */
export function reportSubmenuTriggerLost(
  service: {
    getStatus: Service<MenuSchema>['getStatus']
    send: (event: { type: 'ITEM.FOCUS', value: string } | { type: 'ITEM.LOST' }) => void
  },
  menu: { content: HTMLElement | null, anchor: string | null },
  lost: HTMLElement,
  next: HTMLElement | null,
): void {
  // 所属菜单已停机，或锚点不在它身上：无事可报
  if (service.getStatus() !== 'Started' || menu.anchor == null || lost.getAttribute('value') !== menu.anchor)
    return
  // 整张菜单换了落点，触发条目仍在菜单里：不算离场
  if (menu.content?.contains(lost))
    return
  const value = next?.getAttribute('value')
  // 有新触发条目顶替：先把锚点换成它，机器重挑时认得出它还在、就留在它身上
  if (value != null)
    service.send({ type: 'ITEM.FOCUS', value })
  service.send({ type: 'ITEM.LOST' })
}
