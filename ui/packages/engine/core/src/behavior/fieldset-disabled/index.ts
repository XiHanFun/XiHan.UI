/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Disposable } from '../../kernel'
import { isElement } from '../../kernel'

const INERT: Disposable = { disposed: true, dispose: () => {} }

/** 取节点所在的元素：元素自己；文本等其它节点取父元素。 */
function elementOf(node: Node | null | undefined): Element | null {
  // 没有节点
  if (!node)
    return null
  return isElement(node) ? node : node.parentElement
}

/** 节点往上的各层原生 fieldset，由近及远；节点自己是 fieldset 时不算它自己。 */
function ancestorFieldsets(node: Node): Element[] {
  const out: Element[] = []
  // 元素与文本锚点（Vue 片段的起止锚）都从父元素起算
  let current = node.parentElement
  // 逐层向上收集 fieldset
  while (current) {
    // 是 fieldset 才收
    if (current.localName === 'fieldset')
      out.push(current)
    current = current.parentElement
  }
  return out
}

/** fieldset 的第一个直接子 legend；没有返回 null。 */
function firstLegendChild(fieldset: Element): Element | null {
  // 只看直接子元素，取第一个 legend
  for (const child of fieldset.children) {
    if (child.localName === 'legend')
      return child
  }
  return null
}

/**
 * 节点是否落在禁用的原生 `<fieldset>` 里。
 *
 * 与浏览器判原生表单控件同一条规则：祖先里有带 disabled 的 fieldset，且节点不在那个 fieldset 的
 * 第一个 `<legend>` 子元素里（组标题里的控件不随整组禁用）。只看 DOM 树上的祖先，不跨影子边界。
 * 原生 fieldset 只管得住原生表单控件，组件库的控件据此与它们一起按禁用处理。
 */
export function isInDisabledFieldset(node: Node | null | undefined): boolean {
  // 没有节点，或取不到所在元素：不算在禁用的 fieldset 里
  if (!node || !elementOf(node))
    return false
  // 由近及远逐层判断
  for (const fieldset of ancestorFieldsets(node)) {
    // 这一层 fieldset 没禁用：看外面一层
    if (!fieldset.hasAttribute('disabled'))
      continue
    // 节点在这一层 fieldset 的第一个 legend 里：不随这一层禁用，继续看外面
    if (firstLegendChild(fieldset)?.contains(node))
      continue
    // 受这一层禁用的 fieldset 管：算禁用
    return true
  }
  return false
}

/**
 * 盯住节点往上各层原生 fieldset 的 disabled 与它们的直接子元素（第一个 legend 换了也会改判定），
 * 判定结果变了就回调新值。不在任何 fieldset 里时不建观察器。
 *
 * 祖先链在订阅那一刻定下：节点被搬进另一个 fieldset 时由调用方重新订阅（自定义元素断开再接上即是）。
 */
export function observeDisabledFieldset(node: Node, onChange: (disabled: boolean) => void): Disposable {
  const fieldsets = ancestorFieldsets(node)
  const Observer = node.ownerDocument?.defaultView?.MutationObserver
  // 不在任何 fieldset 里，或没有 MutationObserver：不用盯，返回空操作
  if (fieldsets.length === 0 || !Observer)
    return INERT
  let last = isInDisabledFieldset(node)
  const observer = new Observer(() => {
    const next = isInDisabledFieldset(node)
    // 判定结果没变：不通知
    if (next === last)
      return
    last = next
    onChange(next)
  })
  // 每层 fieldset 都盯 disabled 属性与直接子元素的增减
  for (const fieldset of fieldsets)
    observer.observe(fieldset, { attributes: true, attributeFilter: ['disabled'], childList: true })
  let disposed = false
  return {
    // 是否已释放
    get disposed() {
      return disposed
    },
    // 释放：断开观察，重复调用无副作用
    dispose: () => {
      // 已释放
      if (disposed)
        return
      disposed = true
      observer.disconnect()
    },
  }
}
