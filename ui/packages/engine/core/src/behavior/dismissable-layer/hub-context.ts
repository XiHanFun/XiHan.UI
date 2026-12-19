/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义派发枢纽各段共用的状态契约、计划形状与异常收集工具。

import type { Cleanup, Layer, LayerRegistry } from '../../kernel'
import type { DismissLayerOptions } from './types'

export type OutsideKind = 'pointer' | 'focus'

export type OutsideEventOptions
  = | { readonly kind: 'pointer', readonly event: PointerEvent }
    | { readonly kind: 'focus', readonly event: FocusEvent }

/**
 * 派发枢纽持有的共享状态：每个 Document 只有一份，就是枢纽实例本身。
 * Escape、层外交互与触摸提交各段都显式接收它来读写，不在模块里另存一份。
 */
export interface HubContext {
  readonly doc: Document
  readonly win: Window & typeof globalThis
  readonly lanes: Map<LayerRegistry, Lane>
  readonly escapePlans: WeakMap<KeyboardEvent, readonly EscapeLanePlan[]>
  touchPending: TouchPending | null
  dispatching: boolean
  /** 一次派发收尾：租约已清零又挂着拆除时就地拆除，再放开派发锁。 */
  finishDispatch: (errors: unknown[]) => void
}

export interface Lane {
  readonly registry: LayerRegistry
  readonly participants: Map<Layer, Participant>
  fallbacks: readonly EscapeFallbackToken[]
}

export interface Participant {
  readonly hub: HubContext
  readonly lane: Lane
  readonly layer: Layer
  readonly options: DismissLayerOptions
  readonly resolveNode: () => HTMLElement | null
  active: boolean
  armed: boolean
  justDismissed: boolean
  justDismissedFrame: number | null
}

export interface LaneCapture {
  readonly lane: Lane
  readonly snapshot: readonly Layer[]
}

export interface EscapeFallbackToken {
  readonly hub: HubContext
  readonly lane: Lane
  readonly isEnabled: () => boolean
  readonly onEscape: (event: KeyboardEvent) => void
  active: boolean
}

export interface EscapeLaneCapture extends LaneCapture {
  readonly fallbackSnapshot: readonly EscapeFallbackToken[]
}

export interface EscapeFallbackState {
  readonly token: EscapeFallbackToken
  readonly enabled: boolean
}

export interface EscapeLanePlan extends EscapeLaneCapture {
  /** capture 时存在任意 Layer；该 lane 的本次 Escape 已被上层消费。 */
  readonly consumed: boolean
  readonly fallbackStates: readonly EscapeFallbackState[]
  readonly fallback: EscapeFallbackToken | null
}

export interface PlannedCandidate {
  readonly participant: Participant
  readonly layer: Layer
  readonly index: number
  readonly node: HTMLElement | null
}

export interface LanePlan extends LaneCapture {
  readonly candidates: readonly PlannedCandidate[]
}

export interface TouchPending {
  readonly pointer: PointerEvent
  readonly pointerId: number
  readonly isPrimary: boolean
  readonly path: readonly EventTarget[]
  plans: readonly LanePlan[]
  readonly listenerCleanups: Cleanup[]
  active: boolean
  completed: boolean
}

/** 从后往前依次执行清理函数并清空数组，某个抛错不影响其余，错误统一收集后返回。 */
export function drainCleanups(cleanups: Cleanup[]): unknown[] {
  const errors: unknown[] = []
  // 后进先出，逐个执行
  while (cleanups.length) {
    // 单个清理抛错：记下来，继续执行剩下的
    try {
      cleanups.pop()!()
    }
    catch (error) {
      errors.push(error)
    }
  }
  return errors
}

/** 把收集到的错误抛出：只有一个就原样抛，多个合并成 AggregateError，没有错误则什么也不做。 */
export function throwCollectedErrors(errors: unknown[], message: string): void {
  // 只有一个错误：原样抛出，保留原始堆栈
  if (errors.length === 1)
    throw errors[0]
  // 多个错误：合并成 AggregateError，第一个当作 cause
  if (errors.length > 1)
    throw new AggregateError(errors, message, { cause: errors[0] })
}

/** 主错误连同清理错误一起抛：没有清理错误就抛主错误，否则合并成 AggregateError，主错误为 cause。永不返回。 */
export function throwWithCleanup(primary: unknown, cleanupErrors: unknown[], message: string): never {
  // 清理顺利：只抛主错误
  if (!cleanupErrors.length)
    throw primary
  throw new AggregateError([primary, ...cleanupErrors], message, { cause: primary })
}

/** 校验层栈快照是冻结的：后面靠引用是否相同判断层栈有没有变，快照不冻结就保证不了这一点，所以直接报错。 */
export function assertFrozenSnapshot(snapshot: readonly Layer[]): void {
  // 没冻结：报错
  if (!Object.isFrozen(snapshot))
    throw new Error('[xh] DismissableLayer 的 LayerRegistry.list() 必须返回冻结快照')
}

/** 参与者的登记此刻是否仍有效：仍在使用、已武装、焦点类事件不在刚消解后的抑制期内，且仍是所属 lane 里登记的那一个。 */
export function participantTokenIsCurrent(
  participant: Participant,
  kind: 'escape' | OutsideKind,
): boolean {
  return participant.active
    && participant.armed
    && (kind !== 'focus' || !participant.justDismissed)
    && participant.lane.participants.get(participant.layer) === participant
}
