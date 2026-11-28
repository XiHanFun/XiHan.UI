/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供触摸的延后提交：触摸按下先挂起层外计划，同一指针抬起、再等到落在同一目标上的 click 才提交；途中取消、滚动、长按菜单、切走页面或窗口失焦都作废它。

import type { HubContext, LanePlan, OutsideEventOptions, TouchPending } from './hub-context'
import { assertFrozenSnapshot, drainCleanups, participantTokenIsCurrent, throwCollectedErrors, throwWithCleanup } from './hub-context'
import { executeOutside } from './hub-outside'

export function cancelTouchPending(hub: HubContext, expected?: TouchPending): unknown[] {
  const pending = hub.touchPending
  if (!pending || (expected && pending !== expected))
    return []
  hub.touchPending = null
  pending.active = false
  pending.completed = false
  return drainCleanups(pending.listenerCleanups)
}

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

function touchPlanIsCurrent(hub: HubContext, pending: TouchPending, plan: LanePlan): boolean {
  if (!pending.active || hub.touchPending !== pending)
    return false
  const snapshot = plan.lane.registry.list()
  if (!pending.active || hub.touchPending !== pending)
    return false
  assertFrozenSnapshot(snapshot)
  if (snapshot !== plan.snapshot)
    return false
  for (const candidate of plan.candidates) {
    if (!participantTokenIsCurrent(candidate.participant, 'pointer'))
      return false
    const node = candidate.participant.resolveNode()
    if (!pending.active || hub.touchPending !== pending)
      return false
    if (node !== candidate.node || !participantTokenIsCurrent(candidate.participant, 'pointer'))
      return false
  }
  const current = plan.lane.registry.list()
  if (!pending.active || hub.touchPending !== pending)
    return false
  assertFrozenSnapshot(current)
  return plan.candidates.length > 0 && current === snapshot
}

export function collectCurrentTouchPlans(
  hub: HubContext,
  pending: TouchPending,
  errors: unknown[],
): readonly LanePlan[] {
  const valid: LanePlan[] = []
  for (const plan of pending.plans) {
    if (!pending.active || hub.touchPending !== pending)
      break
    try {
      if (touchPlanIsCurrent(hub, pending, plan))
        valid.push(plan)
    }
    catch (error) {
      errors.push(error)
    }
  }
  const plans = Object.freeze(valid)
  if (pending.active && hub.touchPending === pending)
    pending.plans = plans
  return plans
}

function touchPointerMatches(pending: TouchPending, event: PointerEvent): boolean {
  return event.pointerType === 'touch'
    && event.pointerId === pending.pointerId
    && event.isPrimary === pending.isPrimary
}

function touchClickMatches(
  hub: HubContext,
  pending: TouchPending,
  event: MouseEvent,
  path: readonly EventTarget[],
): boolean {
  if (!pending.completed || path[0] !== pending.path[0] || !path.includes(hub.doc))
    return false
  const pointerLike = event as MouseEvent & Partial<Pick<PointerEvent, 'isPrimary' | 'pointerId' | 'pointerType'>>
  if (pointerLike.pointerType && pointerLike.pointerType !== 'touch')
    return false
  if (typeof pointerLike.isPrimary === 'boolean' && pointerLike.isPrimary !== pending.isPrimary)
    return false
  return typeof pointerLike.pointerId !== 'number' || pointerLike.pointerId === pending.pointerId
}

export function routeTouchInterruption(hub: HubContext, expected: TouchPending): void {
  if (hub.dispatching || hub.touchPending !== expected)
    return
  hub.dispatching = true
  const errors = cancelTouchPending(hub, expected)
  hub.finishDispatch(errors)
  throwCollectedErrors(errors, '[xh] DismissableLayer 取消触摸计划失败')
}

function routeTouchPointerUp(hub: HubContext, pending: TouchPending, event: PointerEvent): void {
  if (hub.dispatching || hub.touchPending !== pending)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  try {
    let current = false
    try {
      const plans = touchPointerMatches(pending, event)
        ? collectCurrentTouchPlans(hub, pending, errors)
        : Object.freeze([])
      current = plans.length > 0 && pending.active && hub.touchPending === pending
    }
    catch (error) {
      errors.push(error)
    }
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

function routeTouchClick(hub: HubContext, pending: TouchPending, event: MouseEvent): void {
  if (hub.dispatching || hub.touchPending !== pending)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  try {
    let path: readonly EventTarget[] | null = null
    let current = false
    let plans: readonly LanePlan[] = Object.freeze([])
    try {
      path = Object.freeze([...event.composedPath()])
      if (touchClickMatches(hub, pending, event, path))
        plans = collectCurrentTouchPlans(hub, pending, errors)
      current = plans.length > 0 && pending.active && hub.touchPending === pending
    }
    catch (error) {
      errors.push(error)
    }
    errors.push(...cancelTouchPending(hub, pending))
    if (current) {
      const options: OutsideEventOptions = { kind: 'pointer', event: pending.pointer }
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
