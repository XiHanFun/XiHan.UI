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

/** 登记里这个 lane 当前登记的仍是该参与者，且它仍有效。 */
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

  /** 捕获阶段的 keydown：Escape 走 Escape 路由，其它按键打断待决的触摸计划。 */
  readonly onKeydownCapture = (event: KeyboardEvent): void => {
    // Escape 在捕获阶段先做计划；其它键（else if）只打断待决的触摸
    if (event.key === 'Escape')
      routeEscapeCapture(this, event)
    else if (this.touchPending)
      routeTouchInterruption(this, this.touchPending)
  }

  readonly onPointerDown = (event: PointerEvent): void => this.routePointerDown(event)
  readonly onFocusIn = (event: FocusEvent): void => this.routeFocusIn(event)
  /** 冒泡阶段的 keydown：Escape 再执行捕获阶段存下的备援。 */
  readonly onKeydownBubble = (event: KeyboardEvent): void => {
    // 只处理 Escape
    if (event.key === 'Escape')
      routeEscapeBubble(this, event)
  }

  constructor(
    readonly doc: Document,
    readonly win: Window & typeof globalThis,
  ) {
    this.installListeners()
  }

  /** 在文档上挂全局监听（keydown 捕获与冒泡、pointerdown、focusin），构造时调用一次；失败就回滚已挂的。 */
  private installListeners(): void {
    // 逐个挂监听并登记清理，失败则回滚后抛出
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

  /** 某个注册表里是否已登记这个层的参与者。 */
  hasParticipant(registry: LayerRegistry, layer: Layer): boolean {
    return this.lanes.get(registry)?.participants.has(layer) ?? false
  }

  /** 取注册表对应的 lane，没有就新建。 */
  private getOrCreateLane(registry: LayerRegistry): Lane {
    let lane = this.lanes.get(registry)
    // 第一次见这个注册表：建一条空 lane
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

  /** 登记一个层参与者：校验没有重复、取消触摸计划、占一份租约；下一个微任务才「武装」（刚打开那一拍的交互不算层外），返回释放函数。 */
  addParticipant(options: DismissLayerOptions, resolveNode: () => HTMLElement | null): Disposable {
    const registry = options.config.layerRegistry
    // 同一个层重复登记：报错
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

    // 排微任务失败：回滚登记再抛出
    try {
      this.win.queueMicrotask(() => {
        // 微任务里参与者仍有效且层仍在栈里才武装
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

  /** 登记 Escape 备援：层栈里没有层处理 Escape 时，由它在 isEnabled 为真时接手。备援列表整体换成新的冻结数组，方便靠引用判断有无变化；返回释放函数。 */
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

  /** 释放参与者：置为失效、清「刚消解」标记、移出 lane 并释放租约；多处出错合并抛出。 */
  private disposeParticipant(participant: Participant): void {
    // 已释放：不重复处理
    if (!participant.active)
      return
    participant.active = false
    participant.armed = false
    const errors: unknown[] = []
    // 清标记出错也要继续往下清理
    try {
      clearJustDismissed(participant)
    }
    catch (error) {
      errors.push(error)
    }
    errors.push(...this.removeParticipant(participant))
    throwCollectedErrors(errors, '[xh] DismissableLayer 参与者清理出现多个异常')
  }

  /** 把参与者移出 lane、取消触摸计划并释放租约，返回过程中的错误。 */
  private removeParticipant(participant: Participant): unknown[] {
    const { lane } = participant
    // lane 里登记的不是它（已被移除）：什么也不做
    if (lane.participants.get(participant.layer) !== participant)
      return []
    lane.participants.delete(participant.layer)
    return [...cancelTouchPending(this), ...this.releaseLease(lane)]
  }

  /** 释放备援：置为失效、从 lane 的备援列表里移除并释放租约。 */
  private disposeFallback(fallback: EscapeFallbackToken): void {
    // 已释放：不重复处理
    if (!fallback.active)
      return
    fallback.active = false
    const { lane } = fallback
    const index = lane.fallbacks.indexOf(fallback)
    // 列表里找不到：不处理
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

  /** 释放一份租约：lane 空了就摘掉；所有租约都释放后拆除 hub，分发进行中则推迟到分发结束。返回拆除过程的错误。 */
  private releaseLease(lane: Lane): unknown[] {
    this.leaseCount -= 1
    // lane 里既没有参与者也没有备援：从 hub 摘掉
    if (lane.participants.size === 0 && lane.fallbacks.length === 0 && this.lanes.get(lane.registry) === lane)
      this.lanes.delete(lane.registry)
    // 还有别人在用：不拆
    if (this.leaseCount !== 0)
      return []
    // 正在分发：等分发结束再拆，免得在回调里把 hub 拆掉
    if (this.dispatching) {
      this.teardownPending = true
      return []
    }
    return this.teardown()
  }

  /** 拆除 hub：从页面共享槽里摘掉、取消触摸计划、摘掉文档上的监听，返回过程中的错误。 */
  private teardown(): unknown[] {
    this.teardownPending = false
    // 槽里放的仍是自己才摘
    if (hubs.peek(this.doc) === this)
      hubs.delete(this.doc)
    const errors = cancelTouchPending(this)
    // 监听从没挂上过：不用摘
    if (!this.installed)
      return errors
    this.installed = false
    errors.push(...drainCleanups(this.listenerCleanups))
    return errors
  }

  /** 一轮分发结束：期间若租约已清零，补做推迟的拆除；然后放开 dispatching 标记。 */
  finishDispatch(errors: unknown[]): void {
    // 分发期间最后一份租约被释放过：现在补拆
    if (this.leaseCount === 0 && this.teardownPending)
      errors.push(...this.teardown())
    this.dispatching = false
  }

  /** pointerdown 的入口：先取消上一次待决的触摸，再为各 lane 计划层外交互；触摸的主指针先挂起，等 pointerup 与 click 确认，鼠标与笔直接执行。 */
  private routePointerDown(event: PointerEvent): void {
    // 正在分发（重入）：忽略
    if (this.dispatching)
      return
    this.dispatching = true
    const errors: unknown[] = []
    // try/finally 保证无论成败都收尾
    try {
      errors.push(...cancelTouchPending(this))
      const options: OutsideEventOptions = { kind: 'pointer', event }
      const routing = planOutsideEvent(this, options, errors)
      // 触摸：只有主指针且确有候选才挂起待决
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
        // 鼠标与笔：立即执行层外消解
        executeOutsidePlans(this, routing, options, errors)
      }
    }
    finally {
      this.finishDispatch(errors)
    }
    throwCollectedErrors(errors, '[xh] DismissableLayer Hub 多条 lane 处理失败')
  }

  /** focusin 的入口：触摸待决且计划仍有效时，焦点变化是这次点按带来的，不当层外；其余情况计划并执行焦点类层外消解。 */
  private routeFocusIn(event: FocusEvent): void {
    // 正在分发（重入）：忽略
    if (this.dispatching)
      return
    this.dispatching = true
    const errors: unknown[] = []
    // try/finally 保证无论成败都收尾
    try {
      let suppress = false
      const pending = this.touchPending
      // 有触摸待决：计划还有效就抑制这次焦点事件
      if (pending) {
        try {
          suppress = collectCurrentTouchPlans(this, pending, errors).length > 0
            && pending.active
            && this.touchPending === pending
        }
        catch (error) {
          errors.push(error)
        }
        // 没被抑制：计划已失效，取消待决
        if (!suppress)
          errors.push(...cancelTouchPending(this, pending))
      }
      // 没被抑制：计划并执行焦点类层外消解
      if (!suppress) {
        const options: OutsideEventOptions = { kind: 'focus', event }
        const routing = planOutsideEvent(this, options, errors)
        // 取到计划才执行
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

/** 取文档对应的 hub（一个文档共用一个），没有就新建；同一个文档不能绑定不同的 Window。 */
function getOrCreateHub(doc: Document, win: Window & typeof globalThis): DismissHub {
  const current = hubs.peek(doc)
  if (current) {
    // 同一文档却对应另一个窗口：报错
    if (current.win !== win)
      throw new Error('[xh] DismissableLayer 的同一 Document 不能绑定不同 Window')
    return current
  }
  const hub = new DismissHub(doc, win)
  hubs.set(doc, hub)
  return hub
}

/** 注册一个消解层：校验文档、窗口与能力一致后，登记到该文档的 hub，返回释放函数。校验不过直接抛错，不做兜底。 */
export function registerDismissLayer(options: DismissLayerOptions): Disposable {
  const { config, layer } = options
  const registry = config.layerRegistry
  const doc = config.scope.getDoc()
  const win = config.scope.getWin()
  // 以下是登记前的环境校验：层栈注册表、Scope、Window 必须同属一个 Document，且 Window 具备所需的 API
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
  // 同一个层已登记：报错
  if (existingHub?.hasParticipant(registry, layer))
    throw new Error('[xh] 同一 LayerRegistry 的同一 Layer 只能创建一个 DismissableLayer')

  const initialSnapshot = registry.list()
  assertFrozenSnapshot(initialSnapshot)
  // 层必须已经在注册表里
  if (!initialSnapshot.includes(layer))
    throw new Error('[xh] DismissableLayer 的 layer 必须已注册到 config.layerRegistry')

  /** 取层的节点并校验：没有节点返回 null；必须是原生 HTMLElement 且属于同一个 Document，否则报错。 */
  const resolveNode = (): HTMLElement | null => {
    const current = layer.node()
    // 层暂时没有节点
    if (current === null)
      return null
    // 不是原生元素：报错
    if (!isHTMLElement(current))
      throw new Error('[xh] DismissableLayer 的 layer.node() 必须是原生 HTMLElement')
    // 属于另一个文档：报错
    if (current.ownerDocument !== doc)
      throw new Error('[xh] DismissableLayer 的 layer.node() 必须属于 config.scope 的 Document')
    return current
  }

  resolveNode()
  const afterInitialNode = registry.list()
  // 初始节点解析期间层栈不能被改动
  if (afterInitialNode !== initialSnapshot || !afterInitialNode.includes(layer))
    throw new Error('[xh] DismissableLayer 的 layer.node() 在初始化期间改变了 LayerRegistry 快照')

  const hub = getOrCreateHub(doc, win)
  return hub.addParticipant(options, resolveNode)
}

/** 注册 Escape 备援：校验回调与环境后挂到该文档的 hub，返回释放函数。 */
export function registerEscapeFallback(options: EscapeFallbackOptions): Disposable {
  const { config } = options
  const isEnabled = options.isEnabled
  const onEscape = options.onEscape
  // 回调必须是函数
  if (typeof isEnabled !== 'function' || typeof onEscape !== 'function')
    throw new TypeError('[xh] EscapeFallback 的 isEnabled 与 onEscape 必须是函数')
  const registry = config.layerRegistry
  const doc = config.scope.getDoc()
  const win = config.scope.getWin()
  // 注册表与 Scope 必须同属一个 Document，Window 要对得上
  if (registry.ownerDocument !== doc)
    throw new Error('[xh] EscapeFallback 的 LayerRegistry 与 Scope 必须属于同一 Document')
  if (doc.defaultView !== win || win.document !== doc)
    throw new Error('[xh] EscapeFallback 的 Scope Document 与 Window 不一致')
  assertFrozenSnapshot(registry.list())

  const hub = getOrCreateHub(doc, win)
  return hub.addFallback(registry, isEnabled, onEscape)
}
