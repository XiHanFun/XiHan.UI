/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { itemValue, queryItems } from '@xihan-ui/core'
import { commandItemQuery } from './command.anatomy'

/** 只记录已有条目在本列表内声明的 hidden；未挂载、虚拟化或面板外层的关闭状态不作推断。 */
export function hiddenCommandValues(list: HTMLElement | null): Set<string> {
  const hidden = new Set<string>()
  // 查每个条目自己及其祖先（到列表为止）有没有被作者标 hidden
  for (const item of queryItems(list, commandItemQuery)) {
    let node: HTMLElement | null = item
    // 沿父链向上走，直到列表本身为止
    while (node) {
      // 这一层标了 hidden：整个条目算隐藏
      if (node.hidden) {
        const value = itemValue(item)
        // 条目身份取不到就不记
        if (value != null)
          hidden.add(value)
        break
      }
      // 走到列表根了：不再往外找
      if (node === list)
        break
      node = node.parentElement
    }
  }
  return hidden
}
