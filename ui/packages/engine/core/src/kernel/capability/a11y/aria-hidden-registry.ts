/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// aria-hidden 引用计数表：同一元素可被多方同时要求藏起，计数归零才写回原始值。
import { createPageSharedRegistry } from '../../structure/page-shared-registry'

interface AriaHiddenEntry {
  /** 第一次被接管前的 aria-hidden 属性值；没写过为 null。 */
  original: string | null
  /** 当前活着的藏起要求数。 */
  count: number
}

export interface AriaHiddenRegistry {
  /** 计数加一；0→1 时记下原始值并写 aria-hidden="true"。 */
  acquire: (el: HTMLElement) => void
  /** 计数减一；归零时写回原始值并从表中删除。 */
  release: (el: HTMLElement) => void
  /** 元素当前的藏起要求数，未被接管为 0。 */
  countOf: (el: HTMLElement) => number
}

/** 创建 aria-hidden 的引用计数表：多处同时藏起同一元素时按计数叠加，最后一处撤销才写回原值。 */
export function createAriaHiddenRegistry(_doc: Document): AriaHiddenRegistry {
  const entries = new WeakMap<HTMLElement, AriaHiddenEntry>()

  return {
    // 登记一次藏起：第一次要记下原值并置为 true，之后只加计数
    acquire: (el) => {
      const entry = entries.get(el)
      // 已经被别处藏起：只加计数
      if (entry) {
        entry.count += 1
        return
      }
      const original = el.getAttribute('aria-hidden')
      entries.set(el, { original, count: 1 })
      // 原来就是 true 就不用重复写
      if (original !== 'true')
        el.setAttribute('aria-hidden', 'true')
    },
    // 撤销一次藏起：计数归零才还原
    release: (el) => {
      const entry = entries.get(el)
      // 没登记过（或已还原）：忽略
      if (!entry)
        return
      entry.count -= 1
      // 还有别处在藏着它，先不还原
      if (entry.count > 0)
        return
      // 计数归零：原来没有这个属性就移除，否则写回原值
      if (entry.original === null)
        el.removeAttribute('aria-hidden')
      else
        el.setAttribute('aria-hidden', entry.original)
      entries.delete(el)
    },
    countOf: el => entries.get(el)?.count ?? 0,
  }
}

const registry = createPageSharedRegistry('aria-hidden@1', createAriaHiddenRegistry)

/** 取该 document 的共享 aria-hidden 引用计数表。 */
export function getAriaHiddenRegistry(doc: Document): AriaHiddenRegistry {
  return registry.get(doc)
}
