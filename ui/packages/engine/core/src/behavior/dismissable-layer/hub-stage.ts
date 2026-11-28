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
  for (let index = snapshot.length - 1; index >= 0; index--) {
    if (takesEscape(snapshot[index]!))
      return index
  }
  return -1
}

export function captureLane(hub: HubContext, lane: Lane): LaneCapture {
  if (lane.registry.ownerDocument !== hub.doc)
    throw new Error('[xh] DismissableLayer lane 的 LayerRegistry 已跨出 Hub Document')
  const snapshot = lane.registry.list()
  assertFrozenSnapshot(snapshot)
  return Object.freeze({ lane, snapshot })
}

export function beginStage(
  plan: LanePlan,
  candidate: PlannedCandidate,
  expectedSnapshot: readonly Layer[],
  popped: ReadonlySet<Layer>,
  kind: 'escape' | OutsideKind,
): CandidateStage | null {
  const current = plan.lane.registry.list()
  assertFrozenSnapshot(current)
  if (current !== expectedSnapshot
    || !matchesDismissRemainder(current, plan.snapshot, popped)
    || !candidateIdentityIsCurrent(candidate, current, kind)) {
    return null
  }
  const node = candidate.participant.resolveNode()
  if (node !== candidate.node || !candidateIdentityIsCurrent(candidate, current, kind)) {
    return null
  }
  return Object.freeze({ candidate, snapshot: current, node })
}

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
  if (kind === 'escape')
    return registry.list() === snapshot && topEscapeIndex(snapshot) === snapshot.indexOf(layer)
  for (let index = snapshot.length - 1; index >= 0; index--) {
    const above = snapshot[index]!
    if (above === layer)
      return true
    if (!shieldsParentsOnly(above))
      return false
  }
  return false
}

export function stageIsCurrent(stage: CandidateStage, kind: 'escape' | OutsideKind): boolean {
  const { candidate } = stage
  if (!candidateIdentityIsCurrent(candidate, stage.snapshot, kind))
    return false
  const node = candidate.participant.resolveNode()
  return node === stage.node && candidateIdentityIsCurrent(candidate, stage.snapshot, kind)
}

export function dispatchVote<T>(
  stage: CandidateStage,
  kind: 'escape' | OutsideKind,
  vote: CustomEvent<T>,
  callback?: (event: CustomEvent<T>) => void,
): boolean {
  stage.node?.dispatchEvent(vote)
  if (!stageIsCurrent(stage, kind))
    return false
  callback?.(vote)
  return stageIsCurrent(stage, kind)
}
