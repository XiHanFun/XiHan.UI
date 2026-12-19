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

/** 事件路径上有没有带 inert 豁免标记的节点；有则这次交互不算层外交互。 */
function pathIsInertExempt(path: readonly EventTarget[]): boolean {
  return path.some((target) => {
    const candidate = target as { hasAttribute?: (name: string) => boolean }
    return typeof candidate.hasAttribute === 'function' && candidate.hasAttribute(DATA_INERT_EXEMPT)
  })
}

/** 参与者此刻能不能参加消解：登记失效、还没武装，或焦点类事件落在刚消解后的抑制期内，都是 unarmed，否则 ready。 */
function participantReadiness(
  participant: Participant,
  kind: OutsideKind,
): Extract<DismissRouteReadiness, 'ready' | 'unarmed'> {
  // 不能参加：登记已失效、刚打开还没武装，或刚被指针消解后紧跟着的焦点事件
  if (!participant.active || !participant.armed || (kind === 'focus' && participant.justDismissed))
    return 'unarmed'
  return 'ready'
}

/** 清掉「刚消解」标记，并取消还没触发的复位帧。 */
export function clearJustDismissed(participant: Participant): void {
  const frame = participant.justDismissedFrame
  participant.justDismissedFrame = null
  participant.justDismissed = false
  // 有还没触发的复位帧：取消
  if (frame !== null)
    participant.hub.win.cancelAnimationFrame(frame)
}

/** 标记「刚被指针消解」：到下一动画帧之前，该参与者不响应焦点类层外事件，避免紧接着的焦点变化再触发一次。 */
function markJustDismissed(participant: Participant): void {
  clearJustDismissed(participant)
  participant.justDismissed = true
  // 请求动画帧失败：先复位标记再抛出，不留下永久抑制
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

/**
 * 为一条 lane 计划层外交互：从栈顶向下逐层判断这次交互落在层内、层的表面还是层外，登记成路由条目。
 * 条目交给 planOutsideDismissRoute 算出候选；期间层栈或登记任何变化就整体放弃（候选为空）。
 */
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
  // 层栈在拍快照之后已变：放弃
  if (moved())
    return abandoned()
  // 事件落在 inert 豁免的子树里：不逐层判断，交给路由直接得出空候选
  if (!inertExempt) {
    // 从栈顶向下逐层判断，最多走到一个终止项
    for (let index = capture.snapshot.length - 1; index >= 0; index--) {
      // 逐层之间层栈变了：放弃
      if (moved())
        return abandoned()
      const layer = capture.snapshot[index]!
      const parentsOnly = shieldsParentsOnly(layer)
      const participant = capture.lane.participants.get(layer)
      // undefined 即这一层的 getter 还没读过
      let node: HTMLElement | null | undefined
      let branches: Element[] | undefined
      let entry: DismissRouteEntry<PlannedCandidate>
      // 这一层没有登记参与者：记为阻挡项
      if (!participant) {
        entry = { readiness: 'missing-participant', parentsOnly }
      }
      else {
        const readiness = participantReadiness(participant, kind)
        // 参与者还不能参加（未武装等）：同样记为阻挡项
        if (readiness !== 'ready') {
          entry = { readiness, parentsOnly }
        }
        else {
          node = participant.resolveNode()
          // 取节点期间层栈或登记变了：放弃
          if (moved() || !participantTokenIsCurrent(participant, kind))
            return abandoned()
          const content = node
          // 这一层没有节点：记为阻挡项
          if (content === null) {
            entry = { readiness: 'missing-node', parentsOnly }
          }
          else if (guarded.some(origin => origin !== content && contains(content, origin))) {
            // 上面有悬停就出现的层开在本层的内容里，并挡下了这次交互：本层被护住，记为 shielded
            entry = { readiness: 'shielded', parentsOnly }
          }
          else {
            let hit: DismissPathHit = 'outside'
            // 事件路径包含这一层的节点：落在层内
            if (path.includes(content)) {
              hit = 'inside'
            }
            else {
              branches = layer.branches()
              // 每次读取层的回调（分支、表面）之后都复核层栈与登记，变了就放弃
              if (moved() || !participantTokenIsCurrent(participant, kind))
                return abandoned()
              const insideBranch = dismissPathIncludes(path, branches)
              if (moved() || !participantTokenIsCurrent(participant, kind))
                return abandoned()
              // 落在分支上也算层内
              if (insideBranch) {
                hit = 'inside'
              }
              else {
                const surfaces = layer.surfaces()
                // 没落在层内：再看层的表面，落上去记 surface，否则是层外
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
      // 终止项：更低的层不用再看
      if (isDismissRouteTerminal(entry))
        break
      if (isDismissRouteBlocked(entry)) {
        // 走到这里的只有悬停就出现的层：它挡下了这次交互，自己不成为屏障，只把留在原处的节点记下来
        if (node === undefined) {
          node = participant ? participant.resolveNode() : layer.node()
          // 取节点期间层栈变了：放弃
          if (moved())
            return abandoned()
        }
        branches ??= layer.branches()
        // 读完分支后复核层栈与（就绪时）候选登记：变了放弃
        if (moved() || (entry.readiness === 'ready' && !participantTokenIsCurrent(entry.candidate.participant, kind)))
          return abandoned()
        // 记下这层留在原处的节点，更低的层若开在其中就由它护着
        if (node)
          guarded.push(node)
        guarded.push(...branches)
      }
    }
  }
  const plan = planOutsideDismissRoute(entries, inertExempt)
  return Object.freeze({ ...capture, candidates: plan.candidates })
}

/**
 * 对层外交互发起投票：依次分发特定类型事件（pointer / focus）与通用的 interact-outside 事件，并调用对应回调。
 * 返回命中类型，被否决返回 'vetoed'，期间状态变了返回 null。
 */
function voteOutside(
  hub: HubContext,
  stage: CandidateStage,
  options: OutsideEventOptions,
  path: readonly EventTarget[],
): OutsideVote {
  const { participant } = stage.candidate
  let specific: CustomEvent<{ originalEvent: PointerEvent | FocusEvent }>
  // 指针类先发 pointer-down-outside，焦点类（else）发 focus-outside；任一环节发现状态已变就放弃
  if (options.kind === 'pointer') {
    const pointerVote = new hub.win.CustomEvent(EV_POINTER_DOWN_OUTSIDE, {
      bubbles: false,
      cancelable: true,
      detail: { originalEvent: options.event },
    })
    // 分发与回调之后状态变了：放弃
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
    // 焦点类同样先发特定事件，状态变了放弃
    if (!dispatchVote(stage, options.kind, focusVote, participant.options.onFocusOutside))
      return null
    specific = focusVote
  }
  const interact = new hub.win.CustomEvent(EV_INTERACT_OUTSIDE, {
    bubbles: false,
    cancelable: true,
    detail: { originalEvent: options.event },
  })
  // 再发通用的 interact-outside，同样先复核
  if (!dispatchVote(stage, options.kind, interact, participant.options.onInteractOutside))
    return null
  // 任一事件被 preventDefault：否决，这一层不关闭
  if (specific.defaultPrevented || interact.defaultPrevented)
    return 'vetoed'
  // 回调执行完状态已变：放弃
  if (!stageIsCurrent(stage, options.kind))
    return null
  const hit = readStageHit(stage, options.kind, path)
  return hit !== null && hit !== 'inside' ? hit : null
}

/** 重新判定交互落在这一候选层的哪里：层内（节点或分支）、表面或层外；每读一次回调都复核，状态变了返回 null。 */
function readStageHit(
  stage: CandidateStage,
  kind: OutsideKind,
  path: readonly EventTarget[],
): DismissPathHit | null {
  // 阶段已失效：null
  if (!stageIsCurrent(stage, kind))
    return null
  const { layer } = stage.candidate
  // 事件路径含这一层的节点：落在层内
  if (stage.node !== null && path.includes(stage.node))
    return 'inside'
  const branches = layer.branches()
  // 读分支之后复核
  if (!stageIsCurrent(stage, kind))
    return null
  const insideBranch = dismissPathIncludes(path, branches)
  // 复核
  if (!stageIsCurrent(stage, kind))
    return null
  // 落在分支上：层内
  if (insideBranch)
    return 'inside'
  const surfaces = layer.surfaces()
  // 读表面之后复核
  if (!stageIsCurrent(stage, kind))
    return null
  const onSurface = dismissPathIncludes(path, surfaces)
  return stageIsCurrent(stage, kind) ? (onSurface ? 'surface' : 'outside') : null
}

/** 候选层的层外命中结果：落在层内或状态变了返回 null，否则是 surface 或 outside。 */
function stageOutsideHit(
  stage: CandidateStage,
  kind: OutsideKind,
  path: readonly EventTarget[],
): DismissPathHit | null {
  const hit = readStageHit(stage, kind, path)
  return hit !== 'inside' ? hit : null
}

/** 调用候选的 onDismiss 并观察层栈随之发生的变化：返回新快照与「候选有没有退栈」；变化不符合预期（退掉了别的层等）返回 null。回调与清理的错误合并抛出。 */
function observeDismissTransition(
  plan: LanePlan,
  stage: CandidateStage,
  popped: ReadonlySet<Layer>,
  reason: DismissReason,
): DismissTransition | null {
  const snapshots: Array<readonly Layer[]> = []
  let observing = false
  const unsubscribe = plan.lane.registry.subscribe((snapshot) => {
    // 只在执行 onDismiss 期间记录层栈变化
    if (observing) {
      assertFrozenSnapshot(snapshot)
      snapshots.push(snapshot)
    }
  })
  let primaryFound = false
  let primaryError: unknown
  // 执行 onDismiss；出错先记下，等取消订阅之后再一起抛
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
  // 取消订阅；失败也先记下
  try {
    unsubscribe()
  }
  catch (error) {
    cleanupErrors.push(error)
  }
  // 主错误与清理错误一起抛
  if (primaryFound)
    throwWithCleanup(primaryError, cleanupErrors, '[xh] DismissableLayer onDismiss 与层栈观察清理同时失败')
  throwCollectedErrors(cleanupErrors, '[xh] DismissableLayer 层栈观察清理失败')

  const committed = snapshots[0]
  const current = plan.lane.registry.list()
  assertFrozenSnapshot(current)
  // 层栈原样：候选只收到了关闭意图，没有退栈
  if (current === stage.snapshot)
    return Object.freeze({ snapshot: current, popped: false })
  // 层栈变了：必须正好是候选这一层退栈、其余与计划一致，否则当作异常变化，放弃
  if (!committed
    || current !== committed
    || !matchesDismissRemainder(committed, plan.snapshot, new Set(popped).add(stage.candidate.layer))) {
    return null
  }
  return Object.freeze({ snapshot: current, popped: true })
}

/**
 * 执行一次层外消解：按类型给 onDismiss 传 'focus-outside' 或 'pointer-down-outside'。
 * 指针类先标记「刚消解」以抑制紧随其后的焦点事件，出错或放弃时清掉标记；返回层栈变化，null 表示放弃。
 */
function dismissOutside(
  plan: LanePlan,
  stage: CandidateStage,
  popped: ReadonlySet<Layer>,
  kind: OutsideKind,
): DismissTransition | null {
  const participant = stage.candidate.participant
  // 焦点类：直接通知，不需要抑制标记
  if (kind === 'focus')
    return observeDismissTransition(plan, stage, popped, 'focus-outside')

  markJustDismissed(participant)
  // 指针类：先标记刚消解，再通知
  try {
    // 通知前状态已变：撤销标记，放弃
    if (!stageIsCurrent(stage, kind)) {
      clearJustDismissed(participant)
      return null
    }
    return observeDismissTransition(plan, stage, popped, 'pointer-down-outside')
  }
  catch (primaryError) {
    const cleanupErrors: unknown[] = []
    // 出错：清掉标记；清理也出错就一并抛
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

/** 执行一条 lane 的层外消解：从栈顶候选开始逐个复核、投票、关闭；关闭后层退栈就继续看下一个候选，否则停下。 */
export function executeOutside(
  hub: HubContext,
  plan: LanePlan,
  options: OutsideEventOptions,
  path: readonly EventTarget[],
): void {
  const { kind } = options
  let expectedSnapshot = plan.snapshot
  const popped = new Set<Layer>()
  // 候选从栈顶向下依次处理，每关一层，下一层预期的层栈相应更新
  for (const candidate of plan.candidates) {
    const stage = beginStage(plan, candidate, expectedSnapshot, popped, kind)
    // 复核没过（层栈或登记变了）：停止
    if (!stage)
      return
    const stageHit = stageOutsideHit(stage, kind, path)
    // 落点已不在层外：停止
    if (stageHit === null)
      return
    const finalHit = voteOutside(hub, stage, options, path)
    // 投票时状态变了：停止
    if (finalHit === null)
      return
    // 没被否决：关闭这一层
    if (finalHit !== 'vetoed') {
      const transition = dismissOutside(plan, stage, popped, kind)
      // 放弃（状态变了）：停止
      if (!transition)
        return
      // 落在层的表面上：关了这一层就到此为止，不再往下
      if (stageHit === 'surface' || finalHit === 'surface')
        return
      // 这一层真的退栈了：记下并继续处理下面的候选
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

/** 为一次层外事件做计划：冻结事件路径，给每条 lane 拍快照并算出各自的候选；路径取不到或 inert 判定出错时返回 null。错误收集到 errors。 */
export function planOutsideEvent(
  hub: HubContext,
  options: OutsideEventOptions,
  errors: unknown[],
): OutsidePlanSet | null {
  const { kind, event } = options
  let path: readonly EventTarget[] | null = null
  // 取事件的完整路径并冻结，后面各步用同一份
  try {
    path = Object.freeze([...event.composedPath()])
  }
  catch (error) {
    errors.push(error)
  }

  const captures: LaneCapture[] = []
  // 逐条 lane 拍快照，某条失败不影响其他
  for (const lane of Array.from(hub.lanes.values())) {
    try {
      captures.push(captureLane(hub, lane))
    }
    catch (error) {
      errors.push(error)
    }
  }

  // 没取到路径：无法计划
  if (!path)
    return null
  let inertExempt = false
  // 判断路径上有没有 inert 豁免标记
  try {
    inertExempt = pathIsInertExempt(path)
  }
  catch (error) {
    errors.push(error)
    return null
  }
  const plans: LanePlan[] = []
  // 逐条 lane 计划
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

/** 逐条 lane 执行层外消解计划，某条出错不影响其他，错误收集到 errors。 */
export function executeOutsidePlans(
  hub: HubContext,
  routing: OutsidePlanSet,
  options: OutsideEventOptions,
  errors: unknown[],
): void {
  // 逐条执行
  for (const plan of routing.plans) {
    try {
      executeOutside(hub, plan, options, routing.path)
    }
    catch (error) {
      errors.push(error)
    }
  }
}
