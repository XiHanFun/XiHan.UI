/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { IdGenerator } from './id-generator'
import type { Scope } from './scope'
import type { LayerRegistry } from './structure/layer-registry'
// RuntimeConfig：环境包，由适配器解析后以纯对象传入。
import type { Direction } from './types'
import { isDocument, isShadowRoot, isSSR, isWindow } from './guards'
import { createCounterIdGenerator } from './id-generator'
import { resolveLocale } from './locale'
import { createScope } from './scope'
import { getLayerRegistry } from './structure/layer-registry'
import { ensurePortalRoot } from './structure/portal-root'

export interface RuntimeConfig {
  readonly scope: Scope
  readonly dir: Direction
  readonly locale: string // BCP 47
  readonly idGenerator: IdGenerator
  /** Portal 容器解析器；默认返回 body 末尾的 portal 落点，返回 null 表示用 top layer、不搬运。 */
  readonly portalContainer: () => Element | null
  readonly layerRegistry: LayerRegistry
  /** 滚动根解析器；返回 null 明确表示锁定页面滚动。 */
  readonly scrollRoot: () => HTMLElement | null
}

/** 从 scope 解析出 Document 与 Window，并核对三者互相指向一致；任何一步对不上就抛错。 */
function resolveScopeRealm(scope: Scope): { doc: Document, win: Window & typeof globalThis } {
  let root: Document | ShadowRoot
  let doc: Document
  let win: Window & typeof globalThis
  // scope 的锚点可能还没就绪，取不到时统一转成带原因的错误
  try {
    root = scope.getRootNode()
    doc = scope.getDoc()
    win = scope.getWin()
  }
  catch (cause) {
    throw new Error('[xh] createRuntimeConfig 无法从 scope 解析有效的 Document/Window', { cause })
  }

  // 取到的不是真正的 Document / Window
  if (!isDocument(doc) || !isWindow(win))
    throw new Error('[xh] createRuntimeConfig 无法从 scope 解析有效的 Document/Window')
  const rootDocument = isDocument(root)
    ? root
    : isShadowRoot(root)
      ? root.ownerDocument
      : null
  // 根节点所在的文档、scope 的文档、窗口三者必须是同一套
  if (rootDocument !== doc || doc.defaultView !== win || win.document !== doc)
    throw new Error('[xh] createRuntimeConfig 的 scope root、document 与 window 不一致')
  return { doc, win }
}

/** 默认的 portal 落点：文档 body 下的 portal 根；没有 body 无法创建。 */
function defaultPortalContainer(doc: Document): HTMLElement {
  // 文档还没有 body
  if (!doc.body)
    throw new Error('[xh] createRuntimeConfig 的默认 portalContainer 需要 scope Document.body')
  return ensurePortalRoot(doc)
}

/** 构造 RuntimeConfig；无全局 DOM 时必须显式提供能解析活动 Document/Window 的 Scope。 */
export function createRuntimeConfig(partial: Partial<RuntimeConfig> = {}): RuntimeConfig {
  const idGenerator = partial.idGenerator ?? createCounterIdGenerator()
  const ambientDocument = isSSR() ? undefined : document
  // 既没给 scope，又没有全局 document（如服务端渲染）：无从创建
  if (!partial.scope && !ambientDocument)
    throw new Error('[xh] createRuntimeConfig 在无 DOM 环境必须显式提供 scope')
  const scope = partial.scope ?? createScope(ambientDocument!.body, idGenerator)
  const { doc: scopedDocument } = resolveScopeRealm(scope)
  const layerRegistry = partial.layerRegistry
    ?? getLayerRegistry(scopedDocument)
  // 层注册表必须属于 scope 所在的文档
  if (layerRegistry.ownerDocument !== scopedDocument)
    throw new Error('[xh] createRuntimeConfig 的 layerRegistry 必须属于 scope Document')
  const requestedScrollRoot = partial.scrollRoot
  const scrollRoot = requestedScrollRoot === undefined ? () => null : requestedScrollRoot
  // scrollRoot 缺省返回 null（用文档滚动），给了就必须是函数
  if (typeof scrollRoot !== 'function')
    throw new TypeError('[xh] createRuntimeConfig 的 scrollRoot 必须是函数')

  return {
    scope,
    idGenerator,
    layerRegistry,
    dir: partial.dir ?? 'ltr',
    locale: resolveLocale(partial.locale, scope),
    portalContainer: partial.portalContainer
      ?? (() => defaultPortalContainer(scopedDocument)),
    scrollRoot,
  }
}
