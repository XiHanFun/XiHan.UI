/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 自定义元素拿不到 Vue 的 provide/inject，文案又是对象、只能走 property 不能走 attribute。
// 这里给两条出口：setXhConfig 管整页，<xh-config> 管一棵子树，语义与 Vue 适配器的
// provideXhConfig 对齐（那边是组件树，这边是 DOM 树）。
import type {
  VisualEnvironmentController,
  VisualEnvironmentControllerOptions,
} from '@xihan-ui/core/visual-environment'
// 全局配置：locale、尺寸档与各组件内建文案的应用级默认值。
// 取值优先级：元素上的 property > 最近一个 <xh-config> > 外层 <xh-config> > setXhConfig 的全局值 > 组件内建默认。
//
import type { XhConfigBase, XhTranslationOverrides } from '@xihan-ui/headless'
import { isInDisabledFieldset, logicallyContains, logicalParentElement } from '@xihan-ui/core'
import { createVisualEnvironmentController } from '@xihan-ui/core/visual-environment'
import { mergeXhConfig as mergeBase, withXhConfigBase } from '@xihan-ui/headless'

export type { XhTranslationOverrides }

type BindVisualRoot<T> = T extends unknown ? Omit<T, 'parent' | 'root'> & { root: Element } : never
export type XhVisualEnvironmentConfig = BindVisualRoot<VisualEnvironmentControllerOptions>

/** Web Components 的应用/子树配置；Portal 容器与视觉环境以 property-only 值表达。 */
export interface XhConfig extends XhConfigBase {
  portalContainer?: () => Element | null
  visualEnvironment?: XhVisualEnvironmentConfig
}

let current: XhConfig = {}
let currentVisualEnvironment: VisualEnvironmentController | undefined
/** 订阅者 → 它所在的元素；全局订阅（不在哪棵子树里）记 null，任何变化都叫它。 */
const listeners = new Map<() => void, Element | null>()

let generation = 0

/**
 * 配置解析的代号。沿祖先链解析一次要逐层判「这一层是不是 <xh-config>」，而状态机每读一个
 * prop 都会解析一遍；拿这个数当钥匙就能把解析结果存下来，元素自己换位置时另行作废。
 */
export function xhConfigGeneration(): number {
  return generation
}

/**
 * 配置变了就叫一遍：全局那份改了、任一 <xh-config> 改了或进出文档，都走这里。
 * 自定义元素声明 xhConfig 当作用域（实现 XhConfigScope）时，改了它就调这个函数、root 传那个元素，
 * 子树里已渲染的元素（含搬进 Portal 的浮层内容）才照新配置重画；不调则照旧。
 * 给了 root（某个 <xh-config>）时只叫它逻辑子树里的订阅者（含搬进 Portal 的浮层内容）：别处的元素解析到的那条链没变，
 * 叫醒它们只会让每个元素各自重新接线一遍。代号照样自增，各元素的解析缓存随之作废、下次用到时重算。
 */
export function notifyXhConfigChange(root?: Node): void {
  generation += 1
  // 逐个订阅者：没指定 root 就全部通知；指定了只通知落在该 root 逻辑子树里的
  for (const [listener, host] of [...listeners]) {
    if (!root || !host || root === host || logicallyContains(root, host))
      listener()
  }
}

/** 覆写全局配置。整份替换，不做深合并：需要修改一处时把整份取出修改后写回。 */
export function setXhConfig(config: XhConfig): void {
  currentVisualEnvironment?.dispose()
  currentVisualEnvironment = config.visualEnvironment
    ? createVisualEnvironmentController(config.visualEnvironment)
    : undefined
  current = config
  notifyXhConfigChange()
}

/** 读当前的全局配置。 */
export function getXhConfig(): Readonly<XhConfig> {
  return current
}

/**
 * 订阅配置变更，返回退订函数。已挂载的元素靠它在切语言时重渲。
 * 给了 host 时只在它所在子树的配置变化时收到通知（全局配置变化照常收到）；不给即全局订阅。
 */
export function onXhConfigChange(listener: () => void, host?: Element): () => void {
  listeners.set(listener, host ?? null)
  // 给了 host 才需要盯它所在文档里的 fieldset 开关
  if (host)
    watchFieldsets(host.ownerDocument)
  return () => void listeners.delete(listener)
}

/** 已经盯上的文档：一份文档一个观察器。 */
const watchedDocuments = new WeakSet<Document>()

/**
 * 作者写的原生 <fieldset> 开关 disabled，就当一层作用域配置变了：叫醒它子树里的元素重渲。
 * 一份文档一个观察器，只认 fieldset 身上的 disabled；第一个 legend 的增删不在观察之内。
 */
function watchFieldsets(doc: Document): void {
  // 这份文档已经有观察器：不重复建
  if (watchedDocuments.has(doc))
    return
  const Observer = doc.defaultView?.MutationObserver
  // 文档没有窗口（取不到 MutationObserver）：不盯
  if (!Observer)
    return
  watchedDocuments.add(doc)
  new Observer((records) => {
    const changed = new Set<Node>()
    // 只收 fieldset 自己 disabled 的变化，再逐个叫醒它子树里的元素
    for (const record of records) {
      if ((record.target as Element).localName === 'fieldset')
        changed.add(record.target)
    }
    for (const fieldset of changed)
      notifyXhConfigChange(fieldset)
  }).observe(doc, { subtree: true, attributes: true, attributeFilter: ['disabled'] })
}

/** 节点落在这个禁用的原生 fieldset 里：浏览器的判法，第一个 legend 子元素里的不算。 */
function fencedBy(fieldset: Element, node: Element): boolean {
  // 不是带 disabled 的 fieldset：不禁用
  if (fieldset.localName !== 'fieldset' || !fieldset.hasAttribute('disabled'))
    return false
  // 第一个 legend 里的节点不受禁用，其余都算
  for (const child of fieldset.children) {
    if (child.localName === 'legend')
      return !logicallyContains(child, node)
  }
  return true
}

/**
 * 外层与内层逐键合并。
 *
 * 键缺席与写为 undefined 都视为本层未声明，一律回落外层：子树中只需要改文案时，
 * 不应把外层的 locale 一并清除。
 */
export function mergeXhConfig(base: XhConfig | undefined, over: XhConfig | undefined): XhConfig {
  return mergeBase(base, over)
}

/** `<xh-config>` 认领这个接口，配置解析沿 DOM 祖先链找它，不必反向依赖元素类。 */
export interface XhConfigScope extends Element {
  readonly xhConfig: XhConfig
  /**
   * 同一个作用域对子树里不同节点给不同配置时实现它（字段集的 legend 不吃本组的禁用）；没实现就读 xhConfig。
   */
  xhConfigFor?: (node: Element) => XhConfig
  readonly visualEnvironmentController?: VisualEnvironmentController
}

/** 节点是否声明了 xhConfig，即充当配置作用域。 */
function isConfigScope(node: Element): node is XhConfigScope {
  return 'xhConfig' in node
}

/**
 * 某个节点看到的配置：从全局那份起，沿逻辑祖先链自外向内逐层并进来。
 *
 * 逻辑祖先链走到 Portal 外壳时跳回浮层的来源，搬进 Portal 的浮层内容照它在原来 DOM 里的位置取配置。
 * 不传节点（或它还没进文档）就只有全局那份。跨 shadow root 不追：
 * 本适配器是 Light DOM，作者的 <xh-config> 与元素天然同树。
 *
 * 作者写的原生 <fieldset disabled> 也算一层作用域禁用：浏览器只禁得了里面的原生表单控件，
 * 组件库的控件经这里与它们一起整套按禁用处理；判法与浏览器相同，第一个 legend 里的不算。
 */
export function resolveXhConfig(node: Element | null | undefined): XhConfig {
  const { config, fenced } = resolveXhConfigScope(node)
  return fenced ? mergeXhConfig(config, { disabled: true }) : config
}

/**
 * 元素交给 headless 配置合并的那一份：配置与 fieldset（元素本身落在禁用的原生 fieldset 里）。
 *
 * 元素本身就在禁用的原生 fieldset 里时 fieldset 单独交出去，合并时记下禁用只因 fieldset，原生控件交给浏览器停用；
 * 只在逻辑上落在里面（搬进 Portal 的浮层内容沿来源判）的不在 fieldset 里，浏览器管不到，按作用域禁用并进配置。
 * 跑状态机的元素（MachineController）与不跑的（withXhConfig）都从这里取，不对外导出。
 */
export function resolveXhConfigFor(node: Element | null | undefined): { config: XhConfig, fieldset: boolean } {
  const { config, fenced } = resolveXhConfigScope(node)
  const fieldset = fenced && isInDisabledFieldset(node)
  return { config: fenced && !fieldset ? mergeXhConfig(config, { disabled: true }) : config, fieldset }
}

/** 同 resolveXhConfig，只是禁用的原生 fieldset 不并进配置，另报 fenced。 */
function resolveXhConfigScope(node: Element | null | undefined): { config: XhConfig, fenced: boolean } {
  // 没给节点：只有全局配置，不在禁用的 fieldset 里
  if (!node)
    return { config: current, fenced: false }
  const chain: XhConfigScope[] = []
  let fenced = false
  // 沿逻辑祖先链由内向外走：收集配置作用域，并判断是否落在禁用的 fieldset 里
  for (let el: Element | null = node; el; el = logicalParentElement(el)) {
    if (isConfigScope(el))
      chain.push(el)
    if (!fenced && el !== node && fencedBy(el, node))
      fenced = true
  }
  // 祖先链是自内向外收的，合并要自外向内
  let out = current
  for (let i = chain.length - 1; i >= 0; i--)
    out = mergeXhConfig(out, chain[i]!.xhConfigFor?.(node) ?? chain[i]!.xhConfig)
  return { config: out, fenced }
}

/**
 * 把配置合入一份 props：`translations` 逐键合并、元素上的覆盖全局；
 * `locale` 与 `size` 在元素上未提供（键存在但值为 undefined）时取配置中的值。
 * 没有任何合并时原样返回，不新建对象。
 *
 * host 是发起解析的元素，提供后沿它的祖先链查找 `<xh-config>`；未提供时只读取全局配置。
 */
export function withXhConfig<T extends object>(component: string, props: T, host?: Element | null): T {
  // 布尔属性交给机器前多半收成了 false：宿主上这个属性从没给过值时仍算没写，组件级缺省照样落下来
  const isSet = host ? (key: string): boolean => Reflect.get(host, key) !== undefined : undefined
  // 没给宿主：只用全局配置
  if (host === undefined)
    return withXhConfigBase(component, props, current, isSet)
  const { config, fieldset } = resolveXhConfigFor(host)
  return withXhConfigBase(component, props, config, isSet, fieldset)
}
