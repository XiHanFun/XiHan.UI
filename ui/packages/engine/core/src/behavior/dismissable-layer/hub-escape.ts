/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 Escape 路由：capture 阶段逐条 lane 定下后备出口并交收 Escape 的栈顶层表决，冒泡阶段在没人拦下时执行后备出口。

import type { EscapeFallbackState, EscapeFallbackToken, EscapeLaneCapture, EscapeLanePlan, HubContext, Lane, LaneCapture, LanePlan } from './hub-context'
import type { CandidateStage } from './hub-stage'
import { EV_ESCAPE_KEY_DOWN } from '../../kernel'
import { participantTokenIsCurrent, throwCollectedErrors } from './hub-context'
import { beginStage, captureLane, dispatchVote, takesEscape, topEscapeIndex } from './hub-stage'
import { cancelTouchPending } from './hub-touch'

function captureEscapeLane(hub: HubContext, lane: Lane): EscapeLaneCapture {
  const fallbackSnapshot = lane.fallbacks
  if (!Object.isFrozen(fallbackSnapshot))
    throw new Error('[xh] EscapeFallback lane 必须持有冻结 token 快照')
  return Object.freeze({ ...captureLane(hub, lane), fallbackSnapshot })
}

function escapeCaptureIsCurrent(hub: HubContext, capture: EscapeLaneCapture): boolean {
  return hub.lanes.get(capture.lane.registry) === capture.lane
    && capture.lane.registry.list() === capture.snapshot
    && capture.lane.fallbacks === capture.fallbackSnapshot
}

function planEscapeFallback(hub: HubContext, capture: EscapeLaneCapture): EscapeLanePlan | null {
  if (capture.snapshot.some(takesEscape)) {
    return Object.freeze({
      ...capture,
      consumed: true,
      fallbackStates: Object.freeze([]),
      fallback: null,
    })
  }
  if (!escapeCaptureIsCurrent(hub, capture))
    return null

  const fallbackStates: EscapeFallbackState[] = []
  let fallback: EscapeFallbackToken | null = null
  for (let index = capture.fallbackSnapshot.length - 1; index >= 0; index--) {
    const token = capture.fallbackSnapshot[index]!
    if (!token.active || token.hub !== hub || token.lane !== capture.lane)
      return null
    const isEnabled = token.isEnabled
    const enabled = isEnabled()
    if (!escapeCaptureIsCurrent(hub, capture) || !token.active)
      return null
    fallbackStates.push(Object.freeze({ token, enabled }))
    if (enabled) {
      fallback = token
      break
    }
  }
  return Object.freeze({
    ...capture,
    consumed: false,
    fallbackStates: Object.freeze(fallbackStates),
    fallback,
  })
}

function executeEscapeFallback(hub: HubContext, plan: EscapeLanePlan, event: KeyboardEvent): void {
  if (plan.consumed || plan.fallback === null || !escapeCaptureIsCurrent(hub, plan))
    return

  let fallback: EscapeFallbackToken | null = null
  for (const state of plan.fallbackStates) {
    const { token } = state
    if (!token.active || token.hub !== hub || token.lane !== plan.lane)
      return
    const isEnabled = token.isEnabled
    const enabled = isEnabled()
    if (!escapeCaptureIsCurrent(hub, plan) || !token.active || enabled !== state.enabled)
      return
    if (enabled) {
      fallback = token
      break
    }
  }
  if (fallback !== plan.fallback || !fallback.active)
    return
  const onEscape = fallback.onEscape
  onEscape(event)
}

function planEscape(capture: LaneCapture): LanePlan {
  if (capture.lane.registry.list() !== capture.snapshot)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const index = topEscapeIndex(capture.snapshot)
  if (index < 0)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const layer = capture.snapshot[index]!
  const participant = capture.lane.participants.get(layer)
  if (!participant || !participant.active || !participant.armed)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const node = participant.resolveNode()
  if (capture.lane.registry.list() !== capture.snapshot
    || !participantTokenIsCurrent(participant, 'escape')) {
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  }
  return Object.freeze({
    ...capture,
    candidates: Object.freeze([{ participant, layer, index, node }]),
  })
}

function voteEscape(hub: HubContext, stage: CandidateStage, event: KeyboardEvent): boolean {
  const vote = new hub.win.CustomEvent(EV_ESCAPE_KEY_DOWN, {
    bubbles: false,
    cancelable: true,
    detail: { originalEvent: event },
  })
  return dispatchVote(stage, 'escape', vote, stage.candidate.participant.options.onEscapeKeyDown)
    && !vote.defaultPrevented
}

function executeEscape(hub: HubContext, plan: LanePlan, event: KeyboardEvent): void {
  const candidate = plan.candidates[0]
  if (!candidate)
    return
  const stage = beginStage(plan, candidate, plan.snapshot, new Set(), 'escape')
  if (stage && voteEscape(hub, stage, event)) {
    const onDismiss = candidate.participant.options.onDismiss
    onDismiss('escape-key')
  }
}

export function routeEscapeCapture(hub: HubContext, event: KeyboardEvent): void {
  if (hub.dispatching)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  try {
    errors.push(...cancelTouchPending(hub))
    const captures: EscapeLaneCapture[] = []
    for (const lane of Array.from(hub.lanes.values())) {
      try {
        captures.push(captureEscapeLane(hub, lane))
      }
      catch (error) {
        errors.push(error)
      }
    }

    const fallbackPlans: EscapeLanePlan[] = []
    for (const capture of captures) {
      try {
        const plan = planEscapeFallback(hub, capture)
        if (plan)
          fallbackPlans.push(plan)
      }
      catch (error) {
        errors.push(error)
      }
    }
    hub.escapePlans.set(event, Object.freeze(fallbackPlans))

    const layerPlans: LanePlan[] = []
    for (const capture of captures) {
      try {
        layerPlans.push(planEscape(capture))
      }
      catch (error) {
        errors.push(error)
      }
    }
    for (const plan of layerPlans) {
      try {
        executeEscape(hub, plan, event)
      }
      catch (error) {
        errors.push(error)
      }
    }
  }
  finally {
    hub.finishDispatch(errors)
  }
  throwCollectedErrors(errors, '[xh] DismissableLayer Hub 多条 lane 处理失败')
}

export function routeEscapeBubble(hub: HubContext, event: KeyboardEvent): void {
  const plans = hub.escapePlans.get(event)
  if (!plans || hub.dispatching)
    return
  hub.escapePlans.delete(event)
  if (event.defaultPrevented)
    return

  hub.dispatching = true
  const errors: unknown[] = []
  try {
    for (const plan of plans) {
      try {
        executeEscapeFallback(hub, plan, event)
      }
      catch (error) {
        errors.push(error)
      }
    }
  }
  finally {
    hub.finishDispatch(errors)
  }
  throwCollectedErrors(errors, '[xh] EscapeFallback Hub 多条 lane 处理失败')
}
