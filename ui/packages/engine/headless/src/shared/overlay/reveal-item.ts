/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 浮层打开时把锚点条目露出来。
//
// 焦点域落初始焦点时不滚动（浮层还没落位，浏览器的默认滚动会把整个页面带跑），所以已选的那一条排在后面时，
// 焦点明明在它身上、人却看不见。这里补上这一下，并且只滚浮层里的列表，不碰页面。

/** 条目外面最近的那层纵向滚动面，只在浮层之内找；列表没超出高度时没有，返回 null。 */
function scrollerOf(item: HTMLElement, floating: HTMLElement): HTMLElement | null {
  // 从条目往外逐层找，走出浮层即止
  for (let el = item.parentElement; el && floating.contains(el); el = el.parentElement) {
    // 内容超出且样式允许滚动才算，光是 overflow: hidden 的裁切层不算；量得出高度就一定有窗口
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(el.ownerDocument.defaultView!.getComputedStyle(el).overflowY))
      return el
  }
  return null
}

/**
 * 条目顶边在滚动面内容里的位置，与此刻滚到哪儿无关。
 * 累加 offsetTop 而不是量 getBoundingClientRect：浮层入场时整面在缩放，变换后的距离比布局距离短，
 * 条目越靠后差得越多。
 */
function topWithin(item: HTMLElement, scroller: HTMLElement): number {
  let top = 0
  let node = item
  // 逐层走定位祖先，直到滚动面或走出它（走到头是 null，contains 同样判否）
  while (node !== scroller && scroller.contains(node)) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement
  }
  // 滚动面自己不是定位祖先：上面量到的是相对它外面那一层的，减去滚动面自己的位置
  return node === scroller ? top : top - scroller.offsetTop - scroller.clientTop
}

/**
 * 把条目滚进它所在的列表：从头看起，露得出它就停在开头，露不出就滚到刚好露全；比列表还高时露出开头。
 * 不管列表上次滚到哪：收起再打开，浏览器会把旧位置原样放回来。只滚浮层之内最近的那层。
 * 条目为空（没有锚点，或它还没挂上）时什么也不做。
 */
export function revealInOverlay(floating: HTMLElement, item: HTMLElement | null | undefined): void {
  const scroller = item && scrollerOf(item, floating)
  // 没有条目，或列表没超出高度：不用滚
  if (!scroller)
    return
  // 刚好露全它的滚动量：不越过它的顶边（比列表还高），也不小于 0（开头就看得见）
  scroller.scrollTop = Math.max(0, topWithin(item, scroller) + Math.min(0, item.offsetHeight - scroller.clientHeight))
}
