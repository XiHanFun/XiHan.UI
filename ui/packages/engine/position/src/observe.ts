/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { getWindow, scrollableAncestors, viewportEdges } from './dom'

/** 两个矩形的位置与尺寸是否一样。不留容差：动画收尾时一帧挪不到 1px，放过去就停在半路 */
function sameSpot(a: DOMRect, b: DOMRect): boolean {
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
}

/**
 * 跟随更新：锚点或浮层一动就重算。
 * 触发源在一帧内合并成一次计算——滚动事件在同一帧的绘制之前就派完了，
 * 合并到 rAF 里既不掉帧也不多算。
 *
 * 锚点被动画带着走时（所在的对话框缩放着打开、抽屉滑进来）没有滚动、缩放与尺寸变化可听，
 * 靠矩形认：重算时它与上一次不在同一处，下一帧就接着算，停住了才圈定位置、等它下一次挪动。
 */
export function observePosition(
  anchor: Element | null,
  floating: HTMLElement,
  update: () => void,
): () => void {
  const win = getWindow(floating)
  let disposed = false
  let frame: number | null = null
  let moveObserver: IntersectionObserver | null = null

  const disarmMove = (): void => {
    moveObserver?.disconnect()
    moveObserver = null
  }

  /** 重挂次数上限。校准不收敛时宁可放弃移动检测，也不能挂了又挂没完没了。 */
  const MAX_ARM_ATTEMPTS = 5
  let armAttempts = 0
  /** 上一次重算时锚点所在的矩形 */
  let spot = anchor?.getBoundingClientRect()

  /**
   * 锚点没改尺寸、只是被别处的布局挤走时的检测。
   * 拿 IntersectionObserver 把锚点此刻的位置圈成根区域，它一挪交叉比就不再是圈定时的那个值。
   *
   * 阈值不能想当然写 1：根区域的四条边取整后与锚点差着亚像素，首帧交叉比往往是 0.99x，
   * 那样从 0.99x 掉到 0 一次都不跨过 1，回调永远不来。首帧对不上就拿实测比例重挂一次。
   * 锚点没整个落在视口里时不挂：那时根区域会退化，交叉比恒对不上。
   */
  function armMove(threshold = 1): void {
    disarmMove()
    // 已销毁、没有锚点，或宿主不支持 IntersectionObserver：不检测移动
    if (disposed || !anchor || typeof win.IntersectionObserver !== 'function')
      return
    // 校准重挂的次数用完：放弃移动检测
    if (armAttempts >= MAX_ARM_ATTEMPTS)
      return

    const rect = anchor.getBoundingClientRect()
    const view = viewportEdges(win)
    // 锚点量不出尺寸（不可见）：没法圈定根区域
    if (rect.width <= 0 || rect.height <= 0)
      return
    // 锚点没整个落在视口里：根区域会退化，不挂
    if (rect.top < view.top || rect.left < view.left || rect.right > view.right || rect.bottom > view.bottom)
      return

    // 用锚点此刻的位置圈出根区域：四条边各往里收到锚点的边上
    const rootMargin = [
      -Math.floor(rect.top),
      -Math.floor(view.right - rect.right),
      -Math.floor(view.bottom - rect.bottom),
      -Math.floor(rect.left),
    ].map(value => `${value}px`).join(' ')

    let initial = true
    // 观察交叉比：锚点一挪动，交叉比就不再是圈定时的值
    moveObserver = new win.IntersectionObserver((entries) => {
      const ratio = entries[entries.length - 1]?.intersectionRatio ?? 0
      // 从圈定到首帧之间锚点就动了：比例对不对得上都不作数，去跟着它走，不算校准失败
      if (initial && !sameSpot(rect, anchor.getBoundingClientRect())) {
        schedule()
        return
      }
      // 交叉比与阈值不一致
      if (ratio !== threshold) {
        // 已校准过，现在对不上：锚点被挪走了，重置计数并安排一次重算
        if (!initial) {
          armAttempts = 0
          schedule()
          return
        }
        // 锚点没动而首帧就对不上：拿实测比例重挂来校准。完全不相交时没有比例可用，重算一次再挂
        armAttempts += 1
        if (ratio > 0)
          armMove(ratio)
        else
          schedule()
        return
      }
      initial = false
      armAttempts = 0
    }, {
      // root 必须显式给当前文档：留空时交叉区域取的是顶层文档的视口，
      // 组件跑在 iframe 里就会与自己的坐标对不上，交叉比恒为 0
      root: anchor.ownerDocument,
      rootMargin,
      threshold: Math.max(0, Math.min(1, threshold)),
    })
    moveObserver.observe(anchor)
  }

  // 安排一次重算：同一帧内的多次触发合并成一次
  function schedule(): void {
    // 已销毁，或这一帧已经排过
    if (disposed || frame != null)
      return
    frame = win.requestAnimationFrame(() => {
      frame = null
      // 帧回调时已销毁
      if (disposed)
        return
      const last = spot
      spot = anchor?.getBoundingClientRect()
      update()
      // 锚点与上一次重算时不在同一处，可能还在动：下一帧接着算，移动检测等它停住再挂；
      // 换了位置，校准从头计数
      if (last && spot && !sameSpot(last, spot)) {
        disarmMove()
        armAttempts = 0
        schedule()
        return
      }
      // 锚点停住了：按它此刻的位置重挂移动检测
      armMove()
    })
  }

  const scrollTargets = new Set<HTMLElement>([
    ...scrollableAncestors(anchor),
    ...scrollableAncestors(floating),
  ])
  // 滚动祖先、窗口滚动、窗口缩放、元素尺寸变化都触发重算
  for (const target of scrollTargets)
    target.addEventListener('scroll', schedule, { passive: true })
  win.addEventListener('scroll', schedule, { passive: true })
  win.addEventListener('resize', schedule, { passive: true })

  const resizeObserver = typeof win.ResizeObserver === 'function'
    ? new win.ResizeObserver(() => schedule())
    : null
  // 锚点是虚拟点时没有元素可观察尺寸
  if (anchor)
    resizeObserver?.observe(anchor)
  resizeObserver?.observe(floating)

  // 挂上时锚点可能正被动画带着走：下一帧再量一次，动着就一路跟，没动就挂移动检测
  schedule()

  return () => {
    disposed = true
    // 停止：标记销毁，撤销待执行的帧、监听与观察器
    if (frame != null)
      win.cancelAnimationFrame(frame)
    frame = null
    // 撤掉各滚动容器上的监听
    for (const target of scrollTargets)
      target.removeEventListener('scroll', schedule)
    win.removeEventListener('scroll', schedule)
    win.removeEventListener('resize', schedule)
    resizeObserver?.disconnect()
    disarmMove()
  }
}
