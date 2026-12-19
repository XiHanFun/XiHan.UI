/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 角色节点里的文字归谁：作者写了就归作者，空着就归元素，由元素照缺省文案或当前值填上。

export interface OwnedText {
  /**
   * 节点第一次经手时原本为空，文字就归元素，之后照给的文字改写；原本有字的归作者，一直不动。
   * 文字没变就不写，免得每次接线都触发一条子树变更记录。
   */
  fill: (el: HTMLElement, text: string) => void
}

/** 一份归属登记；同一批节点共用一份，判过的节点不再判。 */
export function createOwnedText(): OwnedText {
  const owns = new WeakMap<HTMLElement, boolean>()
  return {
    // 填文本：只写库自己拥有的节点；作者在里面写了内容的归作者，不覆盖
    fill(el, text) {
      let owned = owns.get(el)
      // 第一次见这个节点：判归属，里面没有非空白内容才算归库
      if (owned === undefined) {
        owned = (el.textContent ?? '').trim() === ''
        owns.set(el, owned)
      }
      // 归库且文字不同才写
      if (owned && el.textContent !== text)
        el.textContent = text
    },
  }
}
