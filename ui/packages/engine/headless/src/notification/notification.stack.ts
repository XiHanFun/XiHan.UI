/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供通知叠摞的测量与交互展开。

import type { NotificationPlacement } from './notification.types'

export interface NotificationStacksOptions {
  /** 摞内间距（px）；每次重排现取，间距改了不必重接。 */
  gap: () => number
  /** 某一摞被指针或焦点展开、或收起。 */
  onInteractionChange: (placement: NotificationPlacement, active: boolean) => void
}

interface StackController {
  update: () => void
  dispose: () => void
}

const STACKED_GROUP = '[data-scope="notification"][data-part="group"][data-stacked]'
const ITEM = '[data-scope="notification"][data-part="item"]'
/** 已经在离场的两种：卡片自己的退场（dismissing）与列表动效放的离场替身（closed）。 */
const LEAVING = new Set(['dismissing', 'closed'])

/**
 * 一摞的测量与展开：最新一条在最前，后层按固定偏移收拢。
 * 这里只写层深、偏移与高度（私有槽），收拢比例由皮肤按 --xh-motion-scale-stack 逐层算：
 * 减弱动效下那支令牌为 1，后层不缩放。
 */
function createStackController(
  group: HTMLElement,
  gap: () => number,
  onInteractionChange: (active: boolean) => void,
): StackController {
  const heights = new WeakMap<HTMLElement, number>()
  let expanded = false
  let pointerWithin = false

  // 卡片可能包在作者的节点里（Web Components 的卡片元素），只认本摞里、且不属于更深一摞的那些。
  // 正在退场的与离场替身不进排位：一条开始退场，其余几条当场补上它让出的层，与它的退场同时走，
  // 不等它播完收起才整摞一跳；它自己停在原来那一层、保留原来的层级，压在补上来的那条上面淡出
  const items = (): HTMLElement[] => [...group.querySelectorAll<HTMLElement>(ITEM)]
    .filter(item => !item.hidden && !LEAVING.has(item.dataset.state ?? '') && item.closest(STACKED_GROUP) === group)

  // 量一张卡片的高度：取盒高与「内容高 + 上下描边」中较大的
  const measure = (item: HTMLElement): number => {
    const style = item.ownerDocument.defaultView?.getComputedStyle(item)
    const borders = style
      ? Number.parseFloat(style.borderBlockStartWidth) + Number.parseFloat(style.borderBlockEndWidth)
      : 0
    return Math.max(item.getBoundingClientRect().height, item.scrollHeight + borders)
  }

  // 重排整摞：最新一条在最前，给每张卡片写层深、偏移与高度，皮肤据此叠放
  const update = (): void => {
    const list = items()
    const front = list.at(-1)
    // 这一摞里没有可排的卡片
    if (!front)
      return
    // 没量过的卡片量一次；展开期间每次都重量，因为展开后高度会变
    for (const item of list) {
      if (!heights.has(item) || expanded)
        heights.set(item, measure(item))
    }
    const step = gap()
    const frontHeight = heights.get(front) ?? measure(front)
    let expandedOffset = 0
    // 从最新一条（最前、层深 0）往后排；展开时累加各张高度作偏移
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const item = list[index]!
      const depth = list.length - 1 - index
      item.toggleAttribute('data-frontmost', depth === 0)
      item.toggleAttribute('data-expanded', expanded && list.length > 1)
      item.dataset.stackIndex = String(depth)
      item.style.setProperty('--xh-_notification-depth', String(depth))
      item.style.setProperty('--xh-_notification-offset', `${depth * step}px`)
      item.style.setProperty('--xh-_notification-offset-expanded', `${expandedOffset}px`)
      item.style.setProperty('--xh-_notification-front-height', `${frontHeight}px`)
      item.style.setProperty('--xh-_notification-height', `${heights.get(item) ?? frontHeight}px`)
      expandedOffset += (heights.get(item) ?? frontHeight) + step
      item.style.zIndex = String(list.length - depth)
    }
  }

  // 切换展开态并通知队列；状态没变不重复通知
  const setInteraction = (active: boolean): void => {
    if (expanded === active)
      return
    expanded = active
    onInteractionChange(active)
    update()
  }

  // 指针不在摞里、焦点也不在摞里才收起
  const collapseIfOutside = (): void => {
    if (!pointerWithin && !group.contains(group.ownerDocument.activeElement))
      setInteraction(false)
  }
  // 指针进入或在摞里移动：触屏不算，展开这一摞
  const onPointerEnter = (event: PointerEvent): void => {
    // 触屏没有悬停：不触发展开
    if (event.pointerType === 'touch')
      return
    pointerWithin = true
    setInteraction(true)
  }
  // 指针离开：触屏不算；焦点还在摞里就不收
  const onPointerLeave = (event: PointerEvent): void => {
    // 触屏没有悬停：不触发收起
    if (event.pointerType === 'touch')
      return
    pointerWithin = false
    collapseIfOutside()
  }
  const onFocusIn = (): void => setInteraction(true)
  // 焦点移出：去向仍在摞里不算离开
  const onFocusOut = (event: FocusEvent): void => {
    const NodeCtor = group.ownerDocument.defaultView?.Node
    // 去向仍在摞里
    if (NodeCtor && event.relatedTarget instanceof NodeCtor && group.contains(event.relatedTarget))
      return
    collapseIfOutside()
  }
  // Escape 收起展开的一摞，焦点随之离开：条目不是层，不抢焦点也不归还
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape')
      return
    pointerWithin = false
    ;(group.ownerDocument.activeElement as HTMLElement | null)?.blur()
    setInteraction(false)
  }
  // 指针移到摞外的元素上：视为指针已离开（文档级捕获监听）
  const onDocumentPointerOver = (event: PointerEvent): void => {
    // 触屏，或指针仍在摞里：不算离开
    if (event.pointerType === 'touch' || group.contains(event.target as Node))
      return
    pointerWithin = false
    collapseIfOutside()
  }

  const win = group.ownerDocument.defaultView
  const Mutation = win?.MutationObserver
  const mutation = typeof Mutation === 'function' ? new Mutation(update) : null
  // data-state 变成 dismissing 的那一刻就要重排；只盯这两个属性，重排自己写的属性不会再触发一轮
  mutation?.observe(group, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['data-state', 'hidden'] })
  const Resize = win?.ResizeObserver
  const resize = typeof Resize === 'function' ? new Resize(update) : null
  resize?.observe(group)
  group.addEventListener('pointerenter', onPointerEnter)
  group.addEventListener('pointermove', onPointerEnter)
  group.addEventListener('pointerleave', onPointerLeave)
  group.addEventListener('focusin', onFocusIn)
  group.addEventListener('focusout', onFocusOut)
  group.addEventListener('keydown', onKeyDown)
  group.ownerDocument.addEventListener('pointerover', onDocumentPointerOver, true)
  queueMicrotask(update)

  return {
    update,
    // 撤掉全部观察器与监听；仍处于展开态就通知队列收起
    dispose: () => {
      mutation?.disconnect()
      resize?.disconnect()
      group.removeEventListener('pointerenter', onPointerEnter)
      group.removeEventListener('pointermove', onPointerEnter)
      group.removeEventListener('pointerleave', onPointerLeave)
      group.removeEventListener('focusin', onFocusIn)
      group.removeEventListener('focusout', onFocusOut)
      group.removeEventListener('keydown', onKeyDown)
      group.ownerDocument.removeEventListener('pointerover', onDocumentPointerOver, true)
      if (expanded)
        onInteractionChange(false)
    },
  }
}

/**
 * 盯住作用域里所有叠放的摞：带 data-stacked 的 group 出现就接上测量与展开，
 * 撤走或不再叠放就收掉。摞由作者按落位增删，这里不假设它们一直都在。
 */
export function trackNotificationStacks(root: HTMLElement, options: NotificationStacksOptions): () => void {
  const controllers = new Map<HTMLElement, StackController>()

  // 对照 DOM：撤掉已消失或不再叠放的摞的控制器，给新出现的摞建控制器
  const sync = (): void => {
    const groups = new Set(root.querySelectorAll<HTMLElement>(STACKED_GROUP))
    // 这一摞还在 DOM 里且仍是叠放：保留
    for (const [group, controller] of controllers) {
      if (groups.has(group))
        continue
      controllers.delete(group)
      controller.dispose()
    }
    // 新出现的叠放摞才建控制器
    for (const group of groups) {
      if (controllers.has(group))
        continue
      controllers.set(group, createStackController(
        group,
        options.gap,
        active => options.onInteractionChange(group.dataset.placement as NotificationPlacement, active),
      ))
    }
  }

  const Mutation = root.ownerDocument.defaultView?.MutationObserver
  const observer = typeof Mutation === 'function' ? new Mutation(sync) : null
  observer?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-stacked'] })
  sync()

  return () => {
    observer?.disconnect()
    // 停止盯住时，所有摞的控制器一并撤掉
    for (const controller of controllers.values())
      controller.dispose()
    controllers.clear()
  }
}
