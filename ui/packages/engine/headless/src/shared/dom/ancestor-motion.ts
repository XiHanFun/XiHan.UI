/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 跟着祖先的动画走：给按视口坐标量别人节点的组件用。
//
// 节点住在还在播进场的容器里（对话框缩放着打开、抽屉滑进来）时，这一刻量到的是半路上的位置与尺寸。
// 这类动画只改 transform，布局尺寸没变，ResizeObserver 不回调，也没有滚动与缩放事件，不跟就一直停在半路。

import { frameLoop } from '@xihan-ui/motion'
import { composedParent } from './composed-parent'

/** 正在播、会自己播完的动画。无限循环的与跟滚动走的（时长不是数字）不算：等不到它播完 */
function isPlaying(animation: Animation): boolean {
  const end = animation.effect?.getComputedTiming().endTime
  return animation.playState === 'running' && typeof end === 'number' && Number.isFinite(end)
}

/** 这些节点自己与各级祖先身上正在播的动画；几个节点共有的祖先只看一次 */
function playingOnChain(nodes: readonly (Element | null)[]): Animation[] {
  const seen = new Set<Element>()
  const playing: Animation[] = []
  for (const node of nodes) {
    // 往上走到文档根，或走到别的节点已经看过的祖先
    for (let el = node; el && !seen.has(el); el = composedParent(el)) {
      seen.add(el)
      // 宿主没有 Web Animations（如 jsdom）时取不到动画，当作没有在播
      playing.push(...(el.getAnimations?.() ?? []).filter(isPlaying))
    }
  }
  return playing
}

/**
 * 节点自己或祖先身上有在播的动画时，逐帧调 onFrame，全部播完（或被取消）的那一帧改调一次 onSettled；
 * 调用时没有在播的就什么都不做。返回撤销函数。
 *
 * getAnimations 会先把挂起的样式算完，刚挂上的动画也认得到；之后才起播的不管，由调用方下次量的时候再调。
 */
export function followAncestorMotion(nodes: readonly (Element | null)[], onFrame: () => void, onSettled: () => void): () => void {
  const playing = playingOnChain(nodes)
  const win = playing.length ? nodes.find(node => node)?.ownerDocument.defaultView : null
  // 没有在播的动画：量到的就是最终的位置
  if (!win)
    return () => {}
  // 浏览器在帧回调之前推进动画，播完的那一帧就能量到最终位置
  const stop = frameLoop(win, () => {
    // 还有没播完的：跟一帧
    if (playing.some(isPlaying)) {
      onFrame()
      return
    }
    stop()
    onSettled()
  })
  return stop
}
