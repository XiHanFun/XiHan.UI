/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供触摸的延后提交：触摸按下先挂起层外计划，同一指针抬起、再等到落在同一目标上的 click 才提交；途中取消、滚动、长按菜单、切走页面或窗口失焦都作废它。

import type { HubContext, LanePlan, OutsideEventOptions, TouchPending } from './hub-context'
import { assertFrozenSnapshot, drainCleanups, participantTokenIsCurrent, throwCollectedErrors, throwWithCleanup } from './hub-context'
import { executeOutside } from './hub-outside'

/** 取消待决的触摸计划：摘掉文档与窗口上挂的监听，返回清理中的错误；给了 expected 就只取消该计划，对不上（已被换掉）什么也不做。 */
export function cancelTouchPending(hub: HubContext, expected?: TouchPending): unknown[] {
  const pending = hub.touchPending
  // 没有待决计划，或待决的不是 expected：不动
  if (!pending || (expected && pending !== expected))
    return []
  hub.touchPending = null
  pending.active = false
  pending.completed = false
  return drainCleanups(pending.listenerCleanups)
}

/** 触摸按下后待决：不立刻消解，先挂监听，等 pointerup 与随后的 click 都确认是同一次点按才提交；滚动、取消、右键菜单、切后台、失焦都会打断它。 */
export function armTouchPending(
  hub: HubContext,
  pointer: PointerEvent,
  path: readonly EventTarget[],
  plans: readonly LanePlan[],
): void {
  const pending: TouchPending = {
    pointer,
    pointerId: pointer.pointerId,
    isPrimary: pointer.isPrimary,
    path,
    plans,
    listenerCleanups: [],
    active: false,
    completed: false,
  }
  const onPointerUp = (event: PointerEvent): void => routeTouchPointerUp(hub, pending, event)
  const onPointerCancel = (): void => routeTouchInterruption(hub, pending)
  const onScroll = (): void => routeTouchInterruption(hub, pending)
  const onContextMenu = (): void => routeTouchInterruption(hub, pending)
  const onVisibilityChange = (): void => routeTouchInterruption(hub, pending)
  const onClick = (event: MouseEvent): void => routeTouchClick(hub, pending, event)
  const onBlur = (): void => routeTouchInterruption(hub, pending)
  const addDocumentListener = (
    type: string,
    listener: EventListener,
    options?: boolean | AddEventListenerOptions,
  ): void => {
    pending.listenerCleanups.push(() => hub.doc.removeEventListener(type, listener, options))
    hub.doc.addEventListener(type, listener, options)
  }
  // 逐个挂监听，任何一步失败就回滚已挂上的，再把错误抛出
  try {
    addDocumentListener('pointerup', onPointerUp as EventListener, true)
    addDocumentListener('pointercancel', onPointerCancel, true)
    addDocumentListener('scroll', onScroll, true)
    addDocumentListener('contextmenu', onContextMenu)
    addDocumentListener('visibilitychange', onVisibilityChange)
    addDocumentListener('click', onClick as EventListener)
    pending.listenerCleanups.push(() => hub.win.removeEventListener('blur', onBlur))
    hub.win.addEventListener('blur', onBlur)
    pending.active = true
    hub.touchPending = pending
  }
  catch (setupError) {
    pending.active = false
    throwWithCleanup(
      setupError,
      drainCleanups(pending.listenerCleanups),
      '[xh] DismissableLayer 触摸提交监听初始化与回滚同时失败',
    )
  }
}

/** 这条 lane 的待决计划是否仍有效：待决计划仍是当前这个、层栈快照没变、每个候选的登记与节点没变，且确有候选。 */
function touchPlanIsCurrent(hub: HubContext, pending: TouchPending, plan: LanePlan): boolean {
  // 待决计划已被取消或换掉：无效
  if (!pending.active || hub.touchPending !== pending)
    return false
  const snapshot = plan.lane.registry.list()
  // 读层栈期间待决计划被取消
  if (!pending.active || hub.touchPending !== pending)
    return false
  assertFrozenSnapshot(snapshot)
  // 层栈已变
  if (snapshot !== plan.snapshot)
    return false
  // 逐个候选复核登记与节点
  for (const candidate of plan.candidates) {
    // 候选登记已失效
    if (!participantTokenIsCurrent(candidate.participant, 'pointer'))
      return false
    const node = candidate.participant.resolveNode()
    // 取节点期间待决计划被取消
    if (!pending.active || hub.touchPending !== pending)
      return false
    // 节点换了或登记失效
    if (node !== candidate.node || !participantTokenIsCurrent(candidate.participant, 'pointer'))
      return false
  }
  const current = plan.lane.registry.list()
  // 最后再确认一次没被取消
  if (!pending.active || hub.touchPending !== pending)
    return false
  assertFrozenSnapshot(current)
  return plan.candidates.length > 0 && current === snapshot
}

/** 挑出待决计划里仍然有效的 lane 计划并写回 pending.plans；中途待决被取消就停止。 */
export function collectCurrentTouchPlans(
  hub: HubContext,
  pending: TouchPending,
  errors: unknown[],
): readonly LanePlan[] {
  const valid: LanePlan[] = []
  // 逐条检查，检查期间待决被取消就停
  for (const plan of pending.plans) {
    // 待决计划已被取消或换掉：停止
    if (!pending.active || hub.touchPending !== pending)
      break
    // 单条检查出错：收集错误，继续检查其余的
    try {
      if (touchPlanIsCurrent(hub, pending, plan))
        valid.push(plan)
    }
    catch (error) {
      errors.push(error)
    }
  }
  const plans = Object.freeze(valid)
  // 仍是当前待决计划才写回
  if (pending.active && hub.touchPending === pending)
    pending.plans = plans
  return plans
}

/** 抬起的是不是这次待决的那根触摸指针：类型、id、是否主指针都要对得上。 */
function touchPointerMatches(pending: TouchPending, event: PointerEvent): boolean {
  return event.pointerType === 'touch'
    && event.pointerId === pending.pointerId
    && event.isPrimary === pending.isPrimary
}

/** click 是不是这次触摸点按合成的：pointerup 已确认完成、落点与按下时相同、事件在文档里，且指针信息（类型、主次、id）若有就必须一致。 */
function touchClickMatches(
  hub: HubContext,
  pending: TouchPending,
  event: MouseEvent,
  path: readonly EventTarget[],
): boolean {
  // 还没完成 pointerup 确认、落点与按下不同，或事件不在文档里：不是
  if (!pending.completed || path[0] !== pending.path[0] || !path.includes(hub.doc))
    return false
  const pointerLike = event as MouseEvent & Partial<Pick<PointerEvent, 'isPrimary' | 'pointerId' | 'pointerType'>>
  // 指针类型明确不是触摸（鼠标点击）：不是
  if (pointerLike.pointerType && pointerLike.pointerType !== 'touch')
    return false
  // 主次指针不符：不是
  if (typeof pointerLike.isPrimary === 'boolean' && pointerLike.isPrimary !== pending.isPrimary)
    return false
  return typeof pointerLike.pointerId !== 'number' || pointerLike.pointerId === pending.pointerId
}

/** 触摸被打断（取消、滚动、右键菜单、切后台、失焦、按键）：取消待决计划。 */
export function routeTouchInterruption(hub: HubContext, expected: TouchPending): void {
  // 正在分发，或待决计划已不是这一个：忽略
  if (hub.dispatching || hub.touchPending !== expected)
    return
  hub.dispatching = true
  const errors = cancelTouchPending(hub, expected)
  hub.finishDispatch(errors)
  throwCollectedErrors(errors, '[xh] DismissableLayer 取消触摸计划失败')
}

/** 触摸抬起：核对是同一根指针且计划仍有效，通过就标记「已完成」，等 click 来提交；否则取消。 */
function routeTouchPointerUp(hub: HubContext, pending: TouchPending, event: PointerEvent): void {
  // 正在分发，或待决计划已不是这一个：忽略
  if (hub.dispatching || hub.touchPending !== pending)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  // try/finally 保证无论成败都收尾
  try {
    let current = false
    // 核对抬起的指针并筛选仍有效的计划
    try {
      const plans = touchPointerMatches(pending, event)
        ? collectCurrentTouchPlans(hub, pending, errors)
        : Object.freeze([])
      current = plans.length > 0 && pending.active && hub.touchPending === pending
    }
    catch (error) {
      errors.push(error)
    }
    // 还有效：标记已完成，等随后的 click 提交；否则取消待决
    if (current)
      pending.completed = true
    else
      errors.push(...cancelTouchPending(hub, pending))
  }
  finally {
    hub.finishDispatch(errors)
  }
  throwCollectedErrors(errors, '[xh] DismissableLayer 触摸 pointerup 校验失败')
}

/** 触摸点按产生的 click：核对确是这次点按的 click 且计划仍有效，就按按下时的指针事件执行层外消解；不论成败，待决状态到此结束。 */
function routeTouchClick(hub: HubContext, pending: TouchPending, event: MouseEvent): void {
  // 正在分发，或待决计划已不是这一个：忽略
  if (hub.dispatching || hub.touchPending !== pending)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  // try/finally 保证无论成败都收尾
  try {
    let path: readonly EventTarget[] | null = null
    let current = false
    let plans: readonly LanePlan[] = Object.freeze([])
    // 核对 click 并筛选仍有效的计划
    try {
      path = Object.freeze([...event.composedPath()])
      if (touchClickMatches(hub, pending, event, path))
        plans = collectCurrentTouchPlans(hub, pending, errors)
      current = plans.length > 0 && pending.active && hub.touchPending === pending
    }
    catch (error) {
      errors.push(error)
    }
    // 无论提交与否，待决状态到此结束
    errors.push(...cancelTouchPending(hub, pending))
    // 计划仍有效：用按下时的指针事件执行层外消解
    if (current) {
      const options: OutsideEventOptions = { kind: 'pointer', event: pending.pointer }
      // 逐条 lane 执行
      for (const plan of plans) {
        try {
          executeOutside(hub, plan, options, pending.path)
        }
        catch (error) {
          errors.push(error)
        }
      }
    }
  }
  finally {
    hub.finishDispatch(errors)
  }
  throwCollectedErrors(errors, '[xh] DismissableLayer 触摸 click 提交失败')
}
