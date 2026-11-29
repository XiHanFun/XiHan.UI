/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 横向滚动贴没贴边：表格与字段数组的滚动容器据此给两端的阴影开关，滚动区据此判到头。

/** 滚动量离端点在这点距离之内就算贴着：缩放与小数像素下 scrollLeft 到不了整数的端点。 */
export const SCROLL_EDGE_EPSILON = 1

/** 横向滚动相对两端的位置。 */
export interface InlineScrollEdges {
  atStart: boolean
  atEnd: boolean
}

/**
 * 横向滚动相对两端的位置。rtl 下 scrollLeft 从 0 往负数走，按逻辑量取绝对值；
 * 没有横向溢出时两端都贴着。只在效应里调：渲染期不碰 DOM。
 */
export function inlineScrollEdges(el: HTMLElement, rtl: boolean): InlineScrollEdges {
  const offset = rtl ? Math.abs(el.scrollLeft) : el.scrollLeft
  const max = el.scrollWidth - el.clientWidth
  return { atStart: offset <= SCROLL_EDGE_EPSILON, atEnd: offset >= max - SCROLL_EDGE_EPSILON }
}
