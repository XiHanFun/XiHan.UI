/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Disposable, RuntimeConfig } from '../../kernel'
import { isDocument, isHTMLElement, isWindow } from '../../kernel'
import { createPageSharedRegistry } from '../../kernel/structure/page-shared-registry'

export interface ScrollLockOptions {
  config: RuntimeConfig
}

export type ScrollLockHandle = Disposable

/** 加锁期间把让出来的滚动条宽度写在文档根上，供 fixed 定位的元素让位。 */
const GUTTER_VAR = '--xh-scroll-lock-gutter'

interface InlineValue {
  readonly value: string
  readonly priority: string
}

interface LockTarget {
  readonly el: HTMLElement
  readonly page: boolean
}

interface LockEpoch extends LockTarget {
  readonly cleanups: Cleanup[]
}

/** 一个目标上的锁：首个句柄建 epoch，后来的句柄共用它并计数。 */
interface TargetLock {
  readonly epoch: LockEpoch
  count: number
}

/** 同一 Document 里每个锁定目标各一把锁：页面与某个滚动容器可以同时锁着，各自计数、各自释放。 */
interface LockState {
  readonly locks: Map<HTMLElement, TargetLock>
  transitioning: boolean
}

const registry = createPageSharedRegistry<LockState>('scroll-lock@2', () => ({
  locks: new Map<HTMLElement, TargetLock>(),
  transitioning: false,
}))

/** 后进先出执行全部清理动作，单个出错不影响其余，错误统一收集后返回。 */
function collectCleanups(cleanups: Cleanup[]): unknown[] {
  const errors: unknown[] = []
  while (cleanups.length) {
    // 单个清理出错：记下，继续执行剩下的
    try {
      cleanups.pop()!()
    }
    catch (error) {
      errors.push(error)
    }
  }
  return errors
}

/** 把收集到的错误抛出：只有一个就原样抛，多个合并成 AggregateError，没有则什么也不做。 */
function throwCollectedErrors(errors: unknown[], message: string): void {
  if (errors.length === 1)
    throw errors[0]
  if (errors.length > 1)
    throw new AggregateError(errors, message, { cause: errors[0] })
}

/** 主错误连同清理错误一起抛；没有清理错误就抛主错误。永不返回。 */
function throwWithCleanup(primary: unknown, cleanupErrors: unknown[], message: string): never {
  if (!cleanupErrors.length)
    throw primary
  throw new AggregateError([primary, ...cleanupErrors], message, { cause: primary })
}

/** 读元素内联样式里某个属性的值与优先级。 */
function inlineValue(style: CSSStyleDeclaration, property: string): InlineValue {
  return {
    value: style.getPropertyValue(property),
    priority: style.getPropertyPriority(property),
  }
}

/** 两个内联值是否完全相同（值与优先级）。 */
function sameInlineValue(left: InlineValue, right: InlineValue): boolean {
  return left.value === right.value && left.priority === right.priority
}

/** 只还原仍等于本轮锁写入值的声明，保留业务在锁期间主动改过的样式。 */
function setOwnedStyle(
  cleanups: Cleanup[],
  style: CSSStyleDeclaration,
  property: string,
  value: string,
  priority = 'important',
): void {
  const before = inlineValue(style, property)
  let applied = { value, priority }
  cleanups.push(() => {
    // 现在的值仍是本轮写进去的才还原成加锁前的；业务在锁期间改过就不动
    if (sameInlineValue(inlineValue(style, property), applied))
      style.setProperty(property, before.value, before.priority)
  })
  // 先登记了还原动作，写入失败时清理照样可用
  try {
    style.setProperty(property, value, priority)
  }
  catch (error) {
    // 宿主包装器可能先完成原生写入再抛错；尽力读取已提交结果，且绝不遮蔽主异常。
    try {
      applied = inlineValue(style, property)
    }
    catch {}
    throw error
  }
  // 以宿主实际接受的标准化结果为准；严格浏览器会保留 important，测试宿主也可如实降级。
  applied = inlineValue(style, property)
}

/** 取 Scope 的文档与窗口，并校验两者一致。 */
function resolveRealm(config: RuntimeConfig): { doc: Document, win: Window & typeof globalThis } {
  const doc = config.scope.getDoc()
  const win = config.scope.getWin()
  // 不是真正的文档与窗口，或两者对不上：报错
  if (!isDocument(doc) || !isWindow(win) || doc.defaultView !== win || win.document !== doc)
    throw new Error('[xh] ScrollLock 的 Scope Document 与 Window 不一致')
  return { doc, win }
}

/** 页面级锁定目标：body。 */
function pageTarget(doc: Document): LockTarget {
  const body = doc.body
  // body 不可用（不是原生元素、跨文档或未接入）：报错
  if (!isHTMLElement(body) || body.ownerDocument !== doc || !body.isConnected)
    throw new Error('[xh] ScrollLock 的页面目标需要已连接的原生 Document.body')
  return { el: body, page: true }
}

/** null、body、documentElement 与 scrollingElement 都归一为同一个页面目标。 */
function resolveTarget(config: RuntimeConfig, doc: Document): LockTarget {
  const resolveScrollRoot = config.scrollRoot
  // scrollRoot 必须是函数
  if (typeof resolveScrollRoot !== 'function')
    throw new TypeError('[xh] ScrollLock 的 RuntimeConfig.scrollRoot 必须是函数')
  const requested: unknown = resolveScrollRoot()
  // 没给、或给的是 body、根元素、滚动元素：都归一为整页锁定
  if (requested === null
    || requested === doc.body
    || requested === doc.documentElement
    || requested === doc.scrollingElement) {
    return pageTarget(doc)
  }
  // 其余必须是同一文档里已接入的原生元素，否则报错
  if (!isHTMLElement(requested))
    throw new TypeError('[xh] ScrollLock 的 scrollRoot 必须返回原生 HTMLElement 或 null')
  if (requested.ownerDocument !== doc)
    throw new Error('[xh] ScrollLock 的 scrollRoot 必须属于 Scope Document')
  if (!requested.isConnected)
    throw new Error('[xh] ScrollLock 的 scrollRoot 必须已连接到 Scope Document')
  return { el: requested, page: false }
}

/** 量加锁后会消失的那条滚动条有多宽；只能在写入 overflow:hidden 前调用。 */
function measureGutter(target: LockTarget, doc: Document, win: Window): number {
  const { el, page } = target
  const gutterOwner = page ? doc.documentElement : el
  const style = win.getComputedStyle(gutterOwner)
  // 滚动条槽已稳定预留（scrollbar-gutter: stable）：加锁不会让出宽度
  if (/(?:^|\s)stable(?:\s|$)/.test(style.getPropertyValue('scrollbar-gutter')))
    return 0
  // 整页：窗口宽度减去文档可用宽度，就是滚动条的宽度
  if (page) {
    return Math.max(0, win.innerWidth - doc.documentElement.clientWidth)
  }
  const border = (Number.parseFloat(style.borderLeftWidth) || 0) + (Number.parseFloat(style.borderRightWidth) || 0)
  return Math.max(0, el.offsetWidth - el.clientWidth - border)
}

/**
 * 建一轮锁：记下当前滚动位置，量出滚动条宽度，写入 overflow: hidden（整页锁还要把 body 钉住），并登记还原动作。
 * 任何一步失败都回滚已做的部分。返回带清理列表的锁。
 */
function createEpoch(target: LockTarget, doc: Document, win: Window & typeof globalThis): LockEpoch {
  const { el, page } = target
  // 整页锁用 window.scrollTo 恢复位置：不支持就报错
  if (page && typeof win.scrollTo !== 'function')
    throw new Error('[xh] ScrollLock 所属 Window 不支持 scrollTo')

  const scrollX = page ? win.scrollX : el.scrollLeft
  const scrollY = page ? win.scrollY : el.scrollTop
  const gutter = measureGutter(target, doc, win)
  const padding = Number.parseFloat(win.getComputedStyle(el).paddingInlineEnd) || 0
  const cleanups: Cleanup[] = []

  // 依次写样式并登记还原；任何一步失败就回滚
  try {
    // 整页：把 body 钉死在当前滚动位置（fixed 加反向偏移），避免页面跳回顶部
    if (page) {
      // 先压滚动恢复，样式恢复会在它之前按 LIFO 完成。
      cleanups.push(() => win.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' }))
      setOwnedStyle(cleanups, el.style, 'position', 'fixed')
      setOwnedStyle(cleanups, el.style, 'top', `${-scrollY}px`)
      setOwnedStyle(cleanups, el.style, 'left', `${-scrollX}px`)
      setOwnedStyle(cleanups, el.style, 'width', '100%')
      setOwnedStyle(cleanups, el.style, 'box-sizing', 'border-box')
    }
    else {
      cleanups.push(() => {
        el.scrollLeft = scrollX
      })
      cleanups.push(() => {
        el.scrollTop = scrollY
      })
    }
    setOwnedStyle(cleanups, el.style, 'overflow', 'hidden')
    // 滚动条消失会让内容变宽：用 padding-inline-end 把这条宽度补回来
    if (gutter > 0)
      setOwnedStyle(cleanups, el.style, 'padding-inline-end', `${padding + gutter}px`)
    // 文档根上的自定义属性一变，整份文档的元素都要重算样式（大页面几十毫秒），加锁、解锁各一次。
    // 没让出宽度、根上也没有这个变量时什么都不写：消费方本就要带 0px 回退值（锁外它同样不存在），
    // 写个 0px 进去观感一样、却白付两次整页重算。根上已有业务写的值时照常覆盖成本轮的宽度，释放时还原
    const rootStyle = doc.documentElement.style
    if (gutter > 0 || rootStyle.getPropertyValue(GUTTER_VAR))
      setOwnedStyle(cleanups, rootStyle, GUTTER_VAR, `${gutter}px`)
  }
  catch (setupError) {
    throwWithCleanup(
      setupError,
      collectCleanups(cleanups),
      '[xh] ScrollLock 初始化与回滚同时失败',
    )
  }

  return { ...target, cleanups }
}

/** 释放一轮锁：后进先出执行全部还原动作，多处出错合并抛出。 */
function releaseEpoch(epoch: LockEpoch): void {
  throwCollectedErrors(
    collectCleanups(epoch.cleanups),
    '[xh] ScrollLock 最终释放出现多个异常',
  )
}

/**
 * 加一把滚动锁。相同 Document 与规范化目标共享一把锁、按句柄计数；不同目标各锁各的，
 * 比如外层对话框锁着布局里的滚动容器、里层对话框锁页面，两处都锁住，谁先放手都不影响另一处。
 */
export function acquireScrollLock(options: ScrollLockOptions): ScrollLockHandle {
  const { config } = options
  const { doc, win } = resolveRealm(config)
  const state = registry.get(doc)
  // 正在切换锁的状态（重入）：报错
  if (state.transitioning)
    throw new Error('[xh] ScrollLock 正在切换当前 Document 的锁定 epoch')

  let lock: TargetLock
  state.transitioning = true
  // 取目标：已有同目标的锁就计数加一，没有就新建一轮
  try {
    const target = resolveTarget(config, doc)
    const current = state.locks.get(target.el)
    // 同目标已有锁：计数加一
    if (current) {
      // 计数不应小于等于 0：状态不一致，报错
      if (current.count <= 0)
        throw new Error('[xh] ScrollLock 引用计数与当前 epoch 不一致')
      current.count += 1
      lock = current
    }
    else {
      lock = { epoch: createEpoch(target, doc, win), count: 1 }
      state.locks.set(target.el, lock)
    }
  }
  finally {
    state.transitioning = false
  }
  const { epoch } = lock

  let disposed = false
  return {
    // 释放句柄：计数减一，减到 0 才真正还原
    dispose() {
      // 已释放：不重复
      if (disposed)
        return
      // 正在切换锁的状态（重入）：报错
      if (state.transitioning)
        throw new Error('[xh] ScrollLock 正在切换当前 Document 的锁定 epoch')
      disposed = true
      // 句柄与当前的锁不一致：报错
      if (state.locks.get(epoch.el) !== lock || lock.count <= 0)
        throw new Error('[xh] ScrollLock 句柄与当前 epoch 不一致')
      lock.count -= 1
      // 还有别的句柄在用：先不还原
      if (lock.count > 0)
        return

      // 先发布终态，再完整尝试本轮全部清理；异常也不会复活句柄或 epoch。
      state.locks.delete(epoch.el)
      state.transitioning = true
      // 还原出错也不回头：终态已先发布
      try {
        releaseEpoch(epoch)
      }
      finally {
        state.transitioning = false
      }
    },
  }
}
