/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 类型守卫与环境探测。

export function isSSR(): boolean {
  return typeof document === 'undefined' || typeof window === 'undefined'
}

/** 是不是非 null 的对象。 */
function isObject(v: unknown): v is object {
  return typeof v === 'object' && v !== null
}

type DomRealm = Partial<Pick<typeof globalThis, 'Node' | 'ShadowRoot' | 'HTMLElement'>>

/**
 * 从值能到达的 Document/Window 取得其所属 realm。
 * 这里只用于寻找原生 Web IDL getter；最终身份仍由 getter 的品牌检查决定。
 */
function ownerRealm(v: object): DomRealm | null {
  // 读属性可能抛（如跨域 window）：当作取不到
  try {
    const candidate = v as {
      readonly defaultView?: DomRealm | null
      readonly document?: object & { readonly defaultView?: DomRealm | null }
      readonly ownerDocument?: { readonly defaultView?: DomRealm | null }
    }
    const doc = candidate.ownerDocument
      ?? (candidate.defaultView ? v : candidate.document)
    const view = (doc as { readonly defaultView?: DomRealm | null } | undefined)?.defaultView ?? null
    // 找不到文档或窗口：取不到所属 realm
    if (!doc || !view)
      return null
    const linked = view as DomRealm & { readonly document?: unknown, readonly window?: unknown }
    return linked.window === view && linked.document === doc ? view : null
  }
  catch {
    return null
  }
}

/** 取某个 DOM 构造函数原型上的原生 getter（如 Node.prototype.nodeType）；先用全局，全局没有再用值所属 realm 的。 */
function nativeGetter(
  v: object,
  constructorName: keyof DomRealm,
  property: string,
): ((this: unknown) => unknown) | null {
  let constructor: unknown
  // 全局可能是受限代理，读构造函数可能抛
  try {
    constructor = globalThis[constructorName]
  }
  catch {
    // globalThis 也可能由受限宿主代理提供；下方尝试节点所属 realm。
  }
  // 全局里没有：试值所属的那个 realm（如 iframe）
  if (typeof constructor !== 'function')
    constructor = ownerRealm(v)?.[constructorName]
  // 两处都没有：没法做品牌检查
  if (typeof constructor !== 'function')
    return null
  // 取原型上的 getter 也可能抛
  try {
    return Object.getOwnPropertyDescriptor(constructor.prototype, property)?.get ?? null
  }
  catch {
    return null
  }
}

/** 用原生 Web IDL getter 做品牌检查；跨 realm 可用，伪造字段与原型对象会抛。 */
function nativeNodeType(v: unknown): number | null {
  // 不是对象，肯定不是节点
  if (!isObject(v))
    return null

  const getter = nativeGetter(v, 'Node', 'nodeType')
  // 取不到原生 getter
  if (!getter)
    return null
  // 对非节点调用原生 getter 会抛，借此识别伪造的对象
  try {
    return getter.call(v) as number
  }
  catch {
    return null
  }
}

/** 是不是 Document：nodeType 为 9。 */
export function isDocument(v: unknown): v is Document {
  return nativeNodeType(v) === 9
}

/** 是不是 Window：window 指向自己，且它的 document 的 defaultView 又指回它。 */
export function isWindow(v: unknown): v is Window {
  // 不是对象
  if (!isObject(v))
    return false
  // 读属性可能抛：当作不是
  try {
    const candidate = v as Window
    return candidate.window === v
      && isDocument(candidate.document)
      && candidate.document.defaultView === v
  }
  catch {
    return false
  }
}

/** 是不是 ShadowRoot：nodeType 为 11，且有指向元素的 host。 */
export function isShadowRoot(v: unknown): v is ShadowRoot {
  // nodeType 不是 11，或不是对象
  if (nativeNodeType(v) !== 11 || !isObject(v))
    return false
  // 取 host 的原生 getter，host 必须是元素
  try {
    const getter = nativeGetter(v, 'ShadowRoot', 'host')
    return getter ? isElement(getter.call(v)) : false
  }
  catch {
    return false
  }
}

/** 是不是 HTMLElement：nodeType 为 1，且原生 dataset getter 能取到值（SVG 等元素没有）。 */
export function isHTMLElement(v: unknown): v is HTMLElement {
  // nodeType 不是 1，或不是对象
  if (nativeNodeType(v) !== 1 || !isObject(v))
    return false
  // 读 dataset 的原生 getter，能取到值才是 HTMLElement
  try {
    const getter = nativeGetter(v, 'HTMLElement', 'dataset')
    return getter ? getter.call(v) != null : false
  }
  catch {
    return false
  }
}

/** 是不是 Element：nodeType 为 1。 */
export function isElement(v: unknown): v is Element {
  return nativeNodeType(v) === 1
}

/** node 是否包含 target（不跨 shadow 边界）。 */
export function contains(node: Node | null | undefined, target: Node | null | undefined): boolean {
  // 任一方为空都不包含
  if (!node || !target)
    return false
  return node === target || node.contains(target)
}

/** 是不是函数。 */
export function isFunction(v: unknown): v is (...args: never[]) => unknown {
  return typeof v === 'function'
}
