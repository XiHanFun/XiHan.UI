/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  AttributeConverter,
  PropertyDeclaration,
  PropertyDeclarations,
  PropertyValues,
  ReactiveController,
  ReactiveControllerHost,
} from './types'

// 定稿过的类，键是构造器本身；子类各登记一次。
const finalizedClasses = new WeakSet<object>()
// 每个类的：属性名 → 字段名。
const attributeMaps = new WeakMap<object, Map<string, string>>()
// 每个原型上由 createProperty 装过访问器的字段名。
const installedAccessors = new WeakMap<object, Set<string>>()
// 声明里实现了的键，其余一律抛。
const SUPPORTED_DECLARATION_KEYS = new Set(['attribute', 'converter', 'type'])

/** 按声明的 type 解读属性字符串。 */
function defaultFromAttribute(value: string | null, type?: unknown): unknown {
  // 按声明的 type 解读属性字符串：布尔看属性在不在，数字转数，对象与数组按 JSON 解析（解析失败当 null），其余原样
  switch (type) {
    case Boolean:
      return value !== null
    case Number:
      return value === null ? null : Number(value)
    case Object:
    case Array:
      // 对象与数组按 JSON 解析，失败当 null
      try {
        return JSON.parse(value!) as unknown
      }
      catch {
        return null
      }
    default:
      return value
  }
}

/** 取声明的属性读法：自定义转换函数优先，其次转换器的 fromAttribute，最后按 type 的默认读法 */
function fromAttributeOf(options: PropertyDeclaration): (value: string | null, type?: unknown) => unknown {
  const converter = options.converter as AttributeConverter | undefined
  // 转换器本身就是函数：直接用
  if (typeof converter === 'function')
    return converter
  return converter?.fromAttribute ?? defaultFromAttribute
}

/** 判等：Object.is 同值不排更新（NaN 与 NaN 同值，+0 与 -0 不同值）。声明里不接受自定义 hasChanged。 */
function valueChanged(value: unknown, old: unknown): boolean {
  return !Object.is(value, old)
}

/** 让本类持有自己的 elementProperties。未定稿时顺原型链读到的是父类那一个 Map 实例，直接写会污染父类并泄漏给兄弟子类。 */
function prepareOwnProperties(ctor: typeof XhReactiveElement): void {
  // 本类已有自己的 elementProperties：不用再复制
  if (Object.hasOwn(ctor, 'elementProperties'))
    return
  const superCtor = Object.getPrototypeOf(ctor) as typeof XhReactiveElement
  ctor.elementProperties = new Map(superCtor.elementProperties)
}

/** 声明键只认 attribute / converter / type，其余当场抛（Lit 的那几个键在这里不生效，不能静默吞）。 */
function assertSupportedDeclaration(ctor: typeof XhReactiveElement, name: string, options: PropertyDeclaration): void {
  // 声明键只认 attribute / converter / type，其余抛错
  for (const key of Reflect.ownKeys(options)) {
    if (typeof key === 'string' && SUPPORTED_DECLARATION_KEYS.has(key))
      continue
    throw new TypeError(
      `[xh] ${ctor.name}.properties.${name}: 不支持的声明键 ${String(key)}。`
      + `本运行时只实现 attribute / converter / type：不回写属性（无 reflect）、判等固定 Object.is（无 hasChanged）、声明必装访问器（无 noAccessor / state）。`,
    )
  }
}

/** 原型上已有同名成员时抛错：安装访问器会把它整块覆盖，此后作者写的 get/set 或方法永不被调用。 */
function assertPrototypeFree(ctor: typeof XhReactiveElement, name: string): void {
  // 这个访问器是本运行时自己装的：不用再核
  if (installedAccessors.get(ctor.prototype)?.has(name))
    return
  const existing = Object.getOwnPropertyDescriptor(ctor.prototype, name)
  // 原型上没有同名成员：可以安装访问器
  if (existing === undefined)
    return
  const kind = existing.get !== undefined || existing.set !== undefined ? 'get/set 访问器' : '成员'
  throw new TypeError(
    `[xh] ${ctor.name}.prototype.${name} 已有 ${kind}，响应式属性会把它整块盖掉。`
    + `本运行时不做 Lit 那样的包装：请给字段改名，或删掉 ${ctor.name}.properties.${name} 这条声明。`,
  )
}

/** 原型链上（查到 stop 为止，不含 stop）离实例最近的同名成员是带 set 的访问器。 */
function hasInheritedSetter(instance: object, name: string, stop: object): boolean {
  // 沿原型链往上找最近的同名成员，到 stop 为止
  for (let proto = Object.getPrototypeOf(instance) as object | null; proto !== null && proto !== stop; proto = Object.getPrototypeOf(proto) as object | null) {
    const descriptor = Object.getOwnPropertyDescriptor(proto, name)
    // 找到了就看它是否带 set
    if (descriptor !== undefined)
      return descriptor.set !== undefined
  }
  return false
}

/** 该字段观察哪个属性；undefined 表示不观察。 */
function attributeNameFor(name: string, options: PropertyDeclaration): string | undefined {
  const { attribute } = options
  // 声明 attribute 为 false：不观察属性
  if (attribute === false)
    return undefined
  return typeof attribute === 'string' ? attribute : name.toLowerCase()
}

/**
 * 无 DOM 时的基座替身。类定义式在模块求值那一刻就会取 HTMLElement，
 * 而任何 meta-framework 都会在 Node 里把入口模块求值一次。
 * 元素在没有 customElements 的环境里本就不会被注册，替身只需让定义式成立。
 */
const HostBase: typeof HTMLElement
  = typeof HTMLElement === 'undefined'
    ? (class {} as unknown as typeof HTMLElement)
    : HTMLElement

/**
 * 响应式自定义元素基类：属性 → 字段的单向转换、批量异步更新、控制器生命周期。
 * 不做 shadow DOM、不做样式、不做模板渲染、不回写属性。
 */
export class XhReactiveElement extends HostBase implements ReactiveControllerHost {
  /** 子类以 `static properties = { 字段名: 选项 }` 声明响应式属性。 */
  static properties: PropertyDeclarations = {}

  /** 定稿后的全部声明，含从父类继承来的。 */
  static elementProperties: Map<string, PropertyDeclaration> = new Map()

  /** 浏览器在 customElements.define() 时读它，属性声明就在这一刻定稿。本基类自身返回 []（Lit 那边是 undefined）。 */
  static get observedAttributes(): string[] {
    this.finalize()
    const attrs = attributeMaps.get(this)
    return attrs === undefined ? [] : [...attrs.keys()]
  }

  /** 合并父类声明并逐条建访问器。递归到本基类为止（它已预先登记为定稿）；中途抛错时不登记，下次读还抛同一条。 */
  protected static finalize(): void {
    // 已经定稿：不重复
    if (finalizedClasses.has(this))
      return
    const superCtor = Object.getPrototypeOf(this) as typeof XhReactiveElement
    superCtor.finalize()
    prepareOwnProperties(this)
    // 本类自己写了 properties：逐条建访问器
    if (Object.hasOwn(this, 'properties')) {
      const declarations = this.properties
      const symbols = Object.getOwnPropertySymbols(declarations)
      // symbol 键映射不出属性名：直接报错
      if (symbols.length > 0) {
        throw new TypeError(
          `[xh] ${this.name}.properties 含 symbol 键 ${String(symbols[0])}：只支持字符串键（symbol 键映射不出属性名）。`,
        )
      }
      // 逐条声明字段并装访问器
      for (const name of Object.getOwnPropertyNames(declarations))
        this.createProperty(name, declarations[name] ?? {})
    }
    // 声明全部并完再算属性映射：子类给同名字段改了属性名时，基类那个旧属性名要随之作废。
    const attributes = new Map<string, string>()
    // 重算属性名到字段名的映射；声明了 attribute: false 的不进表
    for (const [name, options] of this.elementProperties) {
      const attribute = attributeNameFor(name, options)
      if (attribute !== undefined)
        attributes.set(attribute, name)
    }
    attributeMaps.set(this, attributes)
    finalizedClasses.add(this)
  }

  /** 登记一条声明，并在原型上装一个"写入即排更新"的访问器。 */
  protected static createProperty(name: string, options: PropertyDeclaration): void {
    prepareOwnProperties(this)
    assertSupportedDeclaration(this, name, options)
    assertPrototypeFree(this, name)
    this.elementProperties.set(name, options)
    const key = Symbol(name)
    Object.defineProperty(this.prototype, name, {
      configurable: true,
      enumerable: true,
      // 读：取私有键里存的值
      get(this: Record<symbol, unknown>): unknown {
        return this[key]
      },
      // 写：存值并带着旧值排一轮更新，同值会被过滤
      set(this: Record<symbol, unknown> & XhReactiveElement, value: unknown) {
        const old = this[key]
        this[key] = value
        this.requestUpdate(name, old)
      },
    })
    const installed = installedAccessors.get(this.prototype) ?? new Set<string>()
    installed.add(name)
    installedAccessors.set(this.prototype, installed)
  }

  /** createRenderRoot() 的产物。 */
  renderRoot!: HTMLElement | DocumentFragment

  private readonly controllers = new Set<ReactiveController>()
  private changedProperties: PropertyValues = new Map()
  private pendingUpdate = false
  private hasUpdated = false
  /** 升级前就写在实例上的值，首次连接时补写回去。 */
  private instanceProperties: Map<string, unknown> | undefined
  private updatePromise!: Promise<boolean>
  private startUpdating!: (value: boolean) => void

  constructor() {
    super()
    // 首轮更新等这个闸口，connectedCallback 才放行。
    this.updatePromise = new Promise<boolean>((resolve) => {
      this.startUpdating = resolve
    })
    this.saveInstanceProperties()
    this.requestUpdate()
  }

  /**
   * 元素尚未 upgrade 时被赋的值会作为实例自有属性遮住原型访问器，先取下保存：先取声明过的字段，
   * 再按赋值次序取子类手写的带 set 的访问器（原型链查到本基类为止）。
   */
  private saveInstanceProperties(): void {
    const self = this as unknown as Record<string, unknown>
    // 取下并暂存：先清自有属性，让原型上的访问器重新生效
    const save = (name: string): void => {
      this.instanceProperties ??= new Map()
      this.instanceProperties.set(name, self[name])
      delete self[name]
    }
    // 声明过的字段：升级前被赋过值（自有属性）就取下
    for (const name of (this.constructor as typeof XhReactiveElement).elementProperties.keys()) {
      if (Object.hasOwn(this, name))
        save(name)
    }
    // 子类手写的带 set 的访问器：同样取下
    for (const name of Object.getOwnPropertyNames(this)) {
      if (hasInheritedSetter(this, name, XhReactiveElement.prototype))
        save(name)
    }
  }

  /** 渲染根，默认就是元素自己（Light DOM）。 */
  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return this
  }

  /** 登记控制器；已连接的当场补一次 hostConnected。 */
  addController(controller: ReactiveController): void {
    this.controllers.add(controller)
    // 已经连上了就当场补一次 hostConnected（控制器常在字段初始化里注册，那时 connected 已过）。
    if (this.renderRoot !== undefined && this.isConnected)
      controller.hostConnected?.()
  }

  /** 注销控制器。 */
  removeController(controller: ReactiveController): void {
    this.controllers.delete(controller)
  }

  /**
   * 把升级前取下的值写回访问器。放在控制器的 hostConnected 之前：状态机在那里就按 props 建起来，
   * 等首轮更新再补，模板克隆出来、升级前就赋好的 defaultValue 之类会被错过。
   */
  private restoreInstanceProperties(): void {
    const saved = this.instanceProperties
    // 没有暂存的值：不处理
    if (saved === undefined)
      return
    this.instanceProperties = undefined
    const self = this as unknown as Record<string, unknown>
    // 把暂存的值按取下时的次序写回
    for (const [name, value] of saved) self[name] = value
  }

  /** 连接：建渲染根，写回升级前暂存的值，启动更新，再通知各控制器 hostConnected。 */
  connectedCallback(): void {
    this.renderRoot ??= this.createRenderRoot()
    this.restoreInstanceProperties()
    this.startUpdating(true)
    for (const controller of this.controllers) controller.hostConnected?.()
  }

  /** 断开：通知各控制器 hostDisconnected。 */
  disconnectedCallback(): void {
    for (const controller of this.controllers) controller.hostDisconnected?.()
  }

  /** 属性变化转成字段值；单向，不回写属性。 */
  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    const ctor = this.constructor as typeof XhReactiveElement
    const property = attributeMaps.get(ctor)?.get(name)
    // 不是被观察的属性：忽略
    if (property === undefined)
      return
    const options = ctor.elementProperties.get(property) ?? {}
    const self = this as unknown as Record<string, unknown>
    self[property] = fromAttributeOf(options)(value, options.type)
  }

  /**
   * 排一轮更新。带 name 时先按判等过滤，同值直接返回。
   * 一拍内调多次只排一轮。
   */
  requestUpdate(name?: PropertyKey, oldValue?: unknown): void {
    // 带 name：同值直接返回，首次变化才记旧值
    if (name !== undefined) {
      const value = (this as unknown as Record<PropertyKey, unknown>)[name]
      // 值没有变化：不排更新
      if (!valueChanged(value, oldValue))
        return
      // 首轮更新跑完之前，changedProperties 里的旧值一律记 undefined。
      if (!this.changedProperties.has(name))
        this.changedProperties.set(name, this.hasUpdated ? oldValue : undefined)
    }
    // 还没有排队的更新才排一轮：一拍内多次调用只排一次
    if (!this.pendingUpdate)
      this.updatePromise = this.enqueueUpdate()
  }

  /**
   * 本轮更新落定后 resolve；值为 false 表示更新过程中又排了新一轮（要等的是新的 updateComplete）。
   * 元素连上之前永不 resolve。
   */
  get updateComplete(): Promise<boolean> {
    return this.updatePromise
  }

  /** 排队更新：先等上一轮完成，再执行本轮。 */
  private async enqueueUpdate(): Promise<boolean> {
    this.pendingUpdate = true
    // 等上一轮；上一轮失败不拖住这一轮，也不吞掉
    try {
      await this.updatePromise
    }
    catch (error) {
      // 上一轮的失败不拖住这一轮，但也不吞掉，抛成未处理拒绝。
      void Promise.reject(error)
    }
    this.performUpdate()
    return !this.pendingUpdate
  }

  /** 执行一轮更新：控制器先 hostUpdate，再调 update；出错也要收尾后重新抛。 */
  private performUpdate(): void {
    // 没有待处理的更新：不做
    if (!this.pendingUpdate)
      return
    const changed = this.changedProperties
    try {
      for (const controller of this.controllers) controller.hostUpdate?.()
      this.update(changed)
    }
    catch (error) {
      this.markUpdated()
      throw error
    }
    // 通知各控制器本轮更新已完成
    for (const controller of this.controllers) controller.hostUpdated?.()
    // 首轮更新完成：打上标记并调 firstUpdated
    if (!this.hasUpdated) {
      this.hasUpdated = true
      this.firstUpdated(changed)
    }
    this.updated(changed)
  }

  /** 收尾：清掉待处理的变更记录与排队标记。 */
  private markUpdated(): void {
    this.changedProperties = new Map()
    this.pendingUpdate = false
  }

  /** 更新主体。子类覆盖时必须调 super.update()，否则这轮永远结不掉。 */
  protected update(_changed: PropertyValues): void {
    this.markUpdated()
  }

  /** 首轮更新后调一次。 */
  protected firstUpdated(_changed: PropertyValues): void {}

  /** 每轮更新后调。 */
  protected updated(_changed: PropertyValues): void {}
}

// 递归定稿的终点：本基类自己没有属性声明。
finalizedClasses.add(XhReactiveElement)
attributeMaps.set(XhReactiveElement, new Map())
