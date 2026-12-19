/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按组件的标准结构生成作者没写的部件节点：节点写成作者会写的样子（data-xh-part 与身份属性），
// 带生成标记（值为 structure，与元素别的生成节点分开）、按 key 复用，接线照常经部件发现。
// 出口节点不生成东西：作者在宿主直接子节点上写了对应 slot 的那个节点本身挪到这个位置。

import type { StructureChild, StructureInstanceNode, StructureOutletNode, StructureSlot, StructureTag, StructureTakeoverPosition } from '@xihan-ui/headless'
import type { KeyedChildren } from './generated-nodes'
import { DIAGNOSTIC_CODES, isDev, reportDiagnostic } from '@xihan-ui/core'
import { isStructureInstance, isStructureLiteral, isStructureOutlet } from '@xihan-ui/headless'
import { createGeneratedElement, GEN_ATTR, generatedChildren, reconcile, SVG_NS } from './generated-nodes'

/** 标准结构生成的节点在 data-xh-gen 上写的值。 */
export const STRUCTURE_MARK = 'structure'

/** 宿主里紧跟 root 的组合节点写的标记：与标准结构的生成节点分开，结构同步清宿主那一层的生成节点时不碰它们。 */
const AFTER_ROOT_MARK = 'structure-after-root'

/** 结构标签里属于 SVG 命名空间的图元。 */
const SVG_TAGS: ReadonlySet<string> = new Set(['svg', 'g', 'line', 'path'])

/** 作者在宿主直接子节点上写的 slot 值：单例为插槽名，重复部件为 `名:键`。 */
export function slotAttrOf(slot: StructureSlot): string {
  return slot.key === undefined ? slot.name : `${slot.name}:${slot.key}`
}

/** 每个生成节点上一轮写过哪些身份属性：这一轮没有的要删掉。 */
const writtenAttrs = new WeakMap<Element, readonly string[]>()

/** 写一个属性；值没变不写。 */
function setAttr(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value)
    el.setAttribute(name, value)
}

/** 出口节点取作者内容的地方：按 slot 值找宿主名下的作者节点，挪进结构后登记归属。 */
export interface StructureOutlets {
  /** slot 值对应的作者节点：宿主直接子节点里待挪的，或已经挪进结构、还在原处的。 */
  readonly find: (slot: string) => Element | undefined
  /** 作者节点挪进了结构里的这个父节点。 */
  readonly adopt: (node: Element, parent: Element) => void
}

/**
 * 把一组结构节点按 key 排进父节点：已有的复用、缺的新建、多的移除，作者写的节点不动、排在前面。
 * 节点上逐个写作者会写的身份属性，上一轮写过、这一轮没有的删掉。
 * 带 slot 的节点内容归作者，这里不碰，只把它记进 slots（slot 值 → 节点），由调用方把作者节点搬进去。
 * 出口节点处放作者节点本身（经 outlets 找），没有作者节点的出口跳过。
 */
export function placeStructure(parent: Element, nodes: readonly StructureChild[], keys: KeyedChildren, slots?: Map<string, Element>, outlets?: StructureOutlets): void {
  const doc = parent.ownerDocument
  const generated = nodes.filter((node): node is Exclude<StructureChild, StructureOutletNode> => !isStructureOutlet(node))
  reconcile(parent, generated, keys, node => node.key, (node, reuse) => {
    // 组合节点：交给 placeInstance
    if (isStructureInstance(node))
      return placeInstance(doc, node, reuse)
    // 字面量文本节点：复用不带角色标记的 span，文字变了才写
    if (isStructureLiteral(node)) {
      const el = reuse instanceof HTMLElement && reuse.localName === 'span' && !reuse.hasAttribute('data-xh-part')
        ? reuse
        : createGeneratedElement(doc, 'span', { [GEN_ATTR]: STRUCTURE_MARK })
      if (el.textContent !== node.literal)
        el.textContent = node.literal
      return el
    }
    // 普通部件节点：标签对得上就复用，否则新建；再写上角色名与属性，最后按节点形态放子节点或文本
    const el = reuse !== undefined && reuse.localName === node.tag
      ? reuse
      : createStructureElement(doc, node.tag)
    setAttr(el, 'data-xh-part', node.part)
    const attrs = node.attrs ?? {}
    const names = Object.keys(attrs)
    // 上一轮写过、这一轮不再有的属性删掉
    for (const name of writtenAttrs.get(el) ?? []) {
      if (!(name in attrs))
        el.removeAttribute(name)
    }
    for (const name of names)
      setAttr(el, name, attrs[name]!)
    writtenAttrs.set(el, names)
    // 带 slot 的节点：内容归作者，只记进 slots，由调用方把作者节点搬进来；否则放子节点；再不然写文本
    if (node.slot)
      slots?.set(slotAttrOf(node.slot), el)
    else if (node.children)
      placeStructure(el, node.children, keys, slots, outlets)
    else if (node.text !== undefined && el.textContent !== node.text)
      el.textContent = node.text
    return el
  }, STRUCTURE_MARK)
  // 结构里有出口节点：再把作者节点挪到出口处
  if (outlets && generated.length !== nodes.length)
    placeOutlets(parent, nodes, keys, outlets)
}

/**
 * 把出口处的作者节点挪到结构里该在的位置：紧跟在前一个结构节点之后，排在最前时是父节点的第一个子节点。
 * 已在位的不动：挪动一个已在文档里的节点会让里面的焦点丢掉。
 */
function placeOutlets(parent: Element, nodes: readonly StructureChild[], keys: KeyedChildren, outlets: StructureOutlets): void {
  const placed = keys.get(parent)
  let previous: Element | null = null
  // 按次序走：结构节点记为「前一个」，出口节点的作者节点紧跟在它后面
  for (const node of nodes) {
    if (!isStructureOutlet(node)) {
      // 跟着浮层搬去 portal 落点的节点不在父节点里，不拿它定位
      const el = placed?.get(node.key)
      if (el?.parentElement === parent)
        previous = el
      continue
    }
    const authored = outlets.find(slotAttrOf(node.slot))
    // 作者没给这个出口：跳过
    if (!authored)
      continue
    const anchor = previous ? previous.nextElementSibling : parent.firstElementChild
    // 不在位才挪
    if (authored !== anchor)
      parent.insertBefore(authored, anchor)
    outlets.adopt(authored, parent)
    previous = authored
  }
}

/**
 * 建一个结构节点：SVG 图元按 SVG 命名空间建，挂在 HTML 命名空间下什么都不显示。
 * 结构里组合进来的库内元素还没注册时，开发期告警：它不会升级，那一块是空的。
 */
function createStructureElement(doc: Document, tag: StructureTag | `xh-${string}`): Element {
  // SVG 图元要用 SVG 命名空间建
  if (SVG_TAGS.has(tag)) {
    const svg = doc.createElementNS(SVG_NS, tag)
    svg.setAttribute(GEN_ATTR, STRUCTURE_MARK)
    return svg
  }
  const el = createGeneratedElement(doc, tag, { [GEN_ATTR]: STRUCTURE_MARK })
  // 开发期：结构里用到的库内元素还没注册，告警
  if (tag.startsWith('xh-') && isDev() && typeof customElements !== 'undefined' && !customElements.get(tag)) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.wcUnregisteredElement,
      level: 'warn',
      message: `标准结构生成了 <${tag}>，它还没注册：在宿主元素类的 static dependencies 里声明它，按需注册宿主时会连带注册`,
      node: el,
      detail: { tag },
    })
  }
  return el
}

/** 组合节点上一轮赋过的属性、各事件这一轮的回调，以及已经挂了监听的事件。 */
interface InstanceState {
  props: Readonly<Record<string, unknown>>
  readonly handlers: Map<string, (detail: unknown) => void>
  readonly listening: Set<string>
}

const instanceStates = new WeakMap<Element, InstanceState>()

/** `onValueChange` → `value-change`；不是回调名时为 undefined。 */
function eventOf(key: string): string | undefined {
  return /^on[A-Z]/.test(key) ? key.slice(2).replace(/[A-Z]/g, c => `-${c.toLowerCase()}`).slice(1) : undefined
}

/** 是否是普通对象（原型是 Object.prototype 或 null）。 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object')
    return false
  const proto = Object.getPrototypeOf(value) as unknown
  return proto === Object.prototype || proto === null
}

/** 属性值相等：函数比引用，数组与普通对象逐项比，其余比引用。 */
function sameProp(a: unknown, b: unknown): boolean {
  // 引用相同
  if (Object.is(a, b))
    return true
  // 数组逐项比
  if (Array.isArray(a))
    return Array.isArray(b) && a.length === b.length && a.every((item, index) => sameProp(item, b[index]))
  // 普通对象逐键比
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every(key => key in b && sameProp(a[key], b[key]))
  }
  return false
}

/**
 * 放一个组合节点：生成（或复用）`<xh-${instance}>`，props 里的数据按 property 赋值，与上一轮相等就不写，免得重设数组
 * 打断内层的输入；上一轮有、这一轮没了的设回 undefined。`onXxx` 回调换成 `xxx` 事件的监听，每个事件只挂一个，
 * 监听里调这一轮最新的回调、传事件的 detail，并且不让事件冒出外层宿主。
 */
function placeInstance(doc: Document, node: StructureInstanceNode, reuse: Element | undefined): Element {
  const tag = `xh-${node.instance}` as const
  const el = reuse instanceof HTMLElement && reuse.localName === tag ? reuse : createStructureElement(doc, tag)
  let state = instanceStates.get(el)
  // 第一次放这个元素：建它的 props、处理器与已装监听的记账
  if (!state) {
    state = { props: {}, handlers: new Map(), listening: new Set() }
    instanceStates.set(el, state)
  }
  const target = el as unknown as Record<string, unknown>
  const data: Record<string, unknown> = {}
  const events = new Set<string>()
  // 把 props 分成数据与 onXxx 回调
  for (const [key, value] of Object.entries(node.props ?? {})) {
    const event = eventOf(key)
    // 不是事件：当数据
    if (event === undefined) {
      data[key] = value
      continue
    }
    // 是事件但值不是函数：忽略
    if (typeof value !== 'function')
      continue
    events.add(event)
    state.handlers.set(event, value as (detail: unknown) => void)
    // 每个事件只装一个监听，监听里取最新的回调
    if (!state.listening.has(event)) {
      state.listening.add(event)
      const handlers = state.handlers
      el.addEventListener(event, (e) => {
        const handler = handlers.get(event)
        // 这一轮没有对应回调：不处理
        if (!handler)
          return
        e.stopPropagation()
        handler((e as CustomEvent).detail)
      })
    }
  }
  // 删掉这一轮不再给的回调
  for (const event of [...state.handlers.keys()]) {
    if (!events.has(event))
      state.handlers.delete(event)
  }
  // 上一轮有、这一轮没了的数据设回 undefined
  for (const key of Object.keys(state.props)) {
    if (!(key in data))
      target[key] = undefined
  }
  // 新给的或与上一轮不相等的数据才赋值
  for (const [key, value] of Object.entries(data)) {
    if (!(key in state.props) || !sameProp(state.props[key], value))
      target[key] = value
  }
  state.props = data
  return el
}

/**
 * 宿主名下作者写的部件节点（含 SVG 图元），按部件名归组：跳过生成的节点（连同其中搬进去的作者内容）、
 * 宿主直接子节点里待搬的 slot 节点，以及嵌套库内元素的内部（嵌套元素本身当部件时照算）。
 * external 是跟着浮层搬出宿主的根：作者写的根连同里面的部件照算，生成的根不算。
 */
export function authoredParts(host: Element, external: readonly Element[] = []): Map<string, Element[]> {
  const out = new Map<string, Element[]>()
  // 往下遍历：跳过生成的节点与待搬的 slot 节点；有角色名的记入部件表；嵌套的库内元素不钻进去
  const walk = (parent: Element, top: boolean): void => {
    for (const child of Array.from(parent.children)) {
      if (child.hasAttribute(GEN_ATTR) || (top && child.hasAttribute('slot')))
        continue
      const part = child.getAttribute('data-xh-part')
      if (part) {
        const list = out.get(part)
        if (list)
          list.push(child)
        else
          out.set(part, [child])
      }
      if (!child.localName.startsWith('xh-'))
        walk(child, false)
    }
  }
  walk(host, true)
  // 跟着浮层搬出宿主的根：作者写的算，生成的不算
  for (const root of external) {
    if (root.hasAttribute(GEN_ATTR))
      continue
    const part = root.getAttribute('data-xh-part')
    if (part)
      out.set(part, [...(out.get(part) ?? []), root])
    walk(root, false)
  }
  return out
}

/** 元素的标准结构声明里与生成规则有关的部分。 */
export interface StructureSpec {
  /** 元素自己生成 root 时用的标签，缺省 div。 */
  readonly rootTag?: StructureTag
  /** 组件的 anatomy 没有 root（如菜单）：结构直接生成在宿主里，作者写了任何部件就全归作者。 */
  readonly rootless?: boolean
  /** 作者可以在 root 里单独写、其余仍照常生成的部件及其位置，trailing 的按 root 末尾的先后排列。 */
  readonly takeover?: Readonly<Record<string, StructureTakeoverPosition>>
}

/**
 * 开发期核对：排在末尾的可接管部件必须在 root 子节点的最后、按登记的先后排列；不然作者接管它时，
 * 作者节点与生成节点的先后会和缺省结构不一致，DOM 序与 Tab 序跟着错。经 portal 的部件不受限。
 */
function checkTakeoverOrder(host: Element, nodes: readonly StructureChild[], takeover: ReadonlyMap<string, StructureTakeoverPosition>): void {
  // 没有可接管部件，或不是开发期：不核
  if (takeover.size === 0 || !isDev())
    return
  const order = [...takeover].filter(([, position]) => position === 'trailing').map(([part]) => part)
  let rank = -1
  let last: string | undefined
  // 按次序检查：末尾部件之后又出现普通部件，或末尾部件先后不对，都报错
  for (const node of nodes) {
    const part = isStructureInstance(node) || isStructureLiteral(node) || isStructureOutlet(node) ? undefined : node.part
    const position = part === undefined ? undefined : takeover.get(part)
    // 经 portal 的部件不受限
    if (position === 'portal')
      continue
    const next = position === 'trailing' ? order.indexOf(part!) : -1
    // 末尾部件后面又出现了普通部件，错的是那个末尾部件；末尾部件之间先后不对，错的是排到前面的这一个
    const misplaced = position === undefined ? (rank >= 0 ? last : undefined) : (next < rank ? part : undefined)
    // 发现错位：报 error 并停止检查
    if (misplaced !== undefined) {
      reportDiagnostic({
        code: DIAGNOSTIC_CODES.wcStructureTakeoverOrder,
        level: 'error',
        message: `标准结构里可接管的部件 ${misplaced} 没有排在 root 末尾、或没按登记的先后排列`,
        part: misplaced,
        node: host,
        detail: { tag: host.localName, order },
      })
      return
    }
    // 记下最近的末尾部件及其登记序
    if (position === 'trailing') {
      rank = next
      last = part
    }
  }
}

/** 作者接管了末尾部件时，把末尾那一段按登记的先后排好：接管的用作者节点，其余用生成节点；已在位的不动。 */
function placeTrailing(root: Element, takeover: ReadonlyMap<string, StructureTakeoverPosition>, taken: ReadonlySet<string>, authored: ReadonlyMap<string, Element[]>): void {
  const tail: Element[] = []
  // 按登记序收集末尾那一段：接管的取作者节点，其余取生成节点
  for (const [part, position] of takeover) {
    if (position !== 'trailing')
      continue
    if (taken.has(part))
      tail.push(...(authored.get(part) ?? []).filter(node => node.parentElement === root))
    else
      tail.push(...generatedChildren(root, STRUCTURE_MARK).filter(node => node.getAttribute('data-xh-part') === part))
  }
  const children = Array.from(root.children)
  const start = children.length - tail.length
  // 末尾已经按序排好就不动，否则整段重新追加到 root 末尾
  if (!tail.every((node, index) => children[start + index] === node)) {
    for (const node of tail)
      root.append(node)
  }
}

/**
 * 委派给内嵌组件的部件，在那个组件的绑定还没到时拆掉：节点换成它自己的子节点。委派部件要等内嵌组件接线，
 * 提前铺出来的是接不上线的空壳——开发期报 wc.unknown-part，等更新落定的调用方也拿到半成品。
 * Vue / React 那几个异步部件加载完之前同样什么都不渲；这里宿主自己的部件（选择器的列表本体）照样留着。
 */
export function unwrapDelegated(nodes: readonly StructureChild[], component: string): StructureChild[] {
  return nodes.flatMap((node): StructureChild[] => {
    // 出口、字面量与组合节点原样保留
    if (isStructureInstance(node) || isStructureLiteral(node) || isStructureOutlet(node))
      return [node]
    const children = node.children ? unwrapDelegated(node.children, component) : undefined
    // 属于被委派组件的部件：拆成它自己的子节点
    if (node.component === component)
      return children ?? []
    return [children ? { ...node, children } : node]
  })
}

/**
 * 宿主里紧跟 root 的组合节点：表格数据驱动模式的分页（root 是 grid 系角色，分页只能是它的兄弟）。
 * 按 key 复用、按 property 赋值，与结构里的组合节点同一套规则；没有 root 或列表为空时撤掉。
 * 只在不在位时挪动：挪动一个已在文档里的节点会让里面的焦点丢掉。
 */
export function placeAfterRoot(host: Element, root: Element | null, nodes: readonly StructureInstanceNode[], keys: KeyedChildren): void {
  const doc = host.ownerDocument
  reconcile(host, root ? nodes : [], keys, node => node.key, (node, reuse) => {
    const el = placeInstance(doc, node, reuse)
    el.setAttribute(GEN_ATTR, AFTER_ROOT_MARK)
    return el
  }, AFTER_ROOT_MARK)
  // 没有 root：撤掉后返回
  if (!root)
    return
  let anchor: Element = root
  // 依次排在 root 之后，已在位的不动
  for (const el of generatedChildren(host, AFTER_ROOT_MARK)) {
    if (anchor.nextElementSibling !== el)
      anchor.after(el)
    anchor = el
  }
}

/** 一台宿主的生成状态：按 key 复用的节点表，以及搬进结构里的作者节点 → 它所在的部件。 */
export interface StructureState {
  readonly keys: KeyedChildren
  readonly adopted: Map<Element, Element>
}

/** 建结构同步的记账：生成节点的 key 表，以及搬进结构的作者节点（节点 → 目标部件）。 */
export function createStructureState(): StructureState {
  return { keys: new WeakMap(), adopted: new Map() }
}

/** 上一轮由元素按标准结构铺部件的宿主。 */
const generatedHosts = new WeakSet<Element>()

/**
 * 宿主的部件此刻是不是由元素按标准结构铺的（作者没写部件，或只写了 root 与可接管部件）。
 * 这时部件随数据增减：数据还没到、或本来就是空的，少几个必需部件不是作者漏写。
 */
export function isStructureGenerated(host: Element): boolean {
  return generatedHosts.has(host)
}

/** 作者有没有给这个插槽（slot 属性值）写内容：宿主直接子节点里待搬的，或已经搬进结构、还在原处的。 */
export function hasSlotContent(host: Element, state: StructureState, slot: string): boolean {
  // 宿主直接子节点里待搬的
  for (const child of Array.from(host.children)) {
    if (child.getAttribute('slot') === slot && !child.hasAttribute(GEN_ATTR))
      return true
  }
  // 或已搬进结构、还在原处的
  for (const [node, target] of state.adopted) {
    if (node.parentElement === target && node.getAttribute('slot') === slot)
      return true
  }
  return false
}

/**
 * 按规则同步宿主的标准结构：
 * 1. 作者没写部件（或只写了 root）时生成：没写 root 连 root 一起生成，写了就生成在它里面；没有 root 的组件直接生成在宿主里；
 * 2. 作者在 root 里写了可接管部件时，结构不再铺这些部件（build 收到它们的名字），其余照常生成；
 *    排在末尾的可接管部件按登记的先后放回 root 的末尾，作者节点与生成节点交错时次序照缺省结构；
 * 3. 作者写了别的部件，或没写 root 就写了可接管部件，就由作者全写，撤掉生成过的节点；
 * 4. 宿主直接子节点里写了 slot 的作者节点搬进结构里对应的部件，对着出口的那个节点本身挪到出口处；部件没了时搬回宿主。
 * build 返回 undefined（状态还算不出）时这一轮不动。挪动节点前后焦点所在的节点不变。
 * external 是跟着浮层搬出宿主的根：作者写的部件搬进 portal 落点后照样算作者写的，不因宿主里空了就生成一套。
 */
export function syncStructure(
  host: HTMLElement,
  spec: StructureSpec,
  build: (taken: ReadonlySet<string>) => readonly StructureChild[] | undefined,
  state: StructureState,
  external: readonly Element[] = [],
): void {
  const doc = host.ownerDocument
  const active = doc.activeElement
  const authored = authoredParts(host, external)
  const root = authored.get('root')?.[0]
  const takeover = new Map(Object.entries(spec.takeover ?? {}))
  const taken = new Set<string>()
  let owned = false
  // 分拣作者写的部件：可接管的且都写在 root 里的记为「接管」，其余说明作者全写
  for (const [part, nodes] of authored) {
    if (part === 'root')
      continue
    if (root && takeover.has(part) && nodes.every(node => root.contains(node)))
      taken.add(part)
    else
      owned = true
  }

  const slots = new Map<string, Element>()
  const outlets: StructureOutlets = {
    // 找 slot 对应的作者节点：宿主直接子节点里待搬的，或已搬进结构的
    find: (slot) => {
      for (const child of Array.from(host.children)) {
        if (child.getAttribute('slot') === slot && !child.hasAttribute(GEN_ATTR))
          return child
      }
      for (const [node, target] of state.adopted) {
        if (node.getAttribute('slot') === slot && node.parentElement === target)
          return node
      }
      return undefined
    },
    adopt: (node, parent) => {
      state.adopted.set(node, parent)
    },
  }
  // 作者全写：撤掉生成过的节点
  if (owned) {
    generatedHosts.delete(host)
    placeStructure(host, [], state.keys)
    // root 里生成的也一并撤掉
    if (root)
      placeStructure(root, [], state.keys)
  }
  else {
    const nodes = build(taken)
    // build 算不出（状态还没到）：这一轮不动
    if (!nodes)
      return
    generatedHosts.add(host)
    checkTakeoverOrder(host, nodes, takeover)
    // 没有 root 的组件：直接生成在宿主里
    if (spec.rootless) {
      placeStructure(host, nodes, state.keys, slots, outlets)
    }
    else if (root) {
      placeStructure(host, [], state.keys)
      placeStructure(root, nodes, state.keys, slots, outlets)
      // 作者接管了末尾部件：把末尾一段按登记的先后放回
      if (taken.size > 0)
        placeTrailing(root, takeover, taken, authored)
    }
    else {
      placeStructure(host, [{ key: 'root', part: 'root', tag: spec.rootTag ?? 'div', children: nodes }], state.keys, slots, outlets)
    }
  }

  // 部件随结构被摘掉时，里面的作者节点跟着离场：放回宿主，等下一个同名部件出现再搬；作者自己挪走的不管。
  // 部件跟着浮层搬进 portal 落点时仍在文档里，不算摘掉。
  // 同一插槽这一轮另有落点时当场挪过去；没有时排到微任务里再放回宿主：列表动效在删行那一刻入队的观察器回调
  // 先克隆离场的行，替身里还带着作者内容
  for (const [node, target] of state.adopted) {
    // 作者节点已不在原部件里（自己挪走了）：不再管
    if (node.parentElement !== target) {
      state.adopted.delete(node)
    }
    else if (!target.isConnected) {
      state.adopted.delete(node)
      const name = node.getAttribute('slot')
      // 同一插槽这一轮另有落点：当场挪过去
      if (name !== null && slots.has(name)) {
        host.append(node)
      }
      else {
        queueMicrotask(() => {
          // 排到微任务里再放回宿主：仍在原处且部件已不在文档时才放
          if (node.parentElement === target && !target.isConnected)
            host.append(node)
        })
      }
    }
  }
  for (const child of Array.from(host.children)) {
    const name = child.getAttribute('slot')
    // 没有 slot 或是生成节点：跳过
    if (name === null || child.hasAttribute(GEN_ATTR))
      continue
    const target = slots.get(name)
    // 没有对应部件：留在宿主里
    if (!target)
      continue
    target.append(child)
    state.adopted.set(child, target)
  }

  // 搬动节点后焦点丢了：把焦点还给原来的节点（不滚动）
  if (active instanceof HTMLElement && active !== doc.activeElement && active.isConnected)
    active.focus({ preventScroll: true })
}
