/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Spreader } from './spread'

/** 作者声明一个出口；首值使用该节点，其余值由宿主管理同级原生输入。 */
export function createRepeatedHiddenInputs(spreader: Spreader): {
  sync: (node: HTMLElement | null, fields: Record<string, unknown>[]) => void
  release: (nodes: readonly HTMLElement[]) => void
} {
  let anchor: HTMLElement | null = null
  const extra: HTMLInputElement[] = []

  // 清掉额外生成的输入并忘掉锚点
  function clear(): void {
    for (const input of extra) {
      spreader.release(input)
      input.remove()
    }
    extra.length = 0
    anchor = null
  }

  return {
    // 同步一组隐藏输入：第一个用作者的出口节点，其余在它后面按次序生成
    sync(node: HTMLElement | null, fields: Record<string, unknown>[]): void {
      // 出口节点换了：清掉旧的额外输入
      if (node !== anchor) {
        clear()
        anchor = node
      }
      // 没有出口节点：不写
      if (!node)
        return
      // 没有选中值时保留作者节点作为结构锚点，但不得提交空字符串。
      spreader.spread(node, fields[0] ?? { type: 'hidden', disabled: true })
      const count = Math.max(0, fields.length - 1)
      // 多出的额外输入摘掉并释放
      while (extra.length > count) {
        const input = extra.pop()!
        spreader.release(input)
        input.remove()
      }
      // 不够的补建
      while (extra.length < count)
        extra.push(node.ownerDocument.createElement('input'))
      let previous = node
      // 按次序铺属性，并保证它们紧跟在前一个节点后面
      for (let index = 0; index < extra.length; index++) {
        const input = extra[index]!
        spreader.spread(input, fields[index + 1]!)
        // 不携带 data-xh-part，避免运行时生成节点被当成第二份作者出口重复接管。
        if (previous.nextSibling !== input)
          previous.after(input)
        previous = input
      }
    },
    // 被摘掉的节点里含锚点：整体清掉
    release(nodes: readonly HTMLElement[]): void {
      if (anchor && nodes.includes(anchor))
        clear()
    },
  }
}
