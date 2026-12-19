/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 输入法组合态探测。

/** 组合期间的按键属于候选词框，组件一律不接。 */
export interface ComposingLike {
  readonly isComposing?: boolean
  /** 不上报 isComposing 的输入法（Safari 与旧 WebKit）在组合期间统一给 229。 */
  readonly keyCode?: number
}

/** 是否输入法组字过程中的事件：isComposing 为真，或键码是 229（部分浏览器组字时 keydown 的标记）。 */
export function isComposingEvent(event: ComposingLike): boolean {
  return event.isComposing === true || event.keyCode === 229
}
