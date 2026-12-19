/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/**
 * 检索词变了、结果换了一批：滚动面回到开头，免得还停在上一批滚到的位置、看不见最前面的匹配。
 * 要在新结果提交进 DOM 之后调用（放进 flush 里）。
 * @param scroller 结果列表的滚动面；还没挂上时为 null，什么也不做
 * @param kept 换之前就高亮、换之后还在的那一条：回到开头后再把它带进视野，接着按方向键看得见从哪里走起
 */
export function scrollResultsToStart(scroller: HTMLElement | null | undefined, kept?: HTMLElement | null): void {
  // 滚动面还没挂上
  if (!scroller)
    return
  scroller.scrollTop = 0
  kept?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}
