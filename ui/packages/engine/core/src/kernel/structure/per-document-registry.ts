/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// per-document 注册表工厂：实例按 Document 隔离。

export interface PerDocumentRegistry<T> {
  /** 取该 document 的实例，不存在则用 factory 创建并缓存。 */
  get: (doc: Document) => T
}

/** 创建一个按 Document 缓存实例的注册表。 */
export function createPerDocumentRegistry<T>(factory: (doc: Document) => T): PerDocumentRegistry<T> {
  const map = new WeakMap<Document, T>()
  return {
    /** 取这个 Document 的实例，第一次访问时用 factory 创建并缓存。 */
    get(doc: Document): T {
      let inst = map.get(doc)
      // 这个文档还没有实例
      if (!inst) {
        inst = factory(doc)
        map.set(doc, inst)
      }
      return inst
    },
  }
}
