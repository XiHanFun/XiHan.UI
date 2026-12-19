/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 「焦点还在不在这套菜单栏里」的判断：连接层在失焦那一刻问，状态机等 DOM 落定后再问一遍，两边用同一份。

import { contains } from '@xihan-ui/core'

/**
 * 顺着 aria-controls 往下找：条目开出来的子菜单也被搬去了浮层落点，
 * 它既不是 root 的后代、也不是本菜单栏那一张浮层的后代。子菜单还能再套子菜单，
 * 所以逐层展开找，深度设上限免得作者把 aria-controls 写成环。
 */
function withinControlled(scope: ParentNode | null, node: Node | null, depth: number): boolean {
  // 没有可查的范围或节点，或层数超限（防 aria-controls 写成环）：认为不在里面
  if (!scope || !node || depth > 4)
    return false
  const doc = (scope as Element).ownerDocument ?? (scope as Document)
  // 范围里每个带 aria-controls 的元素，看它控制的面板
  for (const owner of scope.querySelectorAll('[aria-controls]')) {
    const panel = doc.getElementById(owner.getAttribute('aria-controls') ?? '')
    // aria-controls 指向的面板不存在：跳过
    if (!panel)
      continue
    // 节点就在这块面板里，或在面板里更深一层控制的子面板里
    if (contains(panel, node) || withinControlled(panel, node, depth + 1))
      return true
  }
  return false
}

/**
 * 节点算不算还在这套菜单栏里：在 root、当前展开的浮层，或它们经 aria-controls 引出的子菜单里都算。
 * 浮层搬去了 portal 落点、不再是 root 的后代，光问 root 会把「焦点走进菜单」当成离场。
 */
export function withinMenubar(root: HTMLElement | null, floating: HTMLElement | null, node: Node | null): boolean {
  // 就在 root 或当前浮层里：直接算在内
  if (contains(root, node) || contains(floating, node))
    return true
  // 焦点走进子菜单不算离场，否则一进去整条菜单栏就收起
  return withinControlled(root, node, 0) || withinControlled(floating, node, 0)
}
