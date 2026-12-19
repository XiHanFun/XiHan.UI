/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup } from '@xihan-ui/core'
import type { MenuTreeNode } from '@xihan-ui/headless'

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
