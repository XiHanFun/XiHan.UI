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

/** 给一条 lane 拍层栈快照（Escape 版）：除层栈快照外还记下备援列表的冻结快照。 */
function captureEscapeLane(hub: HubContext, lane: Lane): EscapeLaneCapture {
  const fallbackSnapshot = lane.fallbacks
  // 备援列表必须是冻结的，才能靠引用判断期间有没有增删
  if (!Object.isFrozen(fallbackSnapshot))
    throw new Error('[xh] EscapeFallback lane 必须持有冻结 token 快照')
  return Object.freeze({ ...captureLane(hub, lane), fallbackSnapshot })
}

/** 计划之后这条 lane 是否原样：lane 仍登记在 hub 里，层栈快照与备援列表的引用都没换。 */
function escapeCaptureIsCurrent(hub: HubContext, capture: EscapeLaneCapture): boolean {
  return hub.lanes.get(capture.lane.registry) === capture.lane
    && capture.lane.registry.list() === capture.snapshot
    && capture.lane.fallbacks === capture.fallbackSnapshot
}

/** 在捕获阶段为一条 lane 计划 Escape 备援：栈里有层处理 Escape 就不需要备援；否则从最新登记的备援往前找第一个启用的。返回 null 表示计划期间状态变了，放弃。 */
function planEscapeFallback(hub: HubContext, capture: EscapeLaneCapture): EscapeLanePlan | null {
  // 栈里有收 Escape 的层：Escape 归层处理，备援不启用（consumed）
  if (capture.snapshot.some(takesEscape)) {
    return Object.freeze({
      ...capture,
      consumed: true,
      fallbackStates: Object.freeze([]),
      fallback: null,
    })
  }
  // lane 在这之后变了：放弃计划
  if (!escapeCaptureIsCurrent(hub, capture))
    return null

  const fallbackStates: EscapeFallbackState[] = []
  let fallback: EscapeFallbackToken | null = null
  // 从最新登记的备援往前找
  for (let index = capture.fallbackSnapshot.length - 1; index >= 0; index--) {
    const token = capture.fallbackSnapshot[index]!
    // 备援已失效，或不属于这个 hub 与 lane：放弃
    if (!token.active || token.hub !== hub || token.lane !== capture.lane)
      return null
    const isEnabled = token.isEnabled
    const enabled = isEnabled()
    // 询问 isEnabled 期间 lane 或备援变了：放弃
    if (!escapeCaptureIsCurrent(hub, capture) || !token.active)
      return null
    fallbackStates.push(Object.freeze({ token, enabled }))
    // 找到第一个启用的就停；记下的 fallbackStates 留给冒泡阶段复核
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

/** 冒泡阶段执行备援：按计划里记下的状态重新复核一遍，一切如旧才调用选中备援的 onEscape。 */
function executeEscapeFallback(hub: HubContext, plan: EscapeLanePlan, event: KeyboardEvent): void {
  // 已有层处理、没有可用备援，或 lane 已变：不执行
  if (plan.consumed || plan.fallback === null || !escapeCaptureIsCurrent(hub, plan))
    return

  let fallback: EscapeFallbackToken | null = null
  // 按计划记下的顺序重新询问每个备援
  for (const state of plan.fallbackStates) {
    const { token } = state
    // 备援失效或换了归属：放弃
    if (!token.active || token.hub !== hub || token.lane !== plan.lane)
      return
    const isEnabled = token.isEnabled
    const enabled = isEnabled()
    // 询问期间状态变了，或启用结果与计划时不同：放弃
    if (!escapeCaptureIsCurrent(hub, plan) || !token.active || enabled !== state.enabled)
      return
    // 找到第一个启用的
    if (enabled) {
      fallback = token
      break
    }
  }
  // 选中的备援与计划不符或已失效：不执行
  if (fallback !== plan.fallback || !fallback.active)
    return
  const onEscape = fallback.onEscape
  onEscape(event)
}

/** 为一条 lane 计划 Escape 关闭：只取栈顶那个收 Escape 的层当候选；期间状态有变化则候选为空。 */
function planEscape(capture: LaneCapture): LanePlan {
  // 层栈已不是拍快照时那一份：不关任何层
  if (capture.lane.registry.list() !== capture.snapshot)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const index = topEscapeIndex(capture.snapshot)
  // 栈里没有收 Escape 的层
  if (index < 0)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const layer = capture.snapshot[index]!
  const participant = capture.lane.participants.get(layer)
  // 该层没登记参与者、已失效，或还没武装（刚打开的那一拍）：不关
  if (!participant || !participant.active || !participant.armed)
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const node = participant.resolveNode()
  // 取节点期间层栈或登记变了：放弃
  if (capture.lane.registry.list() !== capture.snapshot
    || !participantTokenIsCurrent(participant, 'escape')) {
    return Object.freeze({ ...capture, candidates: Object.freeze([]) })
  }
  return Object.freeze({
    ...capture,
    candidates: Object.freeze([{ participant, layer, index, node }]),
  })
}

/** 向层节点发一个可取消的 Escape 投票事件，再调 onEscapeKeyDown 回调；返回 true 表示无人否决、可以关闭。 */
function voteEscape(hub: HubContext, stage: CandidateStage, event: KeyboardEvent): boolean {
  const vote = new hub.win.CustomEvent(EV_ESCAPE_KEY_DOWN, {
    bubbles: false,
    cancelable: true,
    detail: { originalEvent: event },
  })
  return dispatchVote(stage, 'escape', vote, stage.candidate.participant.options.onEscapeKeyDown)
    && !vote.defaultPrevented
}

/** 执行一条 lane 的 Escape 关闭：候选复核通过且无人否决，才通知 onDismiss('escape-key')。 */
function executeEscape(hub: HubContext, plan: LanePlan, event: KeyboardEvent): void {
  const candidate = plan.candidates[0]
  // 没有候选
  if (!candidate)
    return
  const stage = beginStage(plan, candidate, plan.snapshot, new Set(), 'escape')
  // 复核通过且没被否决：通知关闭（是否真的退栈由使用方决定）
  if (stage && voteEscape(hub, stage, event)) {
    const onDismiss = candidate.participant.options.onDismiss
    onDismiss('escape-key')
  }
}

/** 捕获阶段处理 Escape：先取消触摸计划，给每条 lane 拍快照、算出备援计划（存起来等冒泡阶段）与层关闭计划，再执行各层关闭。错误逐条收集，最后统一抛出。 */
export function routeEscapeCapture(hub: HubContext, event: KeyboardEvent): void {
  // 正在分发中（重入）：忽略
  if (hub.dispatching)
    return
  hub.dispatching = true
  const errors: unknown[] = []
  // try/finally 保证无论成败都走 finishDispatch 收尾
  try {
    errors.push(...cancelTouchPending(hub))
    const captures: EscapeLaneCapture[] = []
    // 逐条 lane 拍快照，某条失败不影响其他
    for (const lane of Array.from(hub.lanes.values())) {
      try {
        captures.push(captureEscapeLane(hub, lane))
      }
      catch (error) {
        errors.push(error)
      }
    }

    const fallbackPlans: EscapeLanePlan[] = []
    // 先为每条 lane 算备援计划
    for (const capture of captures) {
      try {
        const plan = planEscapeFallback(hub, capture)
        // 算出了计划才记
        if (plan)
          fallbackPlans.push(plan)
      }
      catch (error) {
        errors.push(error)
      }
    }
    // 备援计划按事件存起来，冒泡阶段再取
    hub.escapePlans.set(event, Object.freeze(fallbackPlans))

    const layerPlans: LanePlan[] = []
    // 再为每条 lane 算层关闭计划
    for (const capture of captures) {
      try {
        layerPlans.push(planEscape(capture))
      }
      catch (error) {
        errors.push(error)
      }
    }
    // 最后逐条执行层关闭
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

/** 冒泡阶段处理 Escape 备援：只在捕获阶段存过计划、没在分发、事件没被别处 preventDefault 时才执行。 */
export function routeEscapeBubble(hub: HubContext, event: KeyboardEvent): void {
  const plans = hub.escapePlans.get(event)
  // 没有捕获阶段存下的计划，或正在分发：不处理
  if (!plans || hub.dispatching)
    return
  hub.escapePlans.delete(event)
  // 事件已被别处处理（preventDefault）：备援让位
  if (event.defaultPrevented)
    return

  hub.dispatching = true
  const errors: unknown[] = []
  try {
    // 逐条 lane 执行备援，某条失败不影响其他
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
