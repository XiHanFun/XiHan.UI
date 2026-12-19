/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup } from '../types'
import { isHTMLElement } from '../guards'
import { isRendered } from '../utils/rendered'
import { connectPortalVisualBridge } from './portal-bridge-connect'

/**
 * 一个物理搬迁根在租约开始前的精确落点。占位节点始终插在根的原位置，释放时只替换
 * 这个占位节点，不按父节点末尾等相对位置猜测归位点。
 */
interface PortalSlot {
  readonly root: HTMLElement
  readonly placeholder: Comment
}

export interface PortalLeaseOptions {
  /** Portal 在逻辑组件树里的来源；视觉环境由既有 PortalVisualBridge 持续投影到壳。 */
  readonly source: Element
  /** 同一 Document 内、已经连接的实际 Portal 目标。 */
  readonly target: Element
  /** 此次租约独占搬迁的根；允许来自多个作者父节点。 */
  readonly roots: readonly HTMLElement[]
  /**
   * 壳已经创建、视觉桥已经就绪（浮层按需块还没到时随后补建），但 roots 尚未搬迁时调用。
   *
   * 适配器可在这里把逻辑所有权挂在壳上；返回的清理会在 roots 精确归位之后执行。
   */
  readonly onShellReady?: (shell: HTMLElement) => Cleanup | void
}

export interface PortalLease {
  readonly source: Element
  readonly target: Element
  readonly roots: readonly HTMLElement[]
  /**
   * 与 roots 一一对应的占位节点：租约期间留在各根的作者原位，归位时被根替换。
   * 适配器要把自己生成的节点排在浮层的作者位置之前时，以它为落点。
   */
  readonly placeholders: readonly Comment[]
  /** 本租约独占的无盒壳，承接视觉桥和适配器逻辑所有权。 */
  readonly shell: HTMLElement
  /** 幂等地停止视觉桥、原位归还所有 roots，并删除壳。 */
  release: () => void
}

/** 把收集到的异常抛出：一个原样抛，多个合并成 AggregateError。 */
function throwCollectedErrors(errors: unknown[], message: string): void {
  // 恰好一个异常：原样抛出
  if (errors.length === 1)
    throw errors[0]
  // 多个异常：合并抛出
  if (errors.length > 1)
    throw new AggregateError(errors, message, { cause: errors[0] })
}

/** 主异常加上回滚过程中的异常一并抛出；回滚顺利就只抛主异常。 */
function throwWithRollback(primary: unknown, rollbackErrors: unknown[], message: string): never {
  // 回滚没出错
  if (!rollbackErrors.length)
    throw primary
  throw new AggregateError([primary, ...rollbackErrors], message, { cause: primary })
}

/** 校验租约参数：来源与目标同属一个文档、目标在文档里、至少一个可搬迁根，且根之间互不重叠。 */
function validate(options: PortalLeaseOptions): void {
  const { source, target, roots } = options
  const doc = source.ownerDocument
  // 来源与目标不在同一个文档
  if (target.ownerDocument !== doc)
    throw new Error('[xh] Portal 租约的来源与目标必须属于同一 Document')
  // 目标没有连接到文档里
  if (!target.isConnected)
    throw new Error('[xh] Portal 租约的目标必须连接在来源 Document')
  // 没有可搬迁的根
  if (!roots.length)
    throw new Error('[xh] Portal 租约至少需要一个可搬迁根')

  const seen = new Set<HTMLElement>()
  // 逐个检查可搬迁根
  for (const root of roots) {
    // 根不属于来源所在的文档
    if (root.ownerDocument !== doc)
      throw new Error('[xh] Portal 租约的全部 roots 必须属于来源 Document')
    // 根还没挂到作者结构里，没有位置可以放占位节点
    if (!root.parentNode)
      throw new Error('[xh] Portal 租约的 root 必须先挂入作者结构')
    // 同一个根传了两次
    if (seen.has(root))
      throw new Error('[xh] Portal 租约的 roots 不能重复')
    // 目标落在被搬迁的根里面：搬完目标自己也跟着走了
    if (root === target || root.contains(target))
      throw new Error('[xh] Portal 租约的目标不能位于被搬迁 root 中')
    seen.add(root)
  }
  // 根与根之间也不能有祖先关系，否则搬迁会互相打架
  for (let index = 0; index < roots.length; index++) {
    const root = roots[index]!
    for (let other = index + 1; other < roots.length; other++) {
      const next = roots[other]!
      // 一个包含另一个
      if (root.contains(next) || next.contains(root))
        throw new Error('[xh] Portal 租约的 roots 不能互为祖先')
    }
  }
}

/**
 * 搬迁前记下落在 roots 里的焦点。节点被摘下再插回会失焦（浏览器与 jsdom 皆然），
 * 而物理搬迁只是换个父节点，不该改变文档的焦点：default-open 时焦点域已在首轮渲染前
 * 把焦点放进 content，首轮 portal 一搬就把它丢回 body，非模态浮层不会再拉回来。
 *
 * 放不回去的焦点（元素已藏起来，见 refocus）在搬迁前显式松开。节点被摘下时派不派 blur 各家
 * 不一：Chromium 派、规范的 focus fixup 不派、jsdom 也不派，靠 focusout 上报「焦点离开浮层」
 * 的部件（菜单栏收起后清 roving 锚点）在后两者里会漏掉这一程。显式 blur() 在哪都派出
 * focusout，relatedTarget 为 null，与 Chromium 摘下时派的那一枚同型。
 */
function focusWithin(doc: Document, roots: readonly HTMLElement[]): HTMLElement | null {
  const active = doc.activeElement
  // 焦点不在被搬迁的根里
  if (!isHTMLElement(active) || !roots.some(root => root.contains(active)))
    return null
  // 焦点元素已经藏起来了：松开它，搬迁后也回不去
  if (!isRendered(active)) {
    active.blur()
    return null
  }
  return active
}

/**
 * 搬迁完成后把焦点放回原元素。藏起来的元素在浏览器里 focus() 是空操作，jsdom 却会照聚不误，
 * 还会派出一枚假的 focusin；按渲染判据一并跳过。搬迁前就藏着的已在 focusWithin 松开，
 * 这里挡的是落点那一侧藏着的（归位到已收起的作者结构里）。
 */
function refocus(doc: Document, focused: HTMLElement | null): void {
  // 没有要还的焦点，或元素已不在文档里、焦点已在它身上、或它现在是藏起来的：不用处理
  if (!focused || !focused.isConnected || doc.activeElement === focused || !isRendered(focused))
    return
  focused.focus({ preventScroll: true })
}

/** 把根逐个放回占位节点的位置，返回过程中出现的异常（不抛）。 */
function restoreSlots(doc: Document, slots: readonly PortalSlot[]): unknown[] {
  const errors: unknown[] = []
  const focused = focusWithin(doc, slots.map(slot => slot.root))
  // 逐个根归位，一个出错不影响其他的
  for (const slot of slots) {
    try {
      // 占位节点已被别人移除，没法归位
      if (!slot.placeholder.parentNode)
        throw new Error('[xh] Portal 租约的占位节点已被移除，无法恢复作者结构')
      slot.placeholder.replaceWith(slot.root)
    }
    catch (error) {
      errors.push(error)
    }
  }
  refocus(doc, focused)
  return errors
}

/**
 * 建立一次物理 Portal 租约。
 *
 * Core 负责 placeholder、独占 shell、视觉桥、事务回滚和精确归位；适配器仅通过
 * onShellReady 把框架/组件特有的逻辑所有权接到 shell，不在各端复刻物理搬迁生命周期。
 */
// 先校验参数；然后建一个 display: contents 的壳，壳不参与布局
export function createPortalLease(options: PortalLeaseOptions): PortalLease {
  validate(options)
  const { source, target, roots } = options
  const doc = source.ownerDocument
  const shell = doc.createElement('div')
  shell.dataset.xhPortalShell = ''
  shell.style.display = 'contents'
  const slots: PortalSlot[] = []
  // 逻辑来源当场登记；视觉桥住在浮层按需块里，已经到了当场建（与静态引入时同一时机），没到等它到了再补建
  let disconnectBridge: Cleanup | null = null
  let shellCleanup: Cleanup | null = null
  let released = false

  // 搬迁是一次事务：任何一步失败都按相反顺序回滚到搬迁前
  try {
    // 每个根的原位置放一个占位注释，之后靠它原样归位
    for (const root of roots) {
      const parent = root.parentNode!
      const placeholder = doc.createComment('xh-portal-root')
      parent.insertBefore(placeholder, root)
      slots.push({ root, placeholder })
    }
    // 壳挂进目标；先接视觉桥与适配器的逻辑所有权，再物理搬迁
    target.appendChild(shell)
    disconnectBridge = connectPortalVisualBridge({ source, shell })
    shellCleanup = options.onShellReady?.(shell) ?? null
    const focused = focusWithin(doc, roots)
    // 把根搬进壳里；搬迁前后保住焦点
    for (const slot of slots)
      shell.appendChild(slot.root)
    refocus(doc, focused)
  }
  catch (primary) {
    released = true
    const rollbackErrors: unknown[] = []
    // 回滚：撤视觉桥、把根放回占位、撤适配器的清理、移除壳；回滚本身的错误一并带出
    try {
      disconnectBridge?.()
    }
    catch (error) {
      rollbackErrors.push(error)
    }
    rollbackErrors.push(...restoreSlots(doc, slots))
    try {
      shellCleanup?.()
    }
    catch (error) {
      rollbackErrors.push(error)
    }
    try {
      shell.remove()
    }
    catch (error) {
      rollbackErrors.push(error)
    }
    throwWithRollback(primary, rollbackErrors, '[xh] Portal 租约初始化与回滚同时失败')
  }

  return {
    source,
    target,
    roots: Object.freeze([...roots]),
    placeholders: Object.freeze(slots.map(slot => slot.placeholder)),
    shell,
    // 释放租约：撤桥、根归位、撤清理、移除壳；每一步的错误都收集到最后一起抛
    release() {
      // 重复释放无效
      if (released)
        return
      // 先发布终态：即使某个作者 DOM 或适配器 cleanup 抛错，也不得半释放后被重复执行。
      released = true
      const errors: unknown[] = []
      // 撤视觉桥
      try {
        disconnectBridge?.()
      }
      catch (error) {
        errors.push(error)
      }
      errors.push(...restoreSlots(doc, slots))
      // 撤适配器清理
      try {
        shellCleanup?.()
      }
      catch (error) {
        errors.push(error)
      }
      // 移除壳
      try {
        shell.remove()
      }
      catch (error) {
        errors.push(error)
      }
      throwCollectedErrors(errors, '[xh] Portal 租约释放出现多个异常')
    },
  }
}
