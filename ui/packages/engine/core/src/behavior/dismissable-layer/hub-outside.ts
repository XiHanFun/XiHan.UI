/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供层外交互路由：pointer 与 focus 共用一条计划、表决与提交的流水线，自栈顶向下消解没被这次交互碰到的层。

import type { Layer } from '../../kernel'
import type { HubContext, LaneCapture, LanePlan, OutsideEventOptions, OutsideKind, Participant, PlannedCandidate } from './hub-context'
import type { CandidateStage } from './hub-stage'
import type { DismissPathHit, DismissRouteEntry, DismissRouteReadiness } from './route'
import type { DismissReason } from './types'
import {
  contains,
  DATA_INERT_EXEMPT,
  EV_FOCUS_OUTSIDE,
  EV_INTERACT_OUTSIDE,
  EV_POINTER_DOWN_OUTSIDE,
} from '../../kernel'
import { assertFrozenSnapshot, participantTokenIsCurrent, throwCollectedErrors, throwWithCleanup } from './hub-context'
import { beginStage, captureLane, dispatchVote, stageIsCurrent } from './hub-stage'
import { shieldsParentsOnly } from './layer-stack'
import {
  dismissPathIncludes,
  isDismissRouteBlocked,
  isDismissRouteTerminal,
  matchesDismissRemainder,
  planOutsideDismissRoute,
} from './route'

export interface OutsidePlanSet {
  readonly path: readonly EventTarget[]
  readonly plans: readonly LanePlan[]
}

/** onDismiss 之后的层栈：候选确实退栈了，或者原样留着（受控、退场还没播完）。 */
interface DismissTransition {
  readonly snapshot: readonly Layer[]
  readonly popped: boolean
}

/** 层外票的结果：还在层外的命中位置，或者被否决（这时还没复核阶段）；null 即这一阶段已经作废或目标落进了层内。 */
type OutsideVote = Exclude<DismissPathHit, 'inside'> | 'vetoed' | null

function pathIsInertExempt(path: readonly EventTarget[]): boolean {
  return path.some((target) => {
    const candidate = target as { hasAttribute?: (name: string) => boolean }
    return typeof candidate.hasAttribute === 'function' && candidate.hasAttribute(DATA_INERT_EXEMPT)
  })
}

function participantReadiness(
  participant: Participant,
  kind: OutsideKind,
): Extract<DismissRouteReadiness, 'ready' | 'unarmed'> {
  if (!participant.active || !participant.armed || (kind === 'focus' && participant.justDismissed))
    return 'unarmed'
  return 'ready'
}

export function clearJustDismissed(participant: Participant): void {
  const frame = participant.justDismissedFrame
  participant.justDismissedFrame = null
  participant.justDismissed = false
  if (frame !== null)
    participant.hub.win.cancelAnimationFrame(frame)
}

function markJustDismissed(participant: Participant): void {
  clearJustDismissed(participant)
  participant.justDismissed = true
  try {
    participant.justDismissedFrame = participant.hub.win.requestAnimationFrame(() => {
      participant.justDismissedFrame = null
      participant.justDismissed = false
    })
  }
  catch (error) {
    participant.justDismissedFrame = null
    participant.justDismissed = false
    throw error
  }
}

function planOutside(
  capture: LaneCapture,
  path: readonly EventTarget[],
  kind: OutsideKind,
  inertExempt: boolean,
): LanePlan {
  const entries: DismissRouteEntry<PlannedCandidate>[] = []
  const abandoned = (): LanePlan => Object.freeze({ ...capture, candidates: Object.freeze([]) })
  const moved = (): boolean => capture.lane.registry.list() !== capture.snapshot
  // 挡下这次交互的、悬停就出现的层留在原处的节点（根节点与分支）：更低的层把其中一个装在自己的内容里，就由它护着
  const guarded: Element[] = []
  if (moved())
    return abandoned()
  if (!inertExempt) {
    for (let index = capture.snapshot.length - 1; index >= 0; index--) {
      if (moved())
        return abandoned()
      const layer = capture.snapshot[index]!
      const parentsOnly = shieldsParentsOnly(layer)
      const participant = capture.lane.participants.get(layer)
      // undefined 即这一层的 getter 还没读过
      let node: HTMLElement | null | undefined
      let branches: Element[] | undefined
      let entry: DismissRouteEntry<PlannedCandidate>
      if (!participant) {
        entry = { readiness: 'missing-participant', parentsOnly }
      }
      else {
        const readiness = participantReadiness(participant, kind)
        if (readiness !== 'ready') {
          entry = { readiness, parentsOnly }
        }
        else {
          node = participant.resolveNode()
          if (moved() || !participantTokenIsCurrent(participant, kind))
            return abandoned()
          const content = node
          if (content === null) {
            entry = { readiness: 'missing-node', parentsOnly }
          }
          else if (guarded.some(origin => origin !== content && contains(content, origin))) {
            entry = { readiness: 'shielded', parentsOnly }
          }
          else {
            let hit: DismissPathHit = 'outside'
            if (path.includes(content)) {
              hit = 'inside'
            }
            else {
              branches = layer.branches()
              if (moved() || !participantTokenIsCurrent(participant, kind))
                return abandoned()
              const insideBranch = dismissPathIncludes(path, branches)
              if (moved() || !participantTokenIsCurrent(participant, kind))
                return abandoned()
              if (insideBranch) {
                hit = 'inside'
              }
              else {
                const surfaces = layer.surfaces()
                if (moved() || !participantTokenIsCurrent(participant, kind))
                  return abandoned()
                hit = dismissPathIncludes(path, surfaces) ? 'surface' : 'outside'
                if (moved() || !participantTokenIsCurrent(participant, kind))
                  return abandoned()
              }
            }
            entry = { candidate: { participant, layer, index, node: content }, hit, readiness: 'ready', parentsOnly }
          }
        }
      }
      entries.push(entry)
      if (isDismissRouteTerminal(entry))
        break
      if (isDismissRouteBlocked(entry)) {
        // 走到这里的只有悬停就出现的层：它挡下了这次交互，自己不成为屏障，只把留在原处的节点记下来
        if (node === undefined) {
          node = participant ? participant.resolveNode() : layer.node()
          if (moved())
            return abandoned()
        }
        branches ??= layer.branches()
        if (moved() || (entry.readiness === 'ready' && !participantTokenIsCurrent(entry.candidate.participant, kind)))
          return abandoned()
        if (node)
          guarded.push(node)
        guarded.push(...branches)
      }
    }
  }
  const plan = planOutsideDismissRoute(entries, inertExempt)
  return Object.freeze({ ...capture, candidates: plan.candidates })
}

function voteOutside(
  hub: HubContext,
  stage: CandidateStage,
  options: OutsideEventOptions,
  path: readonly EventTarget[],
): OutsideVote {
  const { participant } = stage.candidate
  let specific: CustomEvent<{ originalEvent: PointerEvent | FocusEvent }>
  if (options.kind === 'pointer') {
    const pointerVote = new hub.win.CustomEvent(EV_POINTER_DOWN_OUTSIDE, {
      bubbles: false,
      cancelable: true,
      detail: { originalEvent: options.event },
    })
    if (!dispatchVote(stage, options.kind, pointerVote, participant.options.onPointerDownOutside))
      return null
    specific = pointerVote
  }
  else {
    const focusVote = new hub.win.CustomEvent(EV_FOCUS_OUTSIDE, {
      bubbles: false,
      cancelable: true,
      detail: { originalEvent: options.event },
    })
    if (!dispatchVote(stage, options.kind, focusVote, participant.options.onFocusOutside))
      return null
    specific = focusVote
  }
  const interact = new hub.win.CustomEvent(EV_INTERACT_OUTSIDE, {
    bubbles: false,
    cancelable: true,
    detail: { originalEvent: options.event },
  })
  if (!dispatchVote(stage, options.kind, interact, participant.options.onInteractOutside))
    return null
  if (specific.defaultPrevented || interact.defaultPrevented)
    return 'vetoed'
  if (!stageIsCurrent(stage, options.kind))
    return null
  const hit = readStageHit(stage, options.kind, path)
  return hit !== null && hit !== 'inside' ? hit : null
}

function readStageHit(
  stage: CandidateStage,
  kind: OutsideKind,
  path: readonly EventTarget[],
): DismissPathHit | null {
  if (!stageIsCurrent(stage, kind))
    return null
  const { layer } = stage.candidate
  if (stage.node !== null && path.includes(stage.node))
    return 'inside'
  const branches = layer.branches()
  if (!stageIsCurrent(stage, kind))
    return null
  const insideBranch = dismissPathIncludes(path, branches)
  if (!stageIsCurrent(stage, kind))
    return null
  if (insideBranch)
    return 'inside'
  const surfaces = layer.surfaces()
  if (!stageIsCurrent(stage, kind))
    return null
  const onSurface = dismissPathIncludes(path, surfaces)
  return stageIsCurrent(stage, kind) ? (onSurface ? 'surface' : 'outside') : null
}

function stageOutsideHit(
  stage: CandidateStage,
  kind: OutsideKind,
  path: readonly EventTarget[],
): DismissPathHit | null {
  const hit = readStageHit(stage, kind, path)
  return hit !== 'inside' ? hit : null
}

function observeDismissTransition(
  plan: LanePlan,
  stage: CandidateStage,
  popped: ReadonlySet<Layer>,
  reason: DismissReason,
): DismissTransition | null {
  const snapshots: Array<readonly Layer[]> = []
  let observing = false
  const unsubscribe = plan.lane.registry.subscribe((snapshot) => {
    if (observing) {
      assertFrozenSnapshot(snapshot)
      snapshots.push(snapshot)
    }
  })
  let primaryFound = false
  let primaryError: unknown
  try {
    observing = true
    const onDismiss = stage.candidate.participant.options.onDismiss
    onDismiss(reason)
  }
  catch (error) {
    primaryFound = true
    primaryError = error
  }
  finally {
    observing = false
  }
  const cleanupErrors: unknown[] = []
  try {
    unsubscribe()
  }
  catch (error) {
    cleanupErrors.push(error)
  }
  if (primaryFound)
    throwWithCleanup(primaryError, cleanupErrors, '[xh] DismissableLayer onDismiss 与层栈观察清理同时失败')
  throwCollectedErrors(cleanupErrors, '[xh] DismissableLayer 层栈观察清理失败')

  const committed = snapshots[0]
  const current = plan.lane.registry.list()
  assertFrozenSnapshot(current)
  // 层栈原样：候选只收到了关闭意图，没有退栈
  if (current === stage.snapshot)
    return Object.freeze({ snapshot: current, popped: false })
  if (!committed
    || current !== committed
    || !matchesDismissRemainder(committed, plan.snapshot, new Set(popped).add(stage.candidate.layer))) {
    return null
  }
  return Object.freeze({ snapshot: current, popped: true })
}

function dismissOutside(
  plan: LanePlan,
  stage: CandidateStage,
  popped: ReadonlySet<Layer>,
  kind: OutsideKind,
): DismissTransition | null {
  const participant = stage.candidate.participant
  if (kind === 'focus')
    return observeDismissTransition(plan, stage, popped, 'focus-outside')

  markJustDismissed(participant)
  try {
    if (!stageIsCurrent(stage, kind)) {
      clearJustDismissed(participant)
      return null
    }
    return observeDismissTransition(plan, stage, popped, 'pointer-down-outside')
  }
  catch (primaryError) {
    const cleanupErrors: unknown[] = []
    try {
      clearJustDismissed(participant)
    }
    catch (cleanupError) {
      cleanupErrors.push(cleanupError)
    }
    throwWithCleanup(
      primaryError,
      cleanupErrors,
      '[xh] DismissableLayer pointer 提交与焦点抑制清理同时失败',
    )
  }
}

export function executeOutside(
  hub: HubContext,
  plan: LanePlan,
  options: OutsideEventOptions,
  path: readonly EventTarget[],
): void {
  const { kind } = options
  let expectedSnapshot = plan.snapshot
  const popped = new Set<Layer>()
  for (const candidate of plan.candidates) {
    const stage = beginStage(plan, candidate, expectedSnapshot, popped, kind)
    if (!stage)
      return
    const stageHit = stageOutsideHit(stage, kind, path)
    if (stageHit === null)
      return
    const finalHit = voteOutside(hub, stage, options, path)
    if (finalHit === null)
      return
    if (finalHit !== 'vetoed') {
      const transition = dismissOutside(plan, stage, popped, kind)
      if (!transition)
        return
      if (stageHit === 'surface' || finalHit === 'surface')
        return
      if (transition.popped) {
        popped.add(candidate.layer)
        expectedSnapshot = transition.snapshot
        continue
      }
    }
    // 这一层留在栈里（否决了层外票，或收到关闭意图却没退栈）：经按下、聚焦打开的层挡住它下面每一层；
    // 悬停就出现的层在层外时谁也不护，更低的层连同它开在其内容里的那一层照常消解
    if (!shieldsParentsOnly(candidate.layer))
      return
  }
}

export function planOutsideEvent(
  hub: HubContext,
  options: OutsideEventOptions,
  errors: unknown[],
): OutsidePlanSet | null {
  const { kind, event } = options
  let path: readonly EventTarget[] | null = null
  try {
    path = Object.freeze([...event.composedPath()])
  }
  catch (error) {
    errors.push(error)
  }

  const captures: LaneCapture[] = []
  for (const lane of Array.from(hub.lanes.values())) {
    try {
      captures.push(captureLane(hub, lane))
    }
    catch (error) {
      errors.push(error)
    }
  }

  if (!path)
    return null
  let inertExempt = false
  try {
    inertExempt = pathIsInertExempt(path)
  }
  catch (error) {
    errors.push(error)
    return null
  }
  const plans: LanePlan[] = []
  for (const capture of captures) {
    try {
      plans.push(planOutside(capture, path, kind, inertExempt))
    }
    catch (error) {
      errors.push(error)
    }
  }
  return Object.freeze({ path, plans: Object.freeze(plans) })
}

export function executeOutsidePlans(
  hub: HubContext,
  routing: OutsidePlanSet,
  options: OutsideEventOptions,
  errors: unknown[],
): void {
  for (const plan of routing.plans) {
    try {
      executeOutside(hub, plan, options, routing.path)
    }
    catch (error) {
      errors.push(error)
    }
  }
}
