/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 绘图区里点击与拖动的判据：一次点击出自哪种指针、挪多远才算拖动。

/** 按下后挪过这么远（px）才算拖动：再近的是点击。 */
export const CHART_DRAG_SLOP = 3

/**
 * 一次点击出自哪种指针（mouse / touch / pen）：触屏点按没有悬停，要按点击的位置重新拾取，命中尺寸据它取。
 * 原生 click 自己带着；React 的合成 click 不转交这一项，从它包着的原生事件上读。都没有时返回 undefined，按鼠标算。
 */
export function chartClickPointerType(event: MouseEvent): string | undefined {
  const source = event as MouseEvent & { readonly pointerType?: string, readonly nativeEvent?: { readonly pointerType?: string } }
  return source.pointerType ?? source.nativeEvent?.pointerType
}
