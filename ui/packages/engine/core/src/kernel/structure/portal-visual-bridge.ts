/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// Portal 视觉桥：把逻辑来源所处的视觉环境投影到该 Portal 实例独占的壳上。
//
// 壳上承接两样东西，都取「来源 composed 祖先链上最近的显式声明」：
// - 八个视觉 DOM 轴（主题、品牌、密度、对比度、动效、透明度、材质、方向）；
// - CSS 自定义属性里，壳自己解析不出来、且属于「来源视觉环境」的那部分：
//   作者自定义属性（不以 --xh- 开头）照投；--xh- 命名空间只投根上有声明的名字——令牌层把
//   全部令牌声明在 :where(:root) 上，作者按三种粒度在 :root 写的组件槽覆盖也在根上；
//   皮肤写在组件 / 家族元素上的公开槽（--xh-<组件>-*、--xh-collection-* 等）、私有槽
//   --xh-_* 与 [data-tone] 上的 --xh-tone-* 根上没有，它们是组件内部级联，不跨 Portal。
//   否则斑马行改写的 --xh-collection-bg-rest 会顺着行内的触发器一路继承进菜单项。
//
// 语气 data-tone 不带：语气是组件自己的属性，不是来源所处的环境。浮层要用语气的组件
// （Select、Menu、Tooltip 等）由连接层把自己的 tone 写到定位层或内容部件上；没写的落回缺省，
// 不接触发器外层容器的语气（tone.css 的语气边界把浮层壳也算在内）。
//
// 「壳自己解析不出来」由两层判据收窄，见 portal-visual-index：只由文档根或桥复制过去的那些
// 属性选中的规则（令牌层的 :where(:root) 与 :where([data-density='compact']) 之类），壳带着
// 同样的属性会把同一条规则再命中一次，不必逐名字复制；只有别处声明的名字才需要读与比对。
//
// 桥活着期间还把壳登记为来源的逻辑子节点（portal-source），沿逻辑祖先链取作用域配置的一方
// 走到壳时跳回来源。

import type { PortalVisualIndex } from './portal-visual-index'
import { isShadowRoot } from '../guards'
import { bindPortalSource } from './portal-source'
import { collectReferences, portalVisualIndex } from './portal-visual-index'

/**
 * 逐项复制到壳上的八个视觉轴。材质轴（standard / liquid）写在根或容器上，浮层里的导航层部件
 * 按它换材质，同样带属性。
 */
const VISUAL_AXES = [
  'data-theme',
  'data-brand',
  'data-density',
  'data-contrast',
  'data-motion',
  'data-transparency',
  'data-material',
  'dir',
] as const

/** 库自己的命名空间：令牌、组件槽、家族槽、私有槽与语气族都以它开头。 */
const LIBRARY_NAMESPACE = '--xh-'

/**
 * 祖先链上值得重算环境的属性：八个视觉轴、inline 样式、匹配样式表声明的 class，
 * 以及决定 composed 链走向的 slot。来源自身的 data-state / aria-* 状态翻转不在其列：
 * 触发器每开合一次都会改它们，而它们不改变来源所处的视觉环境。
 */
const OBSERVED_ATTRIBUTES: readonly string[] = [...VISUAL_AXES, 'style', 'class', 'slot']

/** 文档索引的入参：壳带得走的属性就是「规则能在壳上再命中一次」的全部条件。 */
const INDEX_INPUT = { reproduced: new Set<string>(VISUAL_AXES) } as const

type VisualAxis = typeof VISUAL_AXES[number]
type AttributeSnapshot = ReadonlyMap<VisualAxis, string | null>
type CustomPropertySnapshot = Readonly<{ value: string, priority: string }>
type CustomPropertySnapshots = ReadonlyMap<string, CustomPropertySnapshot>

export interface PortalVisualBridgeOptions {
  /** Portal 在逻辑组件树里的来源节点；逐轴从它向 composed 祖先查最近显式声明。 */
  source: Element
  /** 每个 Portal 实例独占的无盒壳；不得传共享 portal root。 */
  shell: HTMLElement
}

export interface PortalVisualBridge {
  /** 立即重新读取来源祖先链；视觉属性、自定义属性与换父由内建观察器自动调用。 */
  sync: () => void
  /** 停止观察并把壳上的视觉属性与自定义属性精确还原到接管前。 */
  dispose: () => void
}

interface Observation {
  node: Node
  options: MutationObserverInit
}

interface AncestorChain {
  /** 来源在前、文档根在后的 composed 祖先链。 */
  readonly elements: readonly Element[]
  readonly slots: readonly HTMLSlotElement[]
  readonly observations: readonly Observation[]
  /** 链上全部被观察的节点；childList 记录只有摘掉或挂入其中之一时才算换父。 */
  readonly nodes: ReadonlySet<Node>
  /** 链穿过 ShadowRoot：文档索引看不到影子树里的样式表，这台桥停用索引收窄。 */
  readonly crossesShadowRoot: boolean
}

/**
 * 一次同步（或一批同步）里共享的读取结果。
 *
 * 文档根的声明判定与壳父节点的取值，对同一批次里的每台桥都是同一个答案：页面根上加一个
 * class 会让链下每台桥各同步一次，逐台重读就是「浮层数 × 自定义属性数」。批次边界是一个
 * 微任务检查点，MutationObserver 的全部回调都在其中跑完，期间没有别的脚本插进来改样式。
 * 显式 sync() 不走批次，每次都是全新读取。
 */
interface SyncContext {
  readonly doc: Document
  readonly view: (Window & typeof globalThis) | null
  readonly root: HTMLElement
  readonly rootComputed: CSSStyleDeclaration | null
  readonly declared: Map<string, boolean>
  readonly parents: Map<Element, { computed: CSSStyleDeclaration, values: Map<string, string> }>
  index: PortalVisualIndex | null
  candidates: readonly string[] | null
  candidatesReady: boolean
}

const batches = new Map<Document, SyncContext>()

/** 建一个同步上下文：同一批次里共享的计算样式与查表结果都缓存在这里。 */
function createContext(doc: Document): SyncContext {
  const view = doc.defaultView
  const root = doc.documentElement
  return {
    doc,
    view,
    root,
    rootComputed: view ? view.getComputedStyle(root) : null,
    declared: new Map(),
    parents: new Map(),
    index: null,
    candidates: null,
    candidatesReady: false,
  }
}

/** 取当前微任务检查点的共享上下文；没有就开一个，并在检查点末尾丢弃。 */
function openBatch(doc: Document): SyncContext {
  const existing = batches.get(doc)
  // 本轮微任务里已经开过批次：共用
  if (existing)
    return existing
  const batch = createContext(doc)
  batches.set(doc, batch)
  queueMicrotask(() => {
    // 微任务过后丢弃批次，下一轮重新读样式
    if (batches.get(doc) === batch)
      batches.delete(doc)
  })
  return batch
}

/** 取（并缓存）本批次的样式表索引。 */
function indexOf(context: SyncContext): PortalVisualIndex {
  context.index ??= portalVisualIndex(context.doc, INDEX_INPUT)
  return context.index
}

/** 记下元素上各视觉属性当前的值（没有为 null）。 */
function snapshotAttributes(element: Element): Map<VisualAxis, string | null> {
  return new Map(VISUAL_AXES.map(name => [name, element.getAttribute(name)]))
}

/** 把视觉属性值写到元素上，null 表示移除；返回是否真的有改动。 */
function applyAttributes(element: Element, values: AttributeSnapshot): boolean {
  let changed = false
  // 逐个视觉属性同步
  for (const name of VISUAL_AXES) {
    const value = values.get(name) ?? null
    // 目标值为空：元素上有就移除
    if (value === null) {
      if (element.hasAttribute(name)) {
        element.removeAttribute(name)
        changed = true
      }
    }
    // 目标值非空：与现有不同才写
    else if (element.getAttribute(name) !== value) {
      element.setAttribute(name, value)
      changed = true
    }
  }
  return changed
}

/** 取元素的 style 对象；没有 style 的元素（普通 Element）返回 null。 */
function styleOf(element: Element): CSSStyleDeclaration | null {
  return 'style' in element ? (element as HTMLElement).style : null
}

/** 记下元素上这些自定义属性当前的值与优先级。 */
function snapshotCustomProperties(element: Element, names: Iterable<string>): Map<string, CustomPropertySnapshot> {
  const style = styleOf(element)
  const values = new Map<string, CustomPropertySnapshot>()
  // 没有 style 可读
  if (!style)
    return values
  for (const name of names) {
    values.set(name, {
      value: style.getPropertyValue(name),
      priority: style.getPropertyPriority(name),
    })
  }
  return values
}

/** 把一个自定义属性恢复成快照里的状态：有值就写回，没有就移除。 */
function restoreCustomProperty(style: CSSStyleDeclaration, name: string, snapshot: CustomPropertySnapshot): void {
  // 快照里有值才写回
  if (snapshot.value)
    style.setProperty(name, snapshot.value, snapshot.priority)
  else
    style.removeProperty(name)
}

/** 把快照里的各自定义属性逐个恢复。 */
function restoreCustomProperties(element: Element, values: CustomPropertySnapshots): void {
  const style = styleOf(element)
  // 没有 style 可写
  if (!style)
    return
  for (const [name, snapshot] of values)
    restoreCustomProperty(style, name, snapshot)
}

/** 穿过 ShadowRoot 回到 host；普通 Light DOM 直接取 parentElement。 */
function composedParent(element: Element): Element | null {
  // 先看元素被分配进的 slot，其次普通父节点，最后穿出 shadow root 到宿主
  if (element.assignedSlot)
    return element.assignedSlot
  // 没有被分配进 slot 时取普通父节点
  if (element.parentElement)
    return element.parentElement
  const root = element.getRootNode()
  return isShadowRoot(root) ? root.host : null
}

/**
 * 走一遍 composed 祖先链，同时产出视觉快照、inline 声明与观察计划三者共用的事实。
 * ShadowRoot 本身也观察 childList，否则来源恰为 shadow 根直接子节点时，移出不会命中 host。
 */
function chainOf(source: Element): AncestorChain {
  const elements: Element[] = []
  const slots: HTMLSlotElement[] = []
  const observations: Observation[] = []
  const nodes = new Set<Node>()
  let crossesShadowRoot = false
  // 从来源沿 composed 祖先链一路往上走
  for (let node: Element | null = source; node; node = composedParent(node)) {
    // 链上遇到 slot：记下，之后要观察它的分配变化
    if (node.localName === 'slot')
      slots.push(node as HTMLSlotElement)
    // 同一节点只记一次
    if (!nodes.has(node)) {
      nodes.add(node)
      elements.push(node)
      observations.push({
        node,
        options: { attributes: true, attributeFilter: [...OBSERVED_ATTRIBUTES], attributeOldValue: true, childList: true },
      })
    }
    const root = node.getRootNode()
    // 越过 shadow root：记下，并观察 shadow root 自己的子节点增删
    if (isShadowRoot(root)) {
      crossesShadowRoot = true
      // shadow root 也只记一次
      if (!nodes.has(root)) {
        nodes.add(root)
        observations.push({ node: root, options: { childList: true } })
      }
    }
  }
  return { elements, slots, observations, nodes, crossesShadowRoot }
}

/** 沿祖先链读出各视觉轴的值：越近的祖先优先，链上都没有声明就是 null。 */
function visualSnapshot(chain: AncestorChain): Map<VisualAxis, string | null> {
  const values = new Map<VisualAxis, string | null>()
  // 从来源往上，近的先看
  for (const node of chain.elements) {
    for (const name of VISUAL_AXES) {
      // 这个轴已经被更近的祖先定下了
      if (!values.has(name) && node.hasAttribute(name))
        values.set(name, node.getAttribute(name))
    }
  }
  // 链上没人声明的轴记为 null
  for (const name of VISUAL_AXES) {
    if (!values.has(name))
      values.set(name, null)
  }
  return values
}

/**
 * 文档根上是否声明了这个名字。计算样式看到令牌层与作者在 :root 写的覆盖；jsdom 的
 * 计算样式不含 inline 声明，补看 documentElement.style。
 */
function declaredOnRoot(context: SyncContext, name: string): boolean {
  const known = context.declared.get(name)
  // 本批次已经查过这个名字
  if (known !== undefined)
    return known
  const declared = (context.rootComputed?.getPropertyValue(name) ?? '') !== ''
    || context.root.style.getPropertyValue(name) !== ''
  context.declared.set(name, declared)
  return declared
}

/**
 * 本文档里值得逐个读一遍的自定义属性名：样式表里声明在「壳复现不出来的位置」的那些，
 * 再去掉根上没有声明的 --xh- 名字（组件槽、家族槽、私有槽与语气族，本来就不跨 Portal）。
 * null 表示样式表读不全，调用方枚举来源的整张计算样式表。
 */
function candidatesOf(context: SyncContext): readonly string[] | null {
  // 本批次已经算过候选
  if (context.candidatesReady)
    return context.candidates
  const names = indexOf(context).names
  context.candidates = names
    ? [...names].filter(name => !name.startsWith(LIBRARY_NAMESPACE) || declaredOnRoot(context, name))
    : null
  context.candidatesReady = true
  return context.candidates
}

/** 读父节点上这个自定义属性的计算值；同一批次内按父节点与名字缓存。 */
function parentValue(context: SyncContext, view: Window & typeof globalThis, parent: Element, name: string): string {
  // 同一批次里多数壳共用同一个 portal 落点，计算样式与逐名取值都只做一次。
  let memo = context.parents.get(parent)
  // 这个父节点本批次还没读过
  if (!memo) {
    memo = { computed: view.getComputedStyle(parent), values: new Map() }
    context.parents.set(parent, memo)
  }
  const known = memo.values.get(name)
  // 这个名字本批次读过
  if (known !== undefined)
    return known
  const value = memo.computed.getPropertyValue(name)
  memo.values.set(name, value)
  return value
}

/** 壳上写过东西之后，落在它里面的父节点取值全部作废（嵌套 Portal 的目标就在壳里）。 */
function invalidateParents(context: SyncContext, shell: HTMLElement): void {
  // 壳上写了东西后，壳里的父节点缓存都不可信，要丢掉
  for (const parent of context.parents.keys()) {
    // 父节点就是壳或在壳里面
    if (parent === shell || shell.contains(parent))
      context.parents.delete(parent)
  }
}

/**
 * 来源解析到的 CSS 自定义属性。候选名可用时只读这几十个，否则枚举整张计算样式表；
 * 祖先的 inline 样式无论如何都补一遍，既接住作者的局部改写，也补给 jsdom 不枚举
 * 继承自定义属性的实现。普通计算样式绝不复制。
 */
function resolvedCustomProperties(
  chain: AncestorChain,
  computed: CSSStyleDeclaration | null,
  candidates: readonly string[] | null,
): Map<string, string> {
  const values = new Map<string, string>()
  // 有候选名单：只读名单里的名字
  if (computed && candidates) {
    // 只读候选名字，有值才记
    for (const name of candidates) {
      const value = computed.getPropertyValue(name)
      if (value)
        values.set(name, value)
    }
  }
  // 候选名单不可用：枚举整张计算样式表里的自定义属性
  else if (computed) {
    for (let index = 0; index < computed.length; index++) {
      const name = computed.item(index)
      // 只要自定义属性
      if (!name.startsWith('--'))
        continue
      const value = computed.getPropertyValue(name)
      if (value)
        values.set(name, value)
    }
  }

  // 再补祖先链上的 inline 样式（作者的局部改写，以及 jsdom 不枚举继承属性的情况）
  for (const node of chain.elements) {
    const style = styleOf(node)
    // 没有 style 的节点跳过
    if (!style)
      continue
    for (let index = 0; index < style.length; index++) {
      const name = style.item(index)
      if (!name.startsWith('--'))
        continue
      // 已经解析到了的不重复
      if (values.has(name))
        continue
      const value = computed?.getPropertyValue(name) || style.getPropertyValue(name)
      if (value)
        values.set(name, value)
    }
  }
  return values
}

/**
 * 只投影壳自己解析不出来、且属于来源视觉环境的那部分。
 *
 * - 只由文档根或桥复制过去的属性选中的声明（令牌层的 :where(:root) 与
 *   :where([data-density='compact']) 之类），壳带着同样的属性会把同一条规则再命中一次，
 *   不进候选；来源没有显式声明该轴时壳也不写该属性，按既有语义继续继承业务显式目标。
 * - 剩下的名字仍要与壳父节点比对：计算值一致的靠级联继承即可，逐个写进壳只会复制一遍。
 * - --xh- 命名空间再看一眼文档根：根上有声明的是令牌或作者在 :root 写的组件槽覆盖，
 *   祖先链上的局部改写要带过去；根上没有的是皮肤写在组件 / 家族元素上的槽，
 *   属于组件内部级联，不投。
 *
 * 三份计算样式在同一批次读完再写壳，不夹杂写入触发的样式重算。
 */
function projectedCustomProperties(chain: AncestorChain, shell: HTMLElement, context: SyncContext): Map<string, string> {
  const source = chain.elements[0]!
  const parent = composedParent(shell)
  const view = context.view
  const sourceComputed = view ? view.getComputedStyle(source) : null
  const candidates = chain.crossesShadowRoot ? null : candidatesOf(context)
  const resolved = resolvedCustomProperties(chain, sourceComputed, candidates)
  const values = new Map<string, string>()
  // 逐个名字决定要不要投影到壳
  for (const [name, value] of resolved) {
    // 壳的父节点解析出同一个值：靠级联继承就够了，不必复制
    if (view && parent && parentValue(context, view, parent, name) === value)
      continue
    // 库自己命名空间下的名字，根上没声明的是组件内部槽，不跨 Portal
    if (name.startsWith(LIBRARY_NAMESPACE) && !declaredOnRoot(context, name))
      continue
    values.set(name, value)
  }
  return values
}

/** 把值写到元素的 style 上；记下首次写入前的原值，并返回是否有实际改动。 */
function applyCustomProperties(
  element: Element,
  values: ReadonlyMap<string, string>,
  initial: Map<string, CustomPropertySnapshot>,
  applied: Set<string>,
): boolean {
  const style = styleOf(element)
  // 没有 style 可写
  if (!style)
    return false
  let changed = false
  // 逐个自定义属性写入
  for (const [name, value] of values) {
    const current = style.getPropertyValue(name)
    const priority = style.getPropertyPriority(name)
    // 第一次碰这个名字：记下写入前的原值，以便还原
    if (!initial.has(name))
      initial.set(name, { value: current, priority })
    // 值不同，或原来带着优先级：写入
    if (current !== value || priority) {
      style.setProperty(name, value)
      changed = true
    }
    applied.add(name)
  }
  const stale: string[] = []
  // 上一轮写过、这一轮不再需要的名字：之后要还原
  for (const name of applied) {
    if (!values.has(name))
      stale.push(name)
  }
  // 还原成第一次写入之前的状态
  for (const name of stale) {
    restoreCustomProperty(style, name, initial.get(name)!)
    applied.delete(name)
    changed = true
  }
  return changed
}

/** 变更记录里的节点是否有落在祖先链上的。 */
function touchesChain(nodes: NodeList, chain: ReadonlySet<Node>): boolean {
  for (let index = 0; index < nodes.length; index++) {
    // 链上的节点被增删，说明来源换了父级
    if (chain.has(nodes[index]!))
      return true
  }
  return false
}

/** class 串拆成名字集合。 */
function classTokens(value: string | null): Set<string> {
  const tokens = new Set<string>()
  // 没有 class
  if (!value)
    return tokens
  // 按空白切开，跳过空串
  for (const token of value.split(/\s+/)) {
    if (token)
      tokens.add(token)
  }
  return tokens
}

const scratches = new WeakMap<Document, CSSStyleDeclaration>()

/** inline 样式串的解析借一张不挂进文档的声明表，不自己切字符串；按文档各留一张反复用。 */
function scratchStyle(doc: Document): CSSStyleDeclaration {
  let style = scratches.get(doc)
  // 这个文档还没有草稿声明表
  if (!style) {
    style = doc.createElement('div').style
    scratches.set(doc, style)
  }
  return style
}

/** 一段 inline 样式串里的自定义属性：名字 → 值连同优先级。 */
function inlineCustomProperties(doc: Document, text: string | null): Map<string, string> {
  const values = new Map<string, string>()
  // 没写任何自定义属性，不用解析
  if (!text || !text.includes('--'))
    return values
  const style = scratchStyle(doc)
  style.cssText = text
  // 把解析出来的自定义属性记下，值里带上优先级一起比较
  for (let index = 0; index < style.length; index++) {
    const name = style.item(index)
    // 只要自定义属性
    if (name.startsWith('--'))
      values.set(name, `${style.getPropertyValue(name)}!${style.getPropertyPriority(name)}`)
  }
  style.cssText = ''
  return values
}

/** 一次 style 变更前后，值或优先级变了的自定义属性名；只改了普通属性时为空。 */
function changedCustomProperties(doc: Document, record: MutationRecord): string[] {
  const before = inlineCustomProperties(doc, record.oldValue)
  const after = inlineCustomProperties(doc, (record.target as Element).getAttribute('style'))
  const changed: string[] = []
  // 新增或值（含优先级）变了的名字
  for (const [name, value] of after) {
    if (before.get(name) !== value)
      changed.push(name)
  }
  // 被删掉的名字
  for (const name of before.keys()) {
    if (!after.has(name))
      changed.push(name)
  }
  return changed
}

/**
 * 链上公共祖先以下（来源一侧独有）那几层 inline 声明的、以及经 var() 引用的自定义属性名。
 * 祖先链从来源往上走，碰到第一个也包着壳的节点，往上就全是公共祖先了。
 */
function sourceSideInlineNames(chain: AncestorChain, shell: Element): Set<string> {
  const names = new Set<string>()
  // 从来源往上，走到壳也在其内的节点就停：再往上是壳同样继承得到的公共祖先
  for (const element of chain.elements) {
    if (element.contains(shell))
      break
    const style = styleOf(element)
    // 没有 style 的节点跳过
    if (!style)
      continue
    for (let index = 0; index < style.length; index++) {
      const name = style.item(index)
      // 只收自定义属性，并把值里 var() 引用到的名字一并收进来
      if (!name.startsWith('--'))
        continue
      names.add(name)
      collectReferences(style.getPropertyValue(name), names)
    }
  }
  return names
}

interface ChangeScope {
  readonly doc: Document
  readonly chain: AncestorChain
  readonly shell: Element
  /** 链穿过 ShadowRoot 时为 null：文档索引看不到影子树里的样式表。 */
  readonly index: PortalVisualIndex | null
  /** 见 sourceSideInlineNames。 */
  readonly sourceSide: ReadonlySet<string>
}

/**
 * 改动落在壳也继承得到的公共祖先上（文档根、body 之类）时，被改的名字来源与壳各自继承到
 * 同一个新值，两侧不会分叉，不必重算。三种名字例外：样式表在壳复现不出来的位置声明过的
 * （来源那侧被就近声明盖住、壳那侧却跟着变）、这些声明经 var() 引用的（派生值只在来源那侧
 * 重算）、来源一侧独有的那几层 inline 声明或引用的。样式表读不全或链穿过影子根时判不准，照旧重算。
 */
function inheritedAlike(target: Node, changed: readonly string[], scope: ChangeScope): boolean {
  const { index } = scope
  // 样式表索引读不全，或被改的节点不是壳也在其内的祖先：判不准，按有变化处理
  if (!index?.names || !index.references || !target.contains(scope.shell))
    return false
  const { names, references } = index
  return changed.every(name => !names.has(name) && !references.has(name) && !scope.sourceSide.has(name))
}

/** 这次 class 变更增删的名字里，有没有出现在声明了自定义属性的选择器里的。 */
function changedClassDeclares(record: MutationRecord, classes: ReadonlySet<string>): boolean {
  const before = classTokens(record.oldValue)
  const after = classTokens((record.target as Element).getAttribute('class'))
  for (const token of after) {
    if (!before.has(token) && classes.has(token))
      return true
  }
  for (const token of before) {
    if (!after.has(token) && classes.has(token))
      return true
  }
  return false
}

/**
 * 一批变更记录里是否有会改变来源视觉环境的那种。
 *
 * - 视觉轴与 slot 的属性变化一律算。
 * - inline 样式只在有自定义属性的值或优先级真的变了时才算：body 滚动锁定写的 overflow / padding、
 *   定位引擎写的 transform 都落在链上，但改不了任何自定义属性；文档根上早就挂着一串应用主题变量时，
 *   旁的属性改动也不该把它们当成变化。变了的若落在公共祖先上且两侧各自继承得到，同样不算
 *   （见 inheritedAlike）：滚动锁定往文档根写的 --xh-scroll-lock-gutter 就是这种。
 * - class 只在增删的名字出现在「声明了自定义属性的选择器」里时才算：页面级过渡类、
 *   展开态与加载态每帧都在链上增删 class，它们与自定义属性无关。判不准时照旧重算。
 * - childList 只在摘掉或挂入链上节点时才算换父：焦点护栏插进 body、触发器换文本都不是。
 */
function affectsVisualEnvironment(records: MutationRecord[], scope: ChangeScope): boolean {
  const classes = scope.index ? scope.index.classes : null
  // 一批记录里只要有一条会改变视觉环境就需要重算
  for (const record of records) {
    // 子节点增删：只有链上的节点被摘掉或挂入才算
    if (record.type === 'childList') {
      if (touchesChain(record.removedNodes, scope.chain.nodes) || touchesChain(record.addedNodes, scope.chain.nodes))
        return true
      continue
    }
    // style 变化：只看自定义属性的值是否真的变了，且排除两侧各自继承得到同值的
    if (record.attributeName === 'style') {
      const changed = changedCustomProperties(scope.doc, record)
      if (changed.length && !inheritedAlike(record.target, changed, scope))
        return true
      continue
    }
    // class 变化
    if (record.attributeName === 'class') {
      // 没有样式表索引：判不准，按有变化处理；有索引则只看增删的类名是否出现在声明自定义属性的选择器里
      if (!classes || changedClassDeclares(record, classes))
        return true
      continue
    }
    // 视觉轴与 slot 等其他属性变化一律算
    return true
  }
  return false
}

/** 主异常加上回滚中的异常：回滚顺利只交主异常，否则合并。 */
function collectedError(primary: unknown, rollback: unknown[], message: string): unknown {
  return rollback.length ? new AggregateError([primary, ...rollback], message, { cause: primary }) : primary
}

/**
 * 把逻辑来源最近显式声明的视觉环境投影到单个 Portal 壳。
 *
 * 桥接八个视觉 DOM 轴，以及来源祖先链上局部覆盖的 CSS 自定义属性（语气 data-tone 不带）：
 * 作者自定义属性照投；--xh- 命名空间只投文档根上有声明的名字（令牌与 :root 上的组件槽
 * 覆盖），皮肤写在组件 / 家族元素上的公开槽、私有槽与 --xh-tone-* 是组件内部级联，
 * 不跨 Portal。壳靠自己的属性就能命中同一条规则的不复制，普通计算样式不会被复制。
 */
export function createPortalVisualBridge(options: PortalVisualBridgeOptions): PortalVisualBridge {
  const { source, shell } = options
  const doc = source.ownerDocument
  // 来源与壳必须同属一个文档
  if (shell.ownerDocument !== doc)
    throw new Error('[xh] Portal 的来源与实例壳必须属于同一 Document')
  const Observer = doc.defaultView?.MutationObserver
  // 需要来源文档所属窗口的 MutationObserver
  if (typeof Observer !== 'function')
    throw new Error('[xh] Portal 视觉环境需要来源 Document 的 MutationObserver')

  const initial = snapshotAttributes(shell)
  let initialCustom = new Map<string, CustomPropertySnapshot>()
  let appliedCustom = new Set<string>()
  let observed: AncestorChain = { elements: [], slots: [], observations: [], nodes: new Set(), crossesShadowRoot: true }
  let sourceSide = new Set<string>()
  let attachedSlots: HTMLSlotElement[] = []
  let disposed = false
  let syncing = false
  let pending = false

  const observer = new Observer((records) => {
    // 已经释放
    if (disposed)
      return
    const batch = openBatch(doc)
    const index = observed.crossesShadowRoot ? null : indexOf(batch)
    // 先判断这批变更是否真会改变视觉环境，会才重算
    if (affectsVisualEnvironment(records, { doc, chain: observed, shell, index, sourceSide }))
      runSync(batch)
  })
  const onSlotChange = (): void => runSync(openBatch(doc))

  /** 按祖先链重建观察：先拆掉旧的观察与 slotchange 监听，再对链上每个节点与 slot 重新挂上。 */
  function observe(chain: AncestorChain): void {
    observer.disconnect()
    // 拆掉旧 slot 的 slotchange 监听
    for (const slot of attachedSlots)
      slot.removeEventListener('slotchange', onSlotChange)
    attachedSlots = []
    // 对链上每个节点重新观察
    for (const entry of chain.observations)
      observer.observe(entry.node, entry.options)
    // 链上的 slot 分配变化也要听
    for (const slot of chain.slots) {
      slot.addEventListener('slotchange', onSlotChange)
      attachedSlots.push(slot)
    }
  }

  /** 同步一次：把来源祖先链上的视觉属性与自定义属性投影到壳，并按新的祖先链重建观察；中途出错回滚到同步前。 */
  function syncOnce(context: SyncContext): void {
    // 同步期间来源或壳被挪到别的文档：无法继续，抛错
    if (source.ownerDocument !== doc || shell.ownerDocument !== doc)
      throw new Error('[xh] Portal 视觉环境同步期间来源或实例壳切换了 Document')
    // 来源被摘下文档（缓存页离开时整块搬进缓存容器、整段节点暂时移走）：计算样式读不到东西，
    // 照算只会把壳上的环境清空、挂回来再整套写回，缓存页一进一出就是页内每台桥各算两遍。
    // 这里只把观察挪到摘下后的那条链上，壳原样不动；挂回文档时链顶那次换父记录触发正常重算
    // 来源已不在文档里：只把观察换成摘下后的那条链，壳保持原样
    if (!source.isConnected) {
      const detached = chainOf(source)
      observe(detached)
      observed = detached
      return
    }
    // 先记下壳现在的状态，出错时用来回滚
    const before = snapshotAttributes(shell)
    const chain = chainOf(source)
    const nextCustom = projectedCustomProperties(chain, shell, context)
    const beforeCustom = snapshotCustomProperties(shell, new Set([...appliedCustom, ...nextCustom.keys()]))
    const initialCustomBefore = new Map(initialCustom)
    const appliedCustomBefore = new Set(appliedCustom)
    // 依次：写视觉属性、写自定义属性、重建观察、记下来源一侧独有的 inline 声明
    try {
      const attributesChanged = applyAttributes(shell, visualSnapshot(chain))
      const propertiesChanged = applyCustomProperties(shell, nextCustom, initialCustom, appliedCustom)
      // 壳上确实写了东西：缓存的父节点取值作废
      if (attributesChanged || propertiesChanged)
        invalidateParents(context, shell)
      observe(chain)
      observed = chain
      sourceSide = sourceSideInlineNames(chain, shell)
    }
    catch (error) {
      const rollbackErrors: unknown[] = []
      // 回滚：视觉属性、自定义属性、观察各自还原，各自的错误都收集起来一并抛出
      try {
        applyAttributes(shell, before)
      }
      catch (rollbackError) {
        rollbackErrors.push(rollbackError)
      }
      try {
        restoreCustomProperties(shell, beforeCustom)
        initialCustom = initialCustomBefore
        appliedCustom = appliedCustomBefore
      }
      catch (rollbackError) {
        rollbackErrors.push(rollbackError)
      }
      try {
        observe(observed)
      }
      catch (rollbackError) {
        rollbackErrors.push(rollbackError)
      }
      throw collectedError(error, rollbackErrors, '[xh] Portal 视觉环境同步与回滚同时失败')
    }
  }

  /** 执行同步，保证不重入：同步中又被触发就记一笔，等这一轮结束后再补跑一次。 */
  function runSync(batch: SyncContext | null): void {
    // 桥已释放
    if (disposed)
      return
    // 正在同步：只记下「还要再来一轮」，由外层循环处理
    if (syncing) {
      pending = true
      return
    }
    syncing = true
    // 反复同步直到没有新的待办
    try {
      do {
        pending = false
        syncOnce(batch ?? createContext(doc))
      } while (pending)
    }
    finally {
      syncing = false
    }
  }

  /** 对外的立即同步：不借用共享批次，当场读一遍样式。 */
  function sync(): void {
    runSync(null)
  }

  // 创建时先同步一次；失败要拆掉观察并把壳还原成创建前，再抛出
  try {
    sync()
  }
  catch (error) {
    disposed = true
    observer.disconnect()
    // 摘掉 slotchange 监听
    for (const slot of attachedSlots)
      slot.removeEventListener('slotchange', onSlotChange)
    attachedSlots = []
    const rollbackErrors: unknown[] = []
    // 视觉属性还原成创建前
    try {
      applyAttributes(shell, initial)
    }
    catch (rollbackError) {
      rollbackErrors.push(rollbackError)
    }
    // 自定义属性还原成创建前
    try {
      restoreCustomProperties(shell, initialCustom)
    }
    catch (rollbackError) {
      rollbackErrors.push(rollbackError)
    }
    throw collectedError(error, rollbackErrors, '[xh] Portal 视觉环境初始化与回滚同时失败')
  }
  const unbindSource = bindPortalSource(shell, source)

  return {
    sync,
    /** 释放桥：停止观察、撤销来源登记，并把壳还原成创建时的样子。 */
    dispose() {
      // 重复释放无效
      if (disposed)
        return
      disposed = true
      observer.disconnect()
      // 摘掉 slotchange 监听
      for (const slot of attachedSlots)
        slot.removeEventListener('slotchange', onSlotChange)
      attachedSlots = []
      unbindSource()
      applyAttributes(shell, initial)
      restoreCustomProperties(shell, initialCustom)
    },
  }
}
