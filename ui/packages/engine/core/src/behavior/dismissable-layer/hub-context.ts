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

export function drainCleanups(cleanups: Cleanup[]): unknown[] {
  const errors: unknown[] = []
  while (cleanups.length) {
    try {
      cleanups.pop()!()
    }
    catch (error) {
      errors.push(error)
    }
  }
  return errors
}

export function throwCollectedErrors(errors: unknown[], message: string): void {
  if (errors.length === 1)
    throw errors[0]
  if (errors.length > 1)
    throw new AggregateError(errors, message, { cause: errors[0] })
}

export function throwWithCleanup(primary: unknown, cleanupErrors: unknown[], message: string): never {
  if (!cleanupErrors.length)
    throw primary
  throw new AggregateError([primary, ...cleanupErrors], message, { cause: primary })
}

export function assertFrozenSnapshot(snapshot: readonly Layer[]): void {
  if (!Object.isFrozen(snapshot))
    throw new Error('[xh] DismissableLayer 的 LayerRegistry.list() 必须返回冻结快照')
}

export function participantTokenIsCurrent(
  participant: Participant,
  kind: 'escape' | OutsideKind,
): boolean {
  return participant.active
    && participant.armed
    && (kind !== 'focus' || !participant.justDismissed)
    && participant.lane.participants.get(participant.layer) === participant
}
