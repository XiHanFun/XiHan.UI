/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Disposable, FocusableElement, Layer, RuntimeConfig } from '../../kernel'
import {
  contains,
  EV_MOUNT_AUTO_FOCUS,
  EV_UNMOUNT_AUTO_FOCUS,
  getActiveElementDeep,
  isElement,
  isShadowRoot,
} from '../../kernel'
import { createPageSharedRegistry } from '../../kernel/structure/page-shared-registry'
import { isRendered } from '../../kernel/utils/rendered'
import { acquireFocusGuards } from './focus-guards'
import { activeElementInRoot, focusFirst, focusSafely, getTabbables, removeLinks, tabbableEdges } from './tabbable'

export interface FocusScopeOptions {
  config: RuntimeConfig
  layer: Layer
  container: () => HTMLElement | null
  /** Tab 到边界回绕；与 trapped 正交，可在生命周期内变化。 */
  loop?: boolean | (() => boolean)
  /** 焦点不能通过键盘/指针/程序方式逃逸；可在生命周期内变化。 */
  trapped: () => boolean
  branches?: () => Element[]
  onMountAutoFocus?: (e: CustomEvent) => void
  onUnmountAutoFocus?: (e: CustomEvent) => void
  initialFocus?: () => FocusableElement | null
  /** 卸载时是否归还焦点；默认 true。 */
  restoreFocus?: () => boolean
  /**
   * 归还焦点的落点。返回 null（或那个元素已离场）才回落到创建前的焦点持有者。
   *
   * 指针入口下「创建前的持有者」取决于点按那一刻浏览器把焦点放在哪，各平台不一致
   * （Safari 点按不给按钮焦点），落到 body 上时 Escape 之后 Tab 得从头开始。
   * 契约里承诺焦点归还触发器的层，把触发器显式交到这里。
   */
  restoreTarget?: () => FocusableElement | null
  /**
   * 等宿主把容器提交到 DOM 的排期，取机器的 flush。
   *
   * 各家「渲染」与「机器效应」的先后不同：Vue / React 先渲染出带 tabindex 的部件再跑效应，
   * 建域那一刻同步聚焦即落定；行为宿主（Web Components）先把机器 mount 起来才有属性可写，
   * 建域时容器还没接线、initialFocus 也还是 null，同步那一次落不上。给了它就在宿主提交
   * 之后先补试一次，不等到下一帧——挂载帧里焦点落点因此与先渲染后跑效应的框架一致。
   * 逐帧 rAF 重试仍在，作为容器更晚就位时的兜底。
   */
  flush?: (fn: () => void) => void
}

interface FocusScopeDocumentState {
  sequence: number
  live: Set<number>
  ownershipListeners: Set<() => void>
}

// 焦点归还只和同一 Document 中更晚建立的域竞争；其他窗口有自己的焦点生命周期。
const focusScopesByDocument = createPageSharedRegistry<FocusScopeDocumentState>('focus-scopes@1', () => ({
  sequence: 0,
  live: new Set<number>(),
  ownershipListeners: new Set<() => void>(),
}))

/** 元素仍在文档里且处于渲染树里，浏览器才会让它接住 focus()。 */
function canReceiveFocus(el: FocusableElement): boolean {
  return el.isConnected && isRendered(el)
}

/** 有比 seq 更晚建立、且此刻仍在场的焦点域吗。 */
function hasNewerScope(state: FocusScopeDocumentState, seq: number): boolean {
  // 遍历此刻仍在场的焦点域序号
  for (const live of state.live) {
    // 有比自己序号大的：存在更新的焦点域
    if (live > seq)
      return true
  }
  return false
}

/** 分发一个可取消的自动聚焦事件（挂载或卸载时），再调选项里的回调；返回 true 表示没人 preventDefault，可以继续按默认方式聚焦。 */
function dispatchAutoFocus(
  win: Window & typeof globalThis,
  target: EventTarget,
  type: string,
  callback: ((event: CustomEvent) => void) | undefined,
): boolean {
  const event = new win.CustomEvent(type, { bubbles: false, cancelable: true, detail: {} })
  target.dispatchEvent(event)
  callback?.(event)
  return !event.defaultPrevented
}

export interface FocusScopeHandle extends Disposable {
  /**
   * 失活后恢复同一个焦点域，不重复派发挂载事件或重建归还资格。
   * 落点依次取这一次的 initialFocus、上次聚焦的控件、第一个可聚焦元素、容器本身。
   */
  reactivate: () => void
  /**
   * 立即归还焦点，不等卸载。层在退场期间仍要保留资源（遮罩、模态、焦点域本身）时，
   * 关闭那一刻就把焦点交回去：内容随即 inert，焦点若还留在里面会被浏览器收到 body 上。
   * 归还过的域卸载时不再归还；重新激活后恢复归还资格。
   */
  returnFocus: () => void
}

/**
 * 创建一个焦点域，返回控制柄（reactivate / returnFocus / dispose）。
 * 创建时记下之前持有焦点的元素，装上 focusin / focusout / keydown 捕获监听，并尝试把焦点送进容器（挂载自动聚焦）。
 * 之后：trapped 为真时焦点逃出域会被拉回；loop 开启时 Tab 在首尾元素之间回绕；被记住的焦点元素被移除时下一帧恢复。
 * 层栈里本层不在栈顶时域暂停（paused），把焦点让给上层，上层关闭后再恢复。
 * 卸载时把焦点归还给创建前的持有者（或显式落点）。
 */
export function createFocusScope(o: FocusScopeOptions): FocusScopeHandle {
  const { config, layer, container } = o
  const scope = config.scope
  const doc = scope.getDoc()
  const win = scope.getWin()
  const registry = config.layerRegistry

  const documentScopes = focusScopesByDocument.get(doc)
  const mountSeq = ++documentScopes.sequence
  // disposed：已卸载；resourcesReleased：资源已释放；paused：本层不在栈顶，焦点让给上层
  let disposed = false
  let resourcesReleased = false
  let paused = registry.top() !== layer
  const previouslyFocused = scope.getActiveElement()
  // lastFocused 是域内最后一个焦点，逃逸时拉回它；下面几项用来追踪它是否被移除，并在下一帧恢复
  let lastFocused: FocusableElement | null = null
  let unsubscribe: () => void = () => {}
  let mutationObserver: MutationObserver | null = null
  let recoveryFrame: number | null = null
  let pendingRemovedFocus: FocusableElement | null = null
  let trackedFocusPath = new Set<Node>()
  let trackedShadowHosts = new Set<Element>()

  const guardsCleanup = acquireFocusGuards(doc)
  documentScopes.live.add(mountSeq)
  documentScopes.ownershipListeners.add(schedulePendingRecovery)

  /** 元素是否属于本域：在同一文档里，且在容器或某个分支（如 Portal 出去的浮层）之内。 */
  function isInScope(el: Element | null): boolean {
    // 没有元素，或属于别的文档：不在域内
    if (!el || el.ownerDocument !== doc)
      return false
    const el2 = container()
    // 在容器里：域内；否则再看各个分支
    if (contains(el2, el))
      return true
    return (o.branches?.() ?? []).some(b => contains(b, el))
  }

  /** 取消待决的焦点恢复：清掉记下的被移除焦点，撤销已排的动画帧。 */
  function cancelRecovery(): void {
    pendingRemovedFocus = null
    // 没有排过恢复帧
    if (recoveryFrame === null)
      return
    win.cancelAnimationFrame(recoveryFrame)
    recoveryFrame = null
  }

  /** 排一次焦点恢复：只有存在待恢复的焦点、本域没卸载没暂停、没排过帧、也没有更新的焦点域时，才在下一帧执行 recoverRemovedFocus。 */
  function schedulePendingRecovery(): void {
    // 已卸载、已暂停、没有待恢复的焦点、已排过帧，或有更新的域接管：不排
    if (disposed
      || paused
      || !pendingRemovedFocus
      || recoveryFrame !== null
      || hasNewerScope(documentScopes, mountSeq)) {
      return
    }
    recoveryFrame = win.requestAnimationFrame(recoverRemovedFocus)
  }

  /** 停止追踪某个焦点元素：仅当它仍是最后焦点时，清空记录、停止观察并撤销恢复。 */
  function clearFocusTracking(target: FocusableElement): void {
    // 已不是最后焦点：不动
    if (lastFocused !== target)
      return
    lastFocused = null
    trackedFocusPath = new Set<Node>()
    trackedShadowHosts = new Set<Element>()
    mutationObserver?.disconnect()
    cancelRecovery()
  }

  // 只观察最后焦点到所属 Document 的祖先链：能捕获自身、祖先与 Shadow host 被移除，
  // 又不会让页面其他子树的普通更新唤醒每一个 FocusScope。
  function rememberFocus(target: FocusableElement): void {
    const path = new Set<Node>()
    const observerTargets = new Set<Node>()
    const shadowHosts = new Set<Element>()
    let current: Node | null = target
    // 沿父链一路向上走到文档；遇到 ShadowRoot 就改走它的宿主
    while (current && current !== doc) {
      path.add(current)
      // 影子根：记下宿主，从宿主继续往上
      if (isShadowRoot(current)) {
        shadowHosts.add(current.host)
        current = current.host
      }
      else {
        const parentNode: Node | null = current.parentNode
        // 链断了（节点已脱离文档）：不记
        if (!parentNode)
          return
        observerTargets.add(parentNode)
        current = parentNode
      }
    }
    // 没走到文档：不记
    if (current !== doc)
      return
    path.add(doc)

    cancelRecovery()
    mutationObserver?.disconnect()
    // 观察路径上每个祖先的子节点增减，发现焦点元素或祖先被移除
    for (const targetNode of observerTargets)
      mutationObserver?.observe(targetNode, { childList: true })
    lastFocused = target
    trackedFocusPath = path
    trackedShadowHosts = shadowHosts
  }

  /** 这批变更里有没有移除被追踪的焦点路径上的节点（焦点元素自己或它的祖先）。 */
  function removedTrackedPath(records: MutationRecord[]): boolean {
    return records.some(record =>
      Array.from(record.removedNodes).some(node => trackedFocusPath.has(node)),
    )
  }

  /** 下一帧的焦点恢复：焦点元素被移除后，仍陷住焦点且焦点没自己落回域内时，把焦点拉回域内。每一步之后都复核没卸载、最后焦点没换；暂停或有更新的域时先留着等待。 */
  function recoverRemovedFocus(): void {
    recoveryFrame = null
    const pending = pendingRemovedFocus
    pendingRemovedFocus = null
    // 没有待恢复的、已卸载，或最后焦点已换：结束
    if (!pending || disposed || lastFocused !== pending)
      return
    const trapped = o.trapped()
    // 询问 trapped 之后复核
    if (disposed || lastFocused !== pending)
      return
    // 已不再陷住焦点：停止追踪
    if (!trapped) {
      clearFocusTracking(pending)
      return
    }
    // 暂停或有更新的域接管：留着，等恢复后再来
    if (paused || hasNewerScope(documentScopes, mountSeq)) {
      pendingRemovedFocus = pending
      return
    }

    const activeInScope = activeFocusWithinScope()
    // 询问之后复核
    if (disposed || lastFocused !== pending)
      return
    // 焦点已经自己落回域内：只更新记录
    if (activeInScope) {
      rememberFocus(activeInScope)
      return
    }
    const active = getActiveElementDeep(doc)
    const fellBackToShadowHost = active !== null && trackedShadowHosts.has(active)
    const fellBackToDocument = active === doc.body || active === doc.documentElement
    // MutationObserver 不接管业务已经完成的域外焦点交接；普通逃逸仍由 focusin 处理。
    if (!fellBackToShadowHost && !fellBackToDocument && active && active !== pending) {
      clearFocusTracking(pending)
      return
    }
    const stillTrapped = o.trapped()
    // 再问一次 trapped 之后复核
    if (disposed || lastFocused !== pending)
      return
    // 期间不再陷住焦点：停止追踪
    if (!stillTrapped) {
      clearFocusTracking(pending)
      return
    }
    // 期间暂停或被更新的域接管：留着
    if (paused || hasNewerScope(documentScopes, mountSeq)) {
      pendingRemovedFocus = pending
      return
    }
    pullBackRemovedFocus(pending)
  }

  /** MutationObserver 回调：被追踪的焦点路径上有节点被移除时，记为待恢复并排一帧恢复；不再陷住焦点则停止追踪。 */
  function onMutations(records: MutationRecord[]): void {
    const candidate = lastFocused
    // 已卸载、没有最后焦点，或移除的不在追踪路径上：忽略
    if (disposed || !candidate || !removedTrackedPath(records))
      return
    const trapped = o.trapped()
    // 询问 trapped 之后复核
    if (disposed || lastFocused !== candidate)
      return
    // 不陷住焦点：停止追踪
    if (!trapped) {
      clearFocusTracking(candidate)
      return
    }
    pendingRemovedFocus = candidate
    schedulePendingRecovery()
  }

  // —— 挂载自动聚焦 ——
  // 容器可能晚一拍才就位，按 initialFocus → 首个可聚焦元素 → 容器 的顺序取焦点，
  // 容器兜底只在最后一帧使用。
  let focusSettled = false
  let mountEventDispatched = false
  let mountFocusAllowed = true
  let boundContainer: HTMLElement | null = null
  /** 挂载自动聚焦的一次尝试：按「initialFocus → 容器内第一个可 tab 元素 → 容器本身」取焦点，容器本身只在最后一次机会才兜底。焦点安排好（含被作者接管）就置 focusSettled。 */
  function tryMountFocus(lastChance: boolean): void {
    // 已安排好或已卸载：不再尝试
    if (focusSettled || disposed)
      return
    const el = container()
    // 容器还没就位
    if (!el)
      return // 容器还没就位，留待重试
    boundContainer ??= el
    const active = scope.getActiveElement()
    // 焦点已落在容器后代则视为完成，落在容器本身不算
    if (active && isInScope(active) && active !== el) {
      rememberFocus(active)
      focusSettled = true
      return
    }
    if (!mountEventDispatched) {
      mountEventDispatched = true
      // DOM 监听器与选项回调对同一枚事件表决，任一 preventDefault 都接管默认聚焦。
      mountFocusAllowed = dispatchAutoFocus(win, el, EV_MOUNT_AUTO_FOCUS, o.onMountAutoFocus)
      // 回调可能同步打开更新层。旧层不再于后续帧补抢初始焦点。
      if (disposed || paused) {
        focusSettled = true
        return
      }
    }
    if (!mountFocusAllowed) {
      focusSettled = true
      return
    }
    const target = o.initialFocus?.() ?? null
    // initialFocus 给了目标：聚焦它，聚不上就留给后续帧
    if (target) {
      focusSafely(target, { select: true })
      // 目标还没显形（hidden / display:none / visibility:hidden）时 focus() 是空操作，
      // 焦点没真落上就不算安排好，留给后续帧重试
      if (scope.getActiveElement() === target)
        focusSettled = true
      if (focusSettled || !lastChance)
        return
    }
    // 没有目标或最后一次机会仍没聚上：取容器内第一个可 tab 的元素（链接除外）
    if (focusFirst(removeLinks(getTabbables(el)), { select: true })) {
      focusSettled = true
      return
    }
    // 无可聚焦元素时，仅在最后一帧兜底聚焦容器
    if (lastChance) {
      focusSafely(el)
      focusSettled = true
    }
  }
  /** 重试挂载自动聚焦；出错时先标记卸载并释放资源再抛出。 */
  function retryMountFocus(lastChance: boolean): void {
    // 已安排好或已卸载：不重试
    if (focusSettled || disposed)
      return
    // 出错：标记卸载并释放资源，错误继续抛
    try {
      tryMountFocus(lastChance)
    }
    catch (error) {
      disposed = true
      releaseResources()
      throw error
    }
  }
  /** 逐帧重试挂载聚焦，最多 remaining 帧，最后一帧才允许兜底聚焦容器。 */
  function scheduleFocus(remaining: number): void {
    win.requestAnimationFrame(() => {
      retryMountFocus(remaining <= 1)
      // 还没安排好、没卸载、还有剩余帧：排下一帧
      if (!focusSettled && !disposed && remaining > 1)
        scheduleFocus(remaining - 1)
    })
  }
  // —— 逃逸抢回 ——
  /**
   * 把焦点拉回域内。lastFocused 可能已经离场（那一条被删掉了），或者压根没被记过，
   * 此时退到域内第一个可聚焦元素——「抓不回来就放它走」等于陷阱漏了。
   */
  function pullBack(): void {
    // 记下的最后焦点还在文档里且仍在域内：拉回它
    if (lastFocused?.isConnected && isInScope(lastFocused)) {
      focusSafely(lastFocused)
      return
    }
    const el = container()
    // 否则聚焦域内第一个可 tab 的元素；一个都没有就聚焦容器本身
    if (el && !focusFirst(removeLinks(getTabbables(el)), { select: true }))
      focusSafely(el)
  }

  /** 是元素且有 focus 方法。 */
  function isFocusableElement(value: unknown): value is FocusableElement {
    return isElement(value)
      && typeof (value as Element & { focus?: unknown }).focus === 'function'
  }

  /** 此刻实际持有焦点、且属于本域的元素：在文档与容器、分支所在的各个根（含 ShadowRoot）里各查一次深层活动元素；没有返回 null。 */
  function activeFocusWithinScope(): FocusableElement | null {
    const roots = new Set<Document | ShadowRoot>()
    // 登记节点所在的根（文档或同一文档的 ShadowRoot）
    const addRoot = (node: Node | null): void => {
      // 没有节点
      if (!node)
        return
      const root = node.getRootNode()
      // 在主文档里：登记文档
      if (root === doc) {
        roots.add(doc)
        return
      }
      // 在同一文档的 ShadowRoot 里：登记这个影子根
      if (isShadowRoot(root) && root.ownerDocument === doc)
        roots.add(root)
    }
    addRoot(container())
    // 容器与各分支所在的根都要查
    for (const branch of o.branches?.() ?? []) {
      // 只收同一文档里的分支
      if (branch.ownerDocument === doc)
        addRoot(branch)
    }
    // 本域的 Document 已在创建时固定；动态锚点可先于延迟清理卸载。
    // 容器与分支的 ShadowRoot 仍按真实节点取，包含无法从 document 深挖的闭合根。
    roots.add(doc)

    // 逐个根取深层活动元素
    for (const root of roots) {
      const active = getActiveElementDeep(root)
      // 已接入文档、属于本域的可聚焦元素才算
      if (isFocusableElement(active) && active.isConnected && isInScope(active))
        return active
    }
    return null
  }

  /** target 是否是本域容器或分支所在 ShadowRoot 的宿主元素（沿影子链逐层向外找）。 */
  function isScopeShadowHost(target: Element): boolean {
    const roots = [container(), ...(o.branches?.() ?? [])]
    // 逐个容器与分支
    for (const node of roots) {
      // 没有节点或属于别的文档：跳过
      if (!node || node.ownerDocument !== doc)
        continue
      let root: Node = node.getRootNode()
      // 沿影子根一层层往外
      while (isShadowRoot(root)) {
        // 宿主就是 target：是
        if (root.host === target)
          return true
        root = root.host.getRootNode()
      }
    }
    return false
  }

  /** 确认本域此刻仍有权做焦点恢复：没卸载、最后焦点没换、仍陷住焦点、没暂停、没有更新的域。返回 true 才可继续；因暂停等原因让出时把待恢复焦点留着，不再陷住则停止追踪。 */
  function ensureRecoveryOwnership(expected: FocusableElement): boolean {
    // 已卸载或最后焦点已换：无权
    if (disposed || lastFocused !== expected)
      return false
    const trapped = o.trapped()
    // 询问 trapped 之后复核
    if (disposed || lastFocused !== expected)
      return false
    // 不再陷住焦点：停止追踪，不恢复
    if (!trapped) {
      clearFocusTracking(expected)
      return false
    }
    // 暂停或有更新的域：留着等恢复，这次不做
    if (paused || hasNewerScope(documentScopes, mountSeq)) {
      pendingRemovedFocus = expected
      return false
    }
    return true
  }

  /** 尝试一次焦点写入后，true 表示已有有效接管者、不得继续碰后续候选。 */
  function focusAttemptSettled(expected: FocusableElement): boolean {
    // 已丢失接管权：停止后续候选
    if (!ensureRecoveryOwnership(expected))
      return true
    const activeInScope = activeFocusWithinScope()
    // 聚焦过程中可能触发了回调：再核对一次接管权
    if (!ensureRecoveryOwnership(expected))
      return true
    // 焦点已落回域内：记下，完成
    if (activeInScope) {
      rememberFocus(activeInScope)
      return true
    }
    const active = getActiveElementDeep(doc)
    const browserFallback = active === null
      || active === doc.body
      || active === doc.documentElement
      || trackedShadowHosts.has(active)
    // 焦点为空（或回到 body、宿主等浏览器兜底）或仍是原元素：这次没聚上，返回 false 让调用方试下一个候选；落在域外别处则是业务已接手，停止追踪
    if (!active || active === expected || browserFallback)
      return false
    clearFocusTracking(expected)
    return true
  }

  /** 被移除焦点的恢复：原元素还在域内就聚焦它；不行再逐个试容器里的可 tab 元素；最后聚焦容器本身。每次聚焦后都核对是否还有接管权，焦点被别人接走就停。 */
  function pullBackRemovedFocus(expected: FocusableElement): void {
    // 无权恢复：结束
    if (!ensureRecoveryOwnership(expected))
      return
    // 原焦点元素还连着文档：先试它
    if (expected.isConnected) {
      const expectedInScope = isInScope(expected)
      // 取域内状态之后复核
      if (!ensureRecoveryOwnership(expected))
        return
      // 仍在域内：聚焦它
      if (expectedInScope) {
        focusSafely(expected)
        // 聚焦后已落定（域内有了焦点，或被别人接走）：结束
        if (focusAttemptSettled(expected))
          return
      }
    }

    const el = container()
    // 容器没了：无从恢复
    if (!el)
      return
    // 容器必须与 scope 同一文档
    if (el.ownerDocument !== doc)
      throw new Error('[xh] FocusScope container 必须属于 config.scope 的 Document')
    // 复核
    if (!ensureRecoveryOwnership(expected))
      return
    // 逐个试容器里的可 tab 元素（链接除外）
    for (const candidate of removeLinks(getTabbables(el))) {
      // 每次聚焦前复核
      if (!ensureRecoveryOwnership(expected))
        return
      focusSafely(candidate, { select: true })
      // 落定了（聚上或被接走）：结束
      if (focusAttemptSettled(expected))
        return
    }

    // 都没聚上：聚焦容器本身兜底
    if (!ensureRecoveryOwnership(expected))
      return
    focusSafely(el)
    focusAttemptSettled(expected)
  }

  /**
   * 落点属于压在本层上面的某一层：本层暂停时只把焦点让给它们。
   * 上面压着提示这类不拿焦点的层时，焦点其实还在本域里，Tab 走到边界照样要回绕、走出去照样要拉回；
   * 只看「是不是栈顶」会在提示打开的那一刻整个松手，焦点就从末项走到区域外面去了。
   */
  function inLayerAbove(el: Element | null): boolean {
    // 没有元素：不在上层里
    if (!el)
      return false
    return registry.elementsAbove(layer).some(node => contains(node, el))
  }

  /** 焦点进入：先确定落点（优先域内实际持有焦点的元素，其次事件原始目标，再其次 e.target）；在域内就记下；落在域外且陷住焦点时拉回，暂停期间落到上层的放行。 */
  function onFocusIn(e: FocusEvent): void {
    // 已卸载：忽略
    if (disposed)
      return
    const scopedActive = activeFocusWithinScope()
    const originalTarget = e.composedPath()[0]
    let target: FocusableElement | null = null
    // 取落点：优先域内实际持有焦点的元素，否则取事件的原始目标（能穿透 Shadow），再否则 e.target
    if (scopedActive)
      target = scopedActive
    else if (isFocusableElement(originalTarget))
      target = originalTarget
    else if (isFocusableElement(e.target))
      target = e.target
    // 记账不看 trapped：它可以在生命周期内打开，那一刻要有个新鲜的落点可回
    if (target && isInScope(target)) {
      rememberFocus(target)
      return
    }
    if (!o.trapped())
      return
    // 暂停时让给上面的层；落到既不在本域、也不在上面那些层里的地方，照样拉回
    if (paused && (target === null || inLayerAbove(target)))
      return
    pullBack()
  }
  /** 焦点离开：陷住焦点时，去向落在域外（且不是上层的层、也不是 Shadow 宿主）就拉回；去向为 null 留给后续复核。 */
  function onFocusOut(e: FocusEvent): void {
    // 已卸载，或没陷住焦点：不管
    if (disposed || !o.trapped())
      return
    const related = e.relatedTarget as Element | null
    // relatedTarget 为 null 先让浏览器完成窗口切换或节点移除；后者由精确路径观察器延迟复核。
    if (related === null)
      return
    if (isInScope(related) || isScopeShadowHost(related))
      return
    // 暂停时焦点交给上面的层是正常交接
    if (paused && inLayerAbove(related))
      return
    // closed shadow 会把 relatedTarget 重定向成 host；优先核对 Scope/branch 的真实活动元素。
    const activeInScope = activeFocusWithinScope()
    // 焦点其实仍在域内（relatedTarget 被重定向而不准）：只更新记录
    if (activeInScope) {
      rememberFocus(activeInScope)
      return
    }
    pullBack()
  }

  // —— Tab 边界回绕 ——
  /** Tab 边界回绕：loop 开启时，Tab 在最后一个可 tab 元素上绕回第一个，Shift+Tab 在第一个上绕到最后一个。 */
  function onKeyDown(e: KeyboardEvent): void {
    const loop = typeof o.loop === 'function' ? o.loop() : o.loop
    // 已卸载、没开启回绕，或不是 Tab 键：不管
    if (disposed || !loop || e.key !== 'Tab')
      return
    // 暂停只是把焦点让给上面的层：焦点还在本域里（上面只是一层提示）时，边界照样由本域回绕
    if (paused && !activeFocusWithinScope())
      return
    const el2 = container()
    // 容器还没就位
    if (!el2)
      return
    const edges = tabbableEdges(el2)
    // 域内没有可 tab 元素
    if (!edges)
      return
    const { first, last } = edges
    const active = scope.getActiveElement()
    // Tab 在最后一个上：绕回第一个；Shift+Tab 在第一个上：绕到最后一个（else if）
    if (!e.shiftKey && active === last) {
      e.preventDefault()
      focusSafely(first)
    }
    else if (e.shiftKey && active === first) {
      e.preventDefault()
      focusSafely(last)
    }
  }

  /** 释放全部资源：从文档共享状态里摘除本域、断开观察器、撤销恢复帧、摘掉监听、取消层栈订阅、释放焦点哨兵；只做一次。 */
  function releaseResources(): void {
    // 已释放过
    if (resourcesReleased)
      return
    resourcesReleased = true
    documentScopes.ownershipListeners.delete(schedulePendingRecovery)
    documentScopes.live.delete(mountSeq)
    // 通知其它域：本域离场，它们可能因此取得接管权
    for (const listener of documentScopes.ownershipListeners) listener()
    mutationObserver?.disconnect()
    mutationObserver = null
    trackedFocusPath.clear()
    trackedShadowHosts.clear()
    cancelRecovery()
    doc.removeEventListener('focusin', onFocusIn, { capture: true })
    doc.removeEventListener('focusout', onFocusOut, { capture: true })
    doc.removeEventListener('keydown', onKeyDown, { capture: true })
    unsubscribe()
    guardsCleanup()
  }

  // 监听必须先于挂载聚焦装上：那一次聚焦同样要记进 lastFocused，
  // 否则首次逃逸时手里只有创建前的旧值（通常是 body），一拉就拉了个空。
  doc.addEventListener('focusin', onFocusIn, { capture: true })
  doc.addEventListener('focusout', onFocusOut, { capture: true })
  doc.addEventListener('keydown', onKeyDown, { capture: true })

  // 创建过程出错：标记卸载并释放资源，错误继续抛
  try {
    mutationObserver = new win.MutationObserver(onMutations)
    unsubscribe = registry.subscribe((layers) => {
      // 层栈变化：本层不在栈顶就暂停，把焦点让给上层
      const nextPaused = layers[layers.length - 1] !== layer
      const resumed = paused && !nextPaused
      paused = nextPaused
      // 由暂停恢复（上层关闭了）：补做被推迟的焦点恢复
      if (resumed)
        schedulePendingRecovery()
    })
    tryMountFocus(false)
    if (!focusSettled) {
      // 宿主提交 DOM 后先补试一次，逐帧 rAF 仍作兜底
      o.flush?.(() => retryMountFocus(false))
      scheduleFocus(3)
    }
  }
  catch (error) {
    disposed = true
    releaseResources()
    throw error
  }

  // 已经归还过：卸载时不再抢一次焦点
  let returned = false

  /** 归还焦点：先派发卸载自动聚焦事件（可 preventDefault 接管），再在没有更新的域时聚焦显式落点或创建前的持有者；归还不上就让焦点从域内放开。 */
  const restore = (autoFocusEventTarget: HTMLElement | null | undefined): void => {
    const proceed = autoFocusEventTarget
      ? dispatchAutoFocus(win, autoFocusEventTarget, EV_UNMOUNT_AUTO_FOCUS, o.onUnmountAutoFocus)
      : true
    // 回调可能同步打开更新层；生命周期通知照发，旧层不从新层手里抢焦点。
    if (!proceed || !(o.restoreFocus?.() ?? true) || hasNewerScope(documentScopes, mountSeq))
      return
    // 显式落点优先于创建前的快照：快照是「点按那一刻焦点在哪」，指针入口下它常是 body
    const explicit = o.restoreTarget?.() ?? null
    // restoreTarget 是用户代码，也可能同步建立并聚焦更新域；写焦点前必须重新表决。
    if (hasNewerScope(documentScopes, mountSeq))
      return
    // 落点要在场且处于渲染树里：归还帧到来前祖先层可能已收起（子菜单按方向键收回、随即
    // Escape 收掉父层），落点藏在 hidden 的 content 里。浏览器对藏起来的元素 focus() 是
    // 空操作；jsdom 会照聚不误并派出一枚假 focusin，消解层据此把父层当成焦点落到层外
    // 一并收掉。按渲染判据一并跳过，与 portal 租约归位时的 refocus 同一口径
    const back = explicit && canReceiveFocus(explicit) ? explicit : previouslyFocused
    // 归还目标接得住焦点：聚焦它
    if (back && canReceiveFocus(back)) {
      focusSafely(back, { select: true })
      // 归还落定即完工；没落定的（创建前持有者是 body——挂载即展开、程序化打开都如此，
      // body 不在各引擎一致的可聚焦集合里，focus() 是空操作）继续往下松手
      if (activeElementInRoot(back) === back)
        return
    }
    // 原持有者已离场或接不住焦点。不能靠 body.focus()，那样焦点会留在这个已经关掉的层里
    // （WC 侧节点常驻，尤其明显；Vue 侧要等浏览器渲染更新末尾的 focus fixup 才收走，
    // jsdom 则永远不收）。显式松手。
    const active = activeFocusWithinScope()
    // 焦点还留在已关闭的域内：主动放开
    if (active && isInScope(active))
      active.blur()
  }

  return {
    // 失活后恢复同一个焦点域，不重复派发挂载事件或重建归还资格。
    reactivate() {
      returned = false
      // 已卸载、暂停、有更新的域、挂载聚焦被作者接管，或焦点已在域内：不重新聚焦
      if (disposed || paused || hasNewerScope(documentScopes, mountSeq) || !mountFocusAllowed || activeFocusWithinScope())
        return
      const el = container()
      // 容器不在文档里：不处理
      if (!el?.isConnected)
        return
      // 重开（退场途中又打开）等于一次新打开：先按这一次的初始焦点落位（菜单按 ArrowUp 打开要落末项），
      // 没给或给空才回到上次聚焦的控件
      const initial = o.initialFocus?.() ?? null
      const candidates = [
        ...(initial?.isConnected && isInScope(initial) ? [initial] : []),
        ...(lastFocused?.isConnected && isInScope(lastFocused) ? [lastFocused] : []),
        ...removeLinks(getTabbables(el)),
        el,
      ]
      // 候选按优先级排：本次 initialFocus、上次聚焦的控件、第一个可 tab 元素、容器本身；去重后逐个试
      for (const target of new Set(candidates)) {
        // focus 事件可同步打开更新的域，不能继续抢下一候选。
        if (disposed || paused || hasNewerScope(documentScopes, mountSeq))
          return
        focusSafely(target)
        // 域内有了焦点：结束
        if (activeFocusWithinScope())
          return
      }
    },
    // 主动归还焦点，只归还一次
    returnFocus() {
      // 已卸载，或已归还过：不重复
      if (disposed || returned)
        return
      returned = true
      restore(boundContainer)
    },
    // 卸载：释放资源，焦点归还延后一帧
    dispose() {
      // 已卸载：不重复处理
      if (disposed)
        return
      disposed = true
      const autoFocusEventTarget = boundContainer
      releaseResources()
      // 已经归还过：不再抢
      if (returned)
        return
      // 焦点返还延后一帧
      win.requestAnimationFrame(() => restore(autoFocusEventTarget))
    },
  }
}
