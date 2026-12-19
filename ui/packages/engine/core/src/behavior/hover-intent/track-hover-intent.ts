/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 悬停意图跟踪：进触发器延时报开、离开后看指针是否经安全三角赶往浮层，
// 赶路不收、走岔或停滞才报关。只报意图，开与关由机器决定。
import type { HoverPoint } from './safe-polygon'
import { isElement, isHTMLElement, isWindow } from '../../kernel/guards'
import { pointInPolygon, safeTriangle } from './safe-polygon'

/** 进触发器到报开意图的缺省等待（ms）：指针扫过去不开，停下来才开。 */
export const HOVER_INTENT_OPEN_DELAY = 100

/** 离开到报关意图的缺省等待（ms），也是安全三角里的停滞上限：留出斜向划进浮层的时间。 */
export const HOVER_INTENT_CLOSE_DELAY = 300

export interface HoverIntentOptions {
  /** 创建跟踪器时已经在场的悬停宿主；订阅期间不得跨 Document 移动。 */
  trigger: HTMLElement
  /** 浮层内容；关着时返回 null，此时离开触发器直接按关意图处理。 */
  getContentEl: () => HTMLElement | null
  /**
   * 逻辑上属于同一悬停树、但经 Portal 搬到内容节点之外的后代区域。
   * 每次跨区时现读；只能登记同一 Document 的原生 HTMLElement。
   */
  getHoverBranches?: () => readonly HTMLElement[]
  /** 进触发器到报开的延时（ms），默认 100。 */
  openDelay?: number
  /** 离开到报关的延时（ms），也是安全三角里的停滞上限，默认 300。 */
  closeDelay?: number
  /** 安全三角沿浮层近边外扩的余量（px），默认 6。 */
  buffer?: number
  /**
   * 这个指针事件是不是浏览器替停着的鼠标补发的（键盘滚动把触发器送到了鼠标下面）。
   * 返回 true 则这次进入先不算，等指针在触发器里真的动了才开始计时；默认每次进入都算。
   */
  isAtRest?: (event: PointerEvent) => boolean
  onOpenIntent: () => void
  onCloseIntent: () => void
}

/** 跟踪器句柄：直接调用即拆除。 */
export interface HoverIntentTracker {
  (): void
  /**
   * 作废已经起头、还没到点的报开。浮层被别的途径（点击、按键、程序）收起时调用，
   * 否则指针刚进触发器时起的那次计时到点后，会把用户刚收起的浮层又打开。
   * 没有在途的报开时什么也不做；指针离开再进来照常重新计时。
   */
  cancelOpen: () => void
}

/**
 * 挂上悬停意图跟踪，返回拆除函数。触发器是创建快照；浮层元素换代（重开）
 * 无需重挂，每次交互都会现取并同步其监听。
 */
export function trackHoverIntent(options: HoverIntentOptions): HoverIntentTracker {
  const trigger = options.trigger
  // 触发器必须是原生元素
  if (!isHTMLElement(trigger))
    throw new Error('[xh] trackHoverIntent 的 trigger 必须是原生 HTMLElement')
  const doc = trigger.ownerDocument
  const win = doc.defaultView
  // 触发器所属文档必须有活动的 Window
  if (!isWindow(win) || win.document !== doc)
    throw new Error('[xh] trackHoverIntent 的 trigger 所属 Document 没有活动 Window')

  // 校验延时与缓冲选项：没给就用缺省值，必须是非负有限数
  const numberOption = (name: 'openDelay' | 'closeDelay' | 'buffer', value: number | undefined, fallback: number): number => {
    const resolved = value ?? fallback
    // 不是非负有限数：报错
    if (!Number.isFinite(resolved) || resolved < 0)
      throw new Error(`[xh] trackHoverIntent 的 ${name} 必须是非负有限数`)
    return resolved
  }
  const openDelay = numberOption('openDelay', options.openDelay, HOVER_INTENT_OPEN_DELAY)
  const closeDelay = numberOption('closeDelay', options.closeDelay, HOVER_INTENT_CLOSE_DELAY)
  const buffer = numberOption('buffer', options.buffer, 6)

  let openTimer: number | null = null
  let closeTimer: number | null = null
  let polygons: readonly HoverPoint[][] = []
  let travelOrigin: HoverPoint | null = null
  let travelSource: HTMLElement | null = null
  let travelCleanup: (() => void) | null = null
  let restCleanup: (() => void) | null = null
  let regionCleanups = new Map<HTMLElement, () => void>()
  let disposed = false

  // 摘掉所有悬停区域上的监听（后挂的先摘）
  const releaseRegions = (): void => {
    const cleanups = [...regionCleanups.values()].reverse()
    regionCleanups = new Map()
    for (const cleanup of cleanups)
      cleanup()
  }

  // 触发器被搬到另一个文档：已挂的监听失效，报错，要先 dispose 再重建
  const assertTriggerDocument = (): void => {
    if (trigger.ownerDocument !== doc)
      throw new Error('[xh] trackHoverIntent 的 trigger 已更换所属 Document，请先 dispose 后重建')
  }

  // 现取浮层内容元素：已释放或还没有返回 null，不是同文档的原生元素则报错
  const readContent = (): HTMLElement | null => {
    const next = options.getContentEl()
    // 已释放
    if (disposed)
      return null
    // 浮层还没有
    if (next === null)
      return null
    // 不是同一文档的原生元素：报错
    if (!isHTMLElement(next) || next.ownerDocument !== doc)
      throw new Error('[xh] trackHoverIntent 的 content 必须是同一 Document 中的原生 HTMLElement')
    return next
  }

  // 取消还没触发的打开计时
  const clearOpenTimer = (): void => {
    // 没有计时
    if (openTimer === null)
      return
    win.clearTimeout(openTimer)
    openTimer = null
  }

  // 取消还没触发的关闭计时
  const clearCloseTimer = (): void => {
    // 没有计时
    if (closeTimer === null)
      return
    win.clearTimeout(closeTimer)
    closeTimer = null
  }

  const stopTravel = (): void => {
    travelCleanup?.()
    travelCleanup = null
  }

  // 取消一次「离开后的关闭」：清掉计时、安全三角，并停止追踪指针
  const cancelCloseSession = (): void => {
    clearCloseTimer()
    polygons = []
    travelOrigin = null
    travelSource = null
    stopTravel()
  }

  // 重新开始关闭计时：closeDelay 到了仍没被取消就通知关闭意图
  const scheduleClose = (): void => {
    clearCloseTimer()
    // 设置计时失败：清理现场再抛
    try {
      closeTimer = win.setTimeout(() => {
        closeTimer = null
        polygons = []
        travelOrigin = null
        travelSource = null
        stopTravel()
        // 计时到了：已释放就不通知
        if (disposed)
          return
        assertTriggerDocument()
        options.onCloseIntent()
      }, closeDelay)
    }
    catch (error) {
      cancelCloseSession()
      throw error
    }
  }

  // 立即报关：清掉关闭会话，直接通知关闭意图
  const emitClose = (): void => {
    cancelCloseSession()
    // 已释放不通知
    if (!disposed)
      options.onCloseIntent()
  }

  // 读 Portal 分支（浮层之外也算悬停区域的元素）：去重，并排除触发器与内容自己；必须是同一文档的原生元素
  const readBranches = (nextContent: HTMLElement | null): readonly HTMLElement[] => {
    const read = options.getHoverBranches
    const raw = read === undefined ? [] : read()
    // 读取期间已释放
    if (disposed)
      return Object.freeze([])
    // 必须返回数组
    if (!Array.isArray(raw))
      throw new TypeError('[xh] trackHoverIntent 的 getHoverBranches 必须返回只读数组')
    const unique: HTMLElement[] = []
    const seen = new Set<HTMLElement>()
    // 逐个校验并去重
    for (const branch of raw) {
      // 不是同一文档的原生元素：报错
      if (!isHTMLElement(branch) || branch.ownerDocument !== doc)
        throw new Error('[xh] trackHoverIntent 的 hover branch 必须是同一 Document 中的原生 HTMLElement')
      // 就是触发器、内容本身或重复的：跳过
      if (branch === trigger || branch === nextContent || seen.has(branch))
        continue
      seen.add(branch)
      unique.push(branch)
    }
    return Object.freeze(unique)
  }

  // 给一个悬停区域挂进入、离开监听，返回摘监听的函数
  const bindRegion = (region: HTMLElement): (() => void) => {
    let active = true
    // 摘监听，只摘一次
    const cleanup = (): void => {
      // 已摘过
      if (!active)
        return
      active = false
      region.removeEventListener('pointerleave', onRegionLeave)
      region.removeEventListener('pointerenter', onRegionEnter)
    }
    // 挂监听中途出错：回滚已挂上的再抛
    try {
      region.addEventListener('pointerenter', onRegionEnter)
      region.addEventListener('pointerleave', onRegionLeave)
      return cleanup
    }
    catch (error) {
      // 回滚本身也出错：两个错误一起抛
      try {
        cleanup()
      }
      catch (cleanupError) {
        throw new AggregateError([error, cleanupError], '[xh] trackHoverIntent 区域监听初始化与回滚同时失败', { cause: error })
      }
      throw error
    }
  }

  // 按最近一次离开的位置，为触发器和各区域（除出发的那个）重算安全三角
  const recomputePolygons = (): void => {
    // 还没离开过任何区域：没有安全三角
    if (!travelOrigin) {
      polygons = []
      return
    }
    const targets = [trigger, ...regionCleanups.keys()].filter(node => node !== travelSource)
    polygons = targets.map((target) => {
      const rect = target.getBoundingClientRect()
      return safeTriangle(
        travelOrigin!,
        { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        buffer,
      )
    })
  }

  /** 主内容与 Portal 分支每次现取；新增监听全部成功后才替换旧快照。 */
  const syncRegions = (): void => {
    const nextContent = readContent()
    // 读取期间已释放：结束
    if (disposed)
      return
    const nextBranches = readBranches(nextContent)
    // 读取期间已释放：结束
    if (disposed)
      return
    // 期望的区域 = 浮层内容 + 各分支
    const desired = new Set<HTMLElement>()
    if (nextContent)
      desired.add(nextContent)
    for (const branch of nextBranches)
      desired.add(branch)

    const pending = new Map<HTMLElement, () => void>()
    // 新增的区域先全部挂好监听；中途失败就把本次已挂的回滚
    try {
      for (const region of desired) {
        // 已经有监听的区域不重复挂
        if (!regionCleanups.has(region))
          pending.set(region, bindRegion(region))
      }
    }
    catch (error) {
      const cleanupErrors: unknown[] = []
      // 回滚本次已挂的监听
      for (const cleanup of [...pending.values()].reverse()) {
        try {
          cleanup()
        }
        catch (cleanupError) {
          cleanupErrors.push(cleanupError)
        }
      }
      // 回滚也出错：合并抛出
      if (cleanupErrors.length)
        throw new AggregateError([error, ...cleanupErrors], '[xh] trackHoverIntent 区域换代与回滚同时失败', { cause: error })
      throw error
    }
    // 挂好之后发现已释放：撤掉刚挂的，不替换快照
    if (disposed) {
      for (const cleanup of [...pending.values()].reverse())
        cleanup()
      return
    }

    const nextCleanups = new Map<HTMLElement, () => void>()
    // 新快照 = 期望的区域，已有的沿用原来的清理函数
    for (const region of desired)
      nextCleanups.set(region, regionCleanups.get(region) ?? pending.get(region)!)
    // 不再期望的旧区域摘掉监听
    for (const [region, cleanup] of [...regionCleanups].reverse()) {
      if (!desired.has(region))
        cleanup()
    }
    regionCleanups = nextCleanups
    recomputePolygons()
  }

  // 目标是否落在触发器或任一悬停区域里
  const containsRegion = (target: EventTarget | null): boolean => {
    // 不是元素
    if (!isElement(target))
      return false
    // 在触发器里
    if (trigger.contains(target))
      return true
    // 再看各个悬停区域
    for (const region of regionCleanups.keys()) {
      if (region.contains(target))
        return true
    }
    return false
  }

  // 指针进入某个悬停区域：取消关闭与打开计时，意图明确是停留
  function onRegionEnter(event: PointerEvent): void {
    assertTriggerDocument()
    syncRegions()
    // 已释放，或事件来自已不在登记里的区域：忽略
    if (disposed || !isHTMLElement(event.currentTarget) || !regionCleanups.has(event.currentTarget))
      return
    cancelCloseSession()
    clearOpenTimer()
  }

  // 指针离开某个区域：直接进了别的区域就取消关闭；否则以离开点为起点盯住指针走向，在安全三角里续命，出三角就关闭
  function onRegionLeave(event: PointerEvent): void {
    assertTriggerDocument()
    syncRegions()
    // 已释放，或事件来自已不在登记里的区域：忽略
    if (disposed || !isHTMLElement(event.currentTarget) || !regionCleanups.has(event.currentTarget))
      return
    // 直接进了另一个悬停区域：不用关
    if (containsRegion(event.relatedTarget)) {
      cancelCloseSession()
      return
    }
    travelOrigin = { x: event.clientX, y: event.clientY }
    travelSource = event.currentTarget
    recomputePolygons()
    watchTravel()
    scheduleClose()
  }

  /** 离开后盯全文档的指针：在三角里就续命，出了三角立即报关。 */
  function watchTravel(): void {
    stopTravel()
    // 指针每动一次：已到某个区域就取消关闭；还在安全三角里就重新计时；否则立即关闭
    const onMove = (event: PointerEvent): void => {
      assertTriggerDocument()
      syncRegions()
      // 已释放或没有出发点：忽略
      if (disposed || !travelOrigin)
        return
      // 目标正处于换代空窗时保留既有停滞计时；下一次移动会现读重新出现的区域。
      if (polygons.length === 0)
        return
      const point = { x: event.clientX, y: event.clientY }
      const path = event.composedPath()
      // 到站（进主内容、任一显式 Portal 分支或回触发器）。
      if (path.some(target => containsRegion(target))) {
        cancelCloseSession()
        return
      }
      if (polygons.some(polygon => pointInPolygon(point, polygon))) {
        scheduleClose()
        return
      }
      emitClose()
    }
    doc.addEventListener('pointermove', onMove, { passive: true })
    travelCleanup = () => doc.removeEventListener('pointermove', onMove)
  }

  // 不再等停着的鼠标动起来
  const stopRest = (): void => {
    restCleanup?.()
    restCleanup = null
  }

  // 鼠标停着、触发器自己到了它下面：盯住触发器里的移动，真的动了才交给 enter 当作进入
  const waitForMove = (enter: (event: PointerEvent) => void): void => {
    stopRest()
    const onMove = (event: PointerEvent): void => {
      if (!options.isAtRest?.(event))
        enter(event)
    }
    trigger.addEventListener('pointermove', onMove, { passive: true })
    restCleanup = () => trigger.removeEventListener('pointermove', onMove)
  }

  // 指针进入触发器：取消关闭，开始打开计时，openDelay 后通知打开意图；鼠标其实没动的先等着
  const onTriggerEnter = (event: PointerEvent): void => {
    if (options.isAtRest?.(event)) {
      waitForMove(onTriggerEnter)
      return
    }
    stopRest()
    assertTriggerDocument()
    syncRegions()
    // 已释放
    if (disposed)
      return
    cancelCloseSession()
    clearOpenTimer()
    openTimer = win.setTimeout(() => {
      openTimer = null
      // 计时到了：已释放就不通知
      if (disposed)
        return
      assertTriggerDocument()
      options.onOpenIntent()
    }, openDelay)
  }

  // 指针离开触发器：取消打开计时；直接进了浮层不用处理；没有浮层可去就按关闭延时关；有就以离开点为起点盯住走向
  const onTriggerLeave = (event: PointerEvent): void => {
    // 进入一直没算数就离开了：没有打开计时，也没有要关的
    if (restCleanup) {
      stopRest()
      return
    }
    assertTriggerDocument()
    syncRegions()
    // 已释放
    if (disposed)
      return
    clearOpenTimer()
    // 直接进了浮层：交给浮层的 enter 收口，路径上有它就不折腾三角
    if (containsRegion(event.relatedTarget)) {
      cancelCloseSession()
      return
    }
    if (regionCleanups.size === 0) {
      // 没有浮层区域可去：不用安全三角，直接按关闭延时关闭
      travelOrigin = null
      travelSource = null
      polygons = []
      stopTravel()
      scheduleClose()
      return
    }
    travelOrigin = { x: event.clientX, y: event.clientY }
    travelSource = trigger
    recomputePolygons()
    watchTravel()
    scheduleClose()
  }

  // 先验证并绑定初始 content/branches；任何初始化错误都不能留下半组监听。
  try {
    syncRegions()
  }
  catch (error) {
    // 初始化出错：回滚已挂的区域监听再抛
    try {
      releaseRegions()
    }
    catch (cleanupError) {
      throw new AggregateError([error, cleanupError], '[xh] trackHoverIntent 初始化与回滚同时失败', { cause: error })
    }
    throw error
  }
  try {
    trigger.addEventListener('pointerenter', onTriggerEnter)
    trigger.addEventListener('pointerleave', onTriggerLeave)
  }
  catch (error) {
    trigger.removeEventListener('pointerenter', onTriggerEnter)
    trigger.removeEventListener('pointerleave', onTriggerLeave)
    releaseRegions()
    throw error
  }

  const dispose = (): void => {
    // 拆除：已释放不重复；摘监听、清计时、结束关闭会话
    if (disposed)
      return
    disposed = true
    trigger.removeEventListener('pointerenter', onTriggerEnter)
    trigger.removeEventListener('pointerleave', onTriggerLeave)
    releaseRegions()
    stopRest()
    clearOpenTimer()
    cancelCloseSession()
  }
  return Object.assign(dispose, { cancelOpen: clearOpenTimer })
}
