/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup } from '../../kernel'
import { DATA_FOCUS_GUARD } from '../../kernel'
import { createPageSharedRegistry } from '../../kernel/structure/page-shared-registry'

interface GuardState {
  count: number
  start?: HTMLSpanElement
  end?: HTMLSpanElement
}

const registry = createPageSharedRegistry<GuardState>('focus-guards@1', () => ({ count: 0 }))

/** 造一个哨兵：可用 Tab 到达、对屏幕阅读器隐藏的不可见 span，带标记属性。 */
function createGuard(doc: Document): HTMLSpanElement {
  const el = doc.createElement('span')
  el.setAttribute(DATA_FOCUS_GUARD, '')
  // 可 Tab 到达但对屏幕阅读器隐藏
  el.setAttribute('aria-hidden', 'true')
  el.tabIndex = 0
  el.style.cssText = 'outline:none;opacity:0;position:fixed;pointer-events:none'
  return el
}

/**
 * 在 body 首尾各插一个可聚焦哨兵，兜住 Tab 走出文档时的 focusin/focusout。
 * 全局共享一对 + 引用计数；只在边界不变式被破坏时才写 DOM。
 */
export function acquireFocusGuards(doc: Document): Cleanup {
  const state = registry.get(doc)
  // 第一个使用者：建好首尾两个哨兵，插进 body 的头与尾
  if (state.count === 0) {
    state.start = createGuard(doc)
    state.end = createGuard(doc)
    doc.body.insertAdjacentElement('afterbegin', state.start)
    doc.body.insertAdjacentElement('beforeend', state.end)
  }
  else {
    // 已有哨兵：被别人挤离了 body 的首位就挪回去
    if (state.start && doc.body.firstElementChild !== state.start)
      doc.body.insertAdjacentElement('afterbegin', state.start)
    // 末位同理
    if (state.end && doc.body.lastElementChild !== state.end)
      doc.body.insertAdjacentElement('beforeend', state.end)
  }
  state.count += 1
  let released = false
  return () => {
    // 已释放过：不重复减计数
    if (released)
      return
    released = true
    state.count -= 1
    // 最后一个使用者走了：移除两个哨兵
    if (state.count === 0) {
      state.start?.remove()
      state.end?.remove()
      state.start = undefined
      state.end = undefined
    }
  }
}
