/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 lane 快照与候选阶段的复核：Escape 与层外交互共用，每一步都确认层栈、参与者与节点仍是计划时那一份。

import type { Layer, LayerRegistry } from '../../kernel'
import type { HubContext, Lane, LaneCapture, LanePlan, OutsideKind, PlannedCandidate } from './hub-context'
import { assertFrozenSnapshot, participantTokenIsCurrent } from './hub-context'
import { shieldsParentsOnly } from './layer-stack'
import { matchesDismissRemainder } from './route'

export interface CandidateStage {
  readonly candidate: PlannedCandidate
  readonly snapshot: readonly Layer[]
  readonly node: HTMLElement | null
}

/** 这一层收 Escape：没登记 passesEscape 的层都收。 */
export function takesEscape(layer: Layer): boolean {
  return !layer.passesEscape
}

/** 快照里最上面一个收 Escape 的层的下标；一个都没有时是 -1。 */
export function topEscapeIndex(snapshot: readonly Layer[]): number {
  // 从栈顶向下找第一个收 Escape 的层
  for (let index = snapshot.length - 1; index >= 0; index--) {
    if (takesEscape(snapshot[index]!))
      return index
  }
  return -1
}

/** 给一条 lane 拍层栈快照（冻结）；层栈注册表不属于 hub 的文档就报错。 */
export function captureLane(hub: HubContext, lane: Lane): LaneCapture {
  // 注册表跨出了 hub 的 Document：报错
  if (lane.registry.ownerDocument !== hub.doc)
    throw new Error('[xh] DismissableLayer lane 的 LayerRegistry 已跨出 Hub Document')
  const snapshot = lane.registry.list()
  assertFrozenSnapshot(snapshot)
  return Object.freeze({ lane, snapshot })
}

/** 候选阶段开始前的复核：层栈必须正是预期的那份、与原计划一致（只少了已退栈的层）、候选仍有效且节点没变；通过才返回阶段对象，否则 null。 */
export function beginStage(
  plan: LanePlan,
  candidate: PlannedCandidate,
  expectedSnapshot: readonly Layer[],
  popped: ReadonlySet<Layer>,
  kind: 'escape' | OutsideKind,
): CandidateStage | null {
  const current = plan.lane.registry.list()
  assertFrozenSnapshot(current)
  // 层栈已变、与计划不符（已退栈的除外），或候选已不是原来那一个：放弃
  if (current !== expectedSnapshot
    || !matchesDismissRemainder(current, plan.snapshot, popped)
    || !candidateIdentityIsCurrent(candidate, current, kind)) {
    return null
  }
  const node = candidate.participant.resolveNode()
  // 重新取到的节点与计划时不同：放弃
  if (node !== candidate.node || !candidateIdentityIsCurrent(candidate, current, kind)) {
    return null
  }
  return Object.freeze({ candidate, snapshot: current, node })
}

/** 候选是否仍是计划时的那一个：登记有效、所在 lane 的层栈没变、且仍处在应有的栈位（见 candidateHoldsTop）。 */
function candidateIdentityIsCurrent(
  candidate: PlannedCandidate,
  snapshot: readonly Layer[],
  kind: 'escape' | OutsideKind,
): boolean {
  const { participant, layer } = candidate
  return participantTokenIsCurrent(participant, kind)
    && participant.lane.registry.list() === snapshot
    && candidateHoldsTop(participant.lane.registry, layer, snapshot, kind)
}

/**
 * Escape 只认收 Escape 的层里的栈顶：之上只容许留着登记了 passesEscape 的层。层外交互的候选之上只容许留着悬停就出现的层：没被这次交互碰到的、
 * 否决了层外票的、收到关闭意图却还没退栈的（其中也有开在候选内容里的）；其余的层留在上面就不是原计划的栈。
 */
function candidateHoldsTop(
  registry: LayerRegistry,
  layer: Layer,
  snapshot: readonly Layer[],
  kind: 'escape' | OutsideKind,
): boolean {
  // Escape：层栈没变，且这一层仍是最上面收 Escape 的那个
  if (kind === 'escape')
    return registry.list() === snapshot && topEscapeIndex(snapshot) === snapshot.indexOf(layer)
  // 层外交互：从栈顶向下，只允许悬停就出现的层压在候选之上；走到候选自己才成立
  for (let index = snapshot.length - 1; index >= 0; index--) {
    const above = snapshot[index]!
    // 走到候选自己：成立
    if (above === layer)
      return true
    // 压在上面的层不是悬停就出现的：候选已不在原来的栈位
    if (!shieldsParentsOnly(above))
      return false
  }
  return false
}

/** 阶段是否仍有效：候选没变、节点没换。分发事件、调回调之后都要重新核对。 */
export function stageIsCurrent(stage: CandidateStage, kind: 'escape' | OutsideKind): boolean {
  const { candidate } = stage
  // 候选已变：失效
  if (!candidateIdentityIsCurrent(candidate, stage.snapshot, kind))
    return false
  const node = candidate.participant.resolveNode()
  return node === stage.node && candidateIdentityIsCurrent(candidate, stage.snapshot, kind)
}

/** 把投票事件发到层节点上、再调回调；分发后与回调后各复核一次，任何一次失效就返回 false，投票作废。 */
export function dispatchVote<T>(
  stage: CandidateStage,
  kind: 'escape' | OutsideKind,
  vote: CustomEvent<T>,
  callback?: (event: CustomEvent<T>) => void,
): boolean {
  stage.node?.dispatchEvent(vote)
  // 事件监听里层栈或候选变了：投票作废
  if (!stageIsCurrent(stage, kind))
    return false
  callback?.(vote)
  return stageIsCurrent(stage, kind)
}
