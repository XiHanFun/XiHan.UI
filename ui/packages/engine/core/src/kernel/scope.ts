/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// Scope：宿主 DOM 环境抽象，core 对 document/window 的访问统一经此。
import type { IdGenerator } from './id-generator'
import type { FocusableElement } from './types'
import { isDocument, isElement, isShadowRoot, isWindow } from './guards'

export interface Scope {
  /** 本 scope 的实例级唯一 id，构造时求值一次。 */
  readonly id: string
  getRootNode: () => Document | ShadowRoot
  getDoc: () => Document
  getWin: () => Window & typeof globalThis
  /** 在所属 root 内按 id 查找。 */
  getById: <T extends Element = HTMLElement>(id: string) => T | null
  /** 由 scope.id 派生 part id。 */
  partId: (component: string, part: string) => string
  /** 一次性派生一组 part id 只读表。 */
  ids: <K extends string>(component: string, ...parts: K[]) => Readonly<Record<K, string>>
  /** 递归穿透 shadow root，返回真正被聚焦的元素。 */
  getActiveElement: () => FocusableElement | null
  /** 取计算样式，绑定到本 scope 所在的 window。 */
  getComputedStyle: (el: Element, pseudo?: string) => CSSStyleDeclaration
  /** shadow root 内为 true。 */
  isShadow: () => boolean
}

/** 跨 shadow root 深挖真正聚焦的元素。 */
export function getActiveElementDeep(root: Document | ShadowRoot): FocusableElement | null {
  let active = root.activeElement as FocusableElement | null
  // 焦点元素是带 shadow root 的宿主，且里面还有聚焦元素：继续往里钻
  while (active?.shadowRoot?.activeElement)
    active = active.shadowRoot.activeElement as FocusableElement
  return active
}

/**
 * 创建 scope。静态空锚点保留既有语义，回退到全局 document；节点 getter 用于框架 setup
 * 早于真实 DOM 就位的场景，返回空时明确失败，不借 ambient realm 猜宿主。
 */
export function createScope(node: Element | null | undefined, idGenerator: IdGenerator): Scope
export function createScope(getNode: () => Element | null | undefined, idGenerator: IdGenerator): Scope
/** 创建作用域：source 是固定的锚点元素，或每次现取锚点的函数（锚点晚于作用域才就绪时用）。 */
export function createScope(
  source: Element | null | undefined | (() => Element | null | undefined),
  idGenerator: IdGenerator,
): Scope {
  const id = idGenerator.scopeId()
  const dynamic = typeof source === 'function'

  /** 每次操作只读一次 getter，避免同一次 realm 推导混入两个节点快照。 */
  const readNode = (): Element | null | undefined => {
    // 静态锚点直接用
    if (!dynamic)
      return source as Element | null | undefined
    const node = (source as () => Element | null | undefined)()
    // 动态锚点还没就绪
    if (node == null)
      throw new Error('[xh] Scope 的动态锚点尚未就绪')
    // 锚点必须是元素
    if (!isElement(node))
      throw new TypeError('[xh] Scope 的动态锚点必须返回 Element')
    return node
  }

  // 没有锚点时退到全局 document
  const getAmbientDocument = (): Document => {
    // 全局也没有可用的 document
    if (typeof document === 'undefined' || !isDocument(document))
      throw new Error('[xh] Scope 没有锚点，且宿主未提供有效的全局 Document')
    return document
  }

  // 锚点所在的根：Document 或 ShadowRoot；取不到就用它的 ownerDocument，再不行用全局
  const rootNodeOf = (node: Element | null | undefined): Document | ShadowRoot => {
    const root = node?.getRootNode?.()
    // 根是 Document 或 ShadowRoot 才算数（游离节点的根是它自己）
    if (root && (isDocument(root) || isShadowRoot(root)))
      return root as Document | ShadowRoot
    return node?.ownerDocument ?? getAmbientDocument()
  }

  const getRootNode = (): Document | ShadowRoot => rootNodeOf(readNode())

  // 取锚点所属的 Document
  const getDoc = (): Document => {
    const node = readNode()
    const root = rootNodeOf(node)
    const ownerDocument = node?.ownerDocument
    // 锚点在普通文档树里：它的 ownerDocument 就是答案
    if (ownerDocument && root === ownerDocument)
      return ownerDocument
    // 锚点在 shadow root 里：取 shadow root 所属的文档
    return isDocument(root) ? root : root.ownerDocument
  }

  // 取文档的 Window，文档必须有活动的窗口
  const getWin = (): Window & typeof globalThis => {
    const doc = getDoc()
    const win = doc.defaultView
    // 文档没有活动窗口，或窗口与文档对不上
    if (!isWindow(win) || win.document !== doc)
      throw new Error('[xh] Scope 的 Document 没有活动 Window')
    return win as Window & typeof globalThis
  }

  return {
    id,
    getRootNode,
    getDoc,
    getWin,
    // 走 getElementById 而不是拼选择器：Document 与 ShadowRoot 都实现了它，
    // 既不需要转义，也不依赖 CSS 这个全局（无头 DOM 环境里它常常缺席）。
    getById: <T extends Element = HTMLElement>(elId: string): T | null =>
      getRootNode().getElementById(elId) as T | null,
    partId: (component, part) => idGenerator.partId(component, id, part),
    // 一次生成多个部件的 id
    ids: <K extends string>(component: string, ...parts: K[]) => {
      const out = {} as Record<K, string>
      // 逐个部件派生 id
      for (const part of parts) out[part] = idGenerator.partId(component, id, part)
      return out
    },
    getActiveElement: () => getActiveElementDeep(getRootNode()),
    getComputedStyle: (el, pseudo) => getWin().getComputedStyle(el, pseudo),
    isShadow: () => isShadowRoot(getRootNode()),
  }
}
