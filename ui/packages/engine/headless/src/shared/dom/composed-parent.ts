/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { isShadowRoot } from '@xihan-ui/core'

/** 渲染树上的父元素：分配进插槽的取那个 slot，影子根里的顶层节点取宿主，其余就是 parentElement；到文档根为 null */
export function composedParent(element: Element): Element | null {
  // 插槽所在的影子树里可能还有一层容器在动，先走 slot 才经得过它
  const parent = element.assignedSlot ?? element.parentElement
  if (parent)
    return parent
  const root = element.getRootNode()
  return isShadowRoot(root) ? root.host : null
}
