/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 选中值标签里的那层 label：标签里只有文字时元素替它包一层，截断规则挂在 label 上。

export interface TagLabels {
  /**
   * 标签里只有文字时替它包一层 label 并返回；作者自己写了子节点就原样放行，返回 null。
   * 补出来的那层不打 data-xh-part，不进角色节点表；同一枚标签再来时返回上次补的那层。
   */
  ensure: (tag: HTMLElement) => HTMLElement | null
}

/** 给标签包一层文字承载节点：作者没写子元素时，把现有内容挪进一个 span。 */
export function createTagLabels(): TagLabels {
  const labels = new WeakMap<HTMLElement, HTMLElement>()
  return {
    // 取标签的文字承载节点
    ensure(tag) {
      const existing = labels.get(tag)
      // 已建过且还在标签里：直接用
      if (existing && existing.parentNode === tag)
        return existing
      // 作者自己写了子元素：不介入，返回 null
      if (tag.children.length > 0)
        return null
      // 把现有的文字内容挪进新建的 span
      const label = tag.ownerDocument.createElement('span')
      label.append(...Array.from(tag.childNodes))
      tag.append(label)
      labels.set(tag, label)
      return label
    },
  }
}
