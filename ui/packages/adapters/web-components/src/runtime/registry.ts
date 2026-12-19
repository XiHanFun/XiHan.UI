/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 自定义元素注册表：幂等注册，重复标签或版本冲突时抛错，无 DOM 环境跳过。
const REGISTRY_KEY = '__XIHAN_UI_WC__'

interface Entry {
  version: string
  ctor: CustomElementConstructor
}

/** 取登记表：挂在 globalThis 上，同一页面里的多份模块副本共用。 */
function registry(): Map<string, Entry> {
  const g = globalThis as Record<string, unknown>
  return (g[REGISTRY_KEY] ??= new Map<string, Entry>()) as Map<string, Entry>
}

/** 注册元素并登记版本：同标签同版本重复注册直接忽略，不同版本或被别人占用就抛错。 */
export function defineElement(tag: string, ctor: CustomElementConstructor, version: string): void {
  // 无 customElements 的环境静默跳过。
  if (typeof customElements === 'undefined')
    return
  const reg = registry()
  const prev = reg.get(tag)
  // 登记过：同版本忽略，不同版本拒绝
  if (prev) {
    if (prev.version === version)
      return
    throw new Error(`[xh] ${tag} 已注册版本 ${prev.version}，拒绝以 ${version} 重复注册`)
  }
  // 登记表里没有但标签已被占用：说明是非本库的代码注册的
  if (customElements.get(tag))
    throw new Error(`[xh] 标签 ${tag} 已被非 XiHan.UI 代码占用`)
  reg.set(tag, { version, ctor })
  customElements.define(tag, ctor)
}
