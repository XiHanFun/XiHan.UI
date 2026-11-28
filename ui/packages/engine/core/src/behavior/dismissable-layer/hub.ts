/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供每个 Document 一个的派发枢纽：持有 lane、原生监听与租约，把 Escape、层外交互与触摸提交各段拼装起来。

import type { Cleanup, Disposable, Layer, LayerRegistry } from '../../kernel'
import type { EscapeFallbackToken, EscapeLanePlan, HubContext, Lane, OutsideEventOptions, Participant, TouchPending } from './hub-context'
import type { DismissLayerOptions, EscapeFallbackOptions } from './types'
import { isHTMLElement } from '../../kernel'
import { createPageSharedSlot } from '../../kernel/structure/page-shared-registry'
import { assertFrozenSnapshot, drainCleanups, throwCollectedErrors, throwWithCleanup } from './hub-context'
import { routeEscapeBubble, routeEscapeCapture } from './hub-escape'
import { clearJustDismissed, executeOutsidePlans, planOutsideEvent } from './hub-outside'
import { armTouchPending, cancelTouchPending, collectCurrentTouchPlans, routeTouchInterruption } from './hub-touch'

/** 每个 Document 一个派发枢纽，存在 Document 上：页面上装了几份 core 也共用这一个。 */
const hubs = createPageSharedSlot<DismissHub>('dismiss-hub@1')

function sameParticipant(lane: Lane, participant: Participant): boolean {
  return participant.active && lane.participants.get(participant.layer) === participant
}

class DismissHub implements HubContext {
  readonly lanes = new Map<LayerRegistry, Lane>()
  readonly listenerCleanups: Cleanup[] = []
  readonly escapePlans = new WeakMap<KeyboardEvent, readonly EscapeLanePlan[]>()
  touchPending: TouchPending | null = null
  leaseCount = 0
  dispatching = false
  teardownPending = false
  installed = false

  readonly onKeydownCapture = (event: KeyboardEvent): void => {
    if (event.key === 'Escape')
      routeEscapeCapture(this, event)
    else if (this.touchPending)
      routeTouchInterruption(this, this.touchPending)
  }

  readonly onPointerDown = (event: PointerEvent): void => this.routePointerDown(event)
  readonly onFocusIn = (event: FocusEvent): void => this.routeFocusIn(event)
  readonly onKeydownBubble = (event: KeyboardEvent): void => {
    if (event.key === 'Escape')
      routeEscapeBubble(this, event)
  }

  constructor(
    readonly doc: Document,
    readonly win: Window & typeof globalThis,
  ) {
    this.installListeners()
  }

  private installListeners(): void {
    try {
      this.listenerCleanups.push(() => this.doc.removeEventListener('keydown', this.onKeydownCapture, true))
      this.doc.addEventListener('keydown', this.onKeydownCapture, true)
      this.listenerCleanups.push(() => this.doc.removeEventListener('pointerdown', this.onPointerDown, true))
      this.doc.addEventListener('pointerdown', this.onPointerDown, true)
      this.listenerCleanups.push(() => this.doc.removeEventListener('focusin', this.onFocusIn, true))
      this.doc.addEventListener('focusin', this.onFocusIn, true)
      this.listenerCleanups.push(() => this.doc.removeEventListener('keydown', this.onKeydownBubble))
      this.doc.addEventListener('keydown', this.onKeydownBubble)
      this.installed = true
    }
    catch (setupError) {
      throwWithCleanup(
        setupError,
        drainCleanups(this.listenerCleanups),
        '[xh] DismissableLayer Hub 初始化与回滚同时失败',
      )
    }
  }

  hasParticipant(registry: LayerRegistry, layer: Layer): boolean {
    return this.lanes.get(registry)?.participants.has(layer) ?? false
  }

  private getOrCreateLane(registry: LayerRegistry): Lane {
    let lane = this.lanes.get(registry)
    if (!lane) {
      lane = {
        registry,
        participants: new Map(),
        fallbacks: Object.freeze([]),
      }
      this.lanes.set(registry, lane)
    }
    return lane
  }

  addParticipant(options: DismissLayerOptions, resolveNode: () => HTMLElement | null): Disposable {
    const registry = options.config.layerRegistry
    if (this.lanes.get(registry)?.participants.has(options.layer))
      throw new Error('[xh] 同一 LayerRegistry 的同一 Layer 只能创建一个 DismissableLayer')
    throwCollectedErrors(
      cancelTouchPending(this),
      '[xh] DismissableLayer 新参与者登记前取消触摸计划失败',
    )
    const lane = this.getOrCreateLane(registry)

    const participant: Participant = {
      hub: this,
      lane,
      layer: options.layer,
      options,
      resolveNode,
      active: true,
      armed: false,
      justDismissed: false,
      justDismissedFrame: null,
    }
    lane.participants.set(participant.layer, participant)
    this.leaseCount += 1
    this.teardownPending = false

    try {
      this.win.queueMicrotask(() => {
        if (sameParticipant(lane, participant) && lane.registry.list().includes(participant.layer))
          participant.armed = true
      })
    }
    catch (setupError) {
      participant.active = false
      participant.armed = false
      throwWithCleanup(
        setupError,
        this.removeParticipant(participant),
        '[xh] DismissableLayer 参与者初始化与回滚同时失败',
      )
    }

    return {
      dispose: () => this.disposeParticipant(participant),
    }
  }

  addFallback(
    registry: LayerRegistry,
    isEnabled: () => boolean,
    onEscape: (event: KeyboardEvent) => void,
  ): Disposable {
    const lane = this.getOrCreateLane(registry)
    const fallback: EscapeFallbackToken = {
      hub: this,
      lane,
      isEnabled,
      onEscape,
      active: true,
    }
    lane.fallbacks = Object.freeze([...lane.fallbacks, fallback])
    this.leaseCount += 1
    this.teardownPending = false
    return {
      dispose: () => this.disposeFallback(fallback),
    }
  }

  private disposeParticipant(participant: Participant): void {
    if (!participant.active)
      return
    participant.active = false
    participant.armed = false
    const errors: unknown[] = []
    try {
      clearJustDismissed(participant)
    }
    catch (error) {
      errors.push(error)
    }
    errors.push(...this.removeParticipant(participant))
    throwCollectedErrors(errors, '[xh] DismissableLayer 参与者清理出现多个异常')
  }

  private removeParticipant(participant: Participant): unknown[] {
    const { lane } = participant
    if (lane.participants.get(participant.layer) !== participant)
      return []
    lane.participants.delete(participant.layer)
    return [...cancelTouchPending(this), ...this.releaseLease(lane)]
  }

  private disposeFallback(fallback: EscapeFallbackToken): void {
    if (!fallback.active)
      return
    fallback.active = false
    const { lane } = fallback
    const index = lane.fallbacks.indexOf(fallback)
    if (index < 0)
      return
    lane.fallbacks = Object.freeze([
      ...lane.fallbacks.slice(0, index),
      ...lane.fallbacks.slice(index + 1),
    ])
    throwCollectedErrors(
      this.releaseLease(lane),
      '[xh] EscapeFallback 清理出现多个异常',
    )
  }

  private releaseLease(lane: Lane): unknown[] {
    this.leaseCount -= 1
    if (lane.participants.size === 0 && lane.fallbacks.length === 0 && this.lanes.get(lane.registry) === lane)
      this.lanes.delete(lane.registry)
    if (this.leaseCount !== 0)
      return []
    if (this.dispatching) {
      this.teardownPending = true
      return []
    }
    return this.teardown()
  }

  private teardown(): unknown[] {
    this.teardownPending = false
    if (hubs.peek(this.doc) === this)
      hubs.delete(this.doc)
    const errors = cancelTouchPending(this)
    if (!this.installed)
      return errors
    this.installed = false
    errors.push(...drainCleanups(this.listenerCleanups))
    return errors
  }

  finishDispatch(errors: unknown[]): void {
    if (this.leaseCount === 0 && this.teardownPending)
      errors.push(...this.teardown())
    this.dispatching = false
  }

  private routePointerDown(event: PointerEvent): void {
    if (this.dispatching)
      return
    this.dispatching = true
    const errors: unknown[] = []
    try {
      errors.push(...cancelTouchPending(this))
      const options: OutsideEventOptions = { kind: 'pointer', event }
      const routing = planOutsideEvent(this, options, errors)
      if (routing && event.pointerType === 'touch') {
        if (event.isPrimary && routing.plans.some(plan => plan.candidates.length > 0)) {
          try {
            armTouchPending(this, event, routing.path, routing.plans)
          }
          catch (error) {
            errors.push(error)
          }
        }
      }
      else if (routing) {
        executeOutsidePlans(this, routing, options, errors)
      }
    }
    finally {
      this.finishDispatch(errors)
    }
    throwCollectedErrors(errors, '[xh] DismissableLayer Hub 多条 lane 处理失败')
  }

  private routeFocusIn(event: FocusEvent): void {
    if (this.dispatching)
      return
    this.dispatching = true
    const errors: unknown[] = []
    try {
      let suppress = false
      const pending = this.touchPending
      if (pending) {
        try {
          suppress = collectCurrentTouchPlans(this, pending, errors).length > 0
            && pending.active
            && this.touchPending === pending
        }
        catch (error) {
          errors.push(error)
        }
        if (!suppress)
          errors.push(...cancelTouchPending(this, pending))
      }
      if (!suppress) {
        const options: OutsideEventOptions = { kind: 'focus', event }
        const routing = planOutsideEvent(this, options, errors)
        if (routing)
          executeOutsidePlans(this, routing, options, errors)
      }
    }
    finally {
      this.finishDispatch(errors)
    }
    throwCollectedErrors(errors, '[xh] DismissableLayer Hub 多条 lane 处理失败')
  }
}

function getOrCreateHub(doc: Document, win: Window & typeof globalThis): DismissHub {
  const current = hubs.peek(doc)
  if (current) {
    if (current.win !== win)
      throw new Error('[xh] DismissableLayer 的同一 Document 不能绑定不同 Window')
    return current
  }
  const hub = new DismissHub(doc, win)
  hubs.set(doc, hub)
  return hub
}

export function registerDismissLayer(options: DismissLayerOptions): Disposable {
  const { config, layer } = options
  const registry = config.layerRegistry
  const doc = config.scope.getDoc()
  const win = config.scope.getWin()
  if (registry.ownerDocument !== doc)
    throw new Error('[xh] DismissableLayer 的 LayerRegistry 与 Scope 必须属于同一 Document')
  if (doc.defaultView !== win || win.document !== doc)
    throw new Error('[xh] DismissableLayer 的 Scope Document 与 Window 不一致')
  if (typeof win.CustomEvent !== 'function')
    throw new Error('[xh] DismissableLayer 所属 Window 不支持 CustomEvent')
  if (typeof win.queueMicrotask !== 'function')
    throw new Error('[xh] DismissableLayer 所属 Window 不支持 queueMicrotask')
  if (typeof win.requestAnimationFrame !== 'function' || typeof win.cancelAnimationFrame !== 'function')
    throw new Error('[xh] DismissableLayer 所属 Window 不支持动画帧调度')

  const existingHub = hubs.peek(doc)
  if (existingHub?.hasParticipant(registry, layer))
    throw new Error('[xh] 同一 LayerRegistry 的同一 Layer 只能创建一个 DismissableLayer')

  const initialSnapshot = registry.list()
  assertFrozenSnapshot(initialSnapshot)
  if (!initialSnapshot.includes(layer))
    throw new Error('[xh] DismissableLayer 的 layer 必须已注册到 config.layerRegistry')

  const resolveNode = (): HTMLElement | null => {
    const current = layer.node()
    if (current === null)
      return null
    if (!isHTMLElement(current))
      throw new Error('[xh] DismissableLayer 的 layer.node() 必须是原生 HTMLElement')
    if (current.ownerDocument !== doc)
      throw new Error('[xh] DismissableLayer 的 layer.node() 必须属于 config.scope 的 Document')
    return current
  }

  resolveNode()
  const afterInitialNode = registry.list()
  if (afterInitialNode !== initialSnapshot || !afterInitialNode.includes(layer))
    throw new Error('[xh] DismissableLayer 的 layer.node() 在初始化期间改变了 LayerRegistry 快照')

  const hub = getOrCreateHub(doc, win)
  return hub.addParticipant(options, resolveNode)
}

export function registerEscapeFallback(options: EscapeFallbackOptions): Disposable {
  const { config } = options
  const isEnabled = options.isEnabled
  const onEscape = options.onEscape
  if (typeof isEnabled !== 'function' || typeof onEscape !== 'function')
    throw new TypeError('[xh] EscapeFallback 的 isEnabled 与 onEscape 必须是函数')
  const registry = config.layerRegistry
  const doc = config.scope.getDoc()
  const win = config.scope.getWin()
  if (registry.ownerDocument !== doc)
    throw new Error('[xh] EscapeFallback 的 LayerRegistry 与 Scope 必须属于同一 Document')
  if (doc.defaultView !== win || win.document !== doc)
    throw new Error('[xh] EscapeFallback 的 Scope Document 与 Window 不一致')
  assertFrozenSnapshot(registry.list())

  const hub = getOrCreateHub(doc, win)
  return hub.addFallback(registry, isEnabled, onEscape)
}
