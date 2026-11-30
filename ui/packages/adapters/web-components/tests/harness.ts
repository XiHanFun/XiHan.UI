import type { AdapterEvent, AdapterHarness, Fixture, FixtureNode } from '@xihan-ui/testing'
import type { XhConfig } from '../src/config'
import { attachHost, detachHost } from '@xihan-ui/testing'
import { defineXhElements } from '../src/define'

// jsdom 环境注册一次（惰性 define）
defineXhElements()

interface Updatable extends HTMLElement {
  updateComplete: Promise<unknown>
}

// 对外语义事件（跨适配器一致的 CustomEvent），无关组件忽略
const PUBLIC_EVENTS = ['action', 'active-source-change', 'open-change', 'panel-size-change', 'checked-change', 'clear', 'retry', 'checkbox-value-change', 'radio-value-change', 'clamped-change', 'color-error', 'recent-colors-change', 'branch-load-start', 'branch-load', 'branch-load-error', 'column-preference-change', 'pressed-change', 'node-move', 'row-move', 'tab-close', 'tab-add', 'tab-move', 'tag-reject', 'scroll-change', 'reach-end', 'value-change', 'value-commit', 'item-select', 'cancel-press', 'sort', 'transfer', 'status-change', 'submit', 'stop', 'source-open', 'stick-change', 'download-complete', 'download-error', 'exit-complete', 'item-delete', 'item-focus', 'decision', 'granted-scopes-change', 'expanded-value-change', 'folded-change', 'comment-request', 'index-change', 'answers-change', 'notes-change', 'paused-change', 'hidden-series-change', 'active-key-change', 'datum-active', 'datum-press', 'window-change', 'brush-selection-change', 'root-key-change', 'view-change', 'issues-change', 'completion-select']

const SVG_NS = 'http://www.w3.org/2000/svg'

/** 节点声明了只在某些适配器下渲、名单里又没有 wc 时，本侧当它没写。 */
function rendersHere(node: FixtureNode): boolean {
  return node.only == null || node.only.includes('wc')
}

// FixtureNode → Light-DOM 元素：part 节点打 data-xh-part，纯文本子节点建文本节点。
// <svg> 连同它的子树建在 SVG 命名空间下：createElement('svg') 建出的是 XHTML 的 <svg>，
// 那上面的 viewBox 会被小写成 viewbox，挂进去的图元也不显示。
function renderNode(node: FixtureNode, doc: Document, ns?: string): HTMLElement | SVGElement {
  const tag = node.tag ?? 'div'
  const childNs = tag === 'svg' ? SVG_NS : ns
  const el = childNs ? doc.createElementNS(childNs, tag) as SVGElement : doc.createElement(tag)
  if (node.part)
    el.dataset.xhPart = node.part
  // 列表值（Vue / React 侧是数组 prop）在作者节点上写成空白分隔的一串
  for (const [k, v] of Object.entries(node.attrs ?? {})) el.setAttribute(k, typeof v === 'string' ? v : v.join(' '))
  // 写进具名插槽的子节点由 mount 摆到 root 之前，这里不再渲一遍
  const kids = node.children?.filter(rendersHere).filter(c => c.slot == null)
  if (kids?.length) {
    for (const c of kids) {
      if (c.text != null && c.tag == null && c.part == null && c.children == null)
        el.appendChild(doc.createTextNode(c.text))
      else
        el.appendChild(renderNode(c, doc, childNs))
    }
  }
  else if (node.text != null) {
    el.textContent = node.text
  }
  return el
}

function kebab(s: string): string {
  return s.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)
}

/** 这个属性是不是配了自定义转换器。Lit 定稿后把声明摊在类上的 elementProperties 里。 */
function hasCustomConverter(host: HTMLElement, key: string): boolean {
  const declared = (host.constructor as { elementProperties?: Map<string, { converter?: unknown }> }).elementProperties
  return typeof declared?.get(key)?.converter === 'object'
}

/**
 * headless 的 prop 名在 WC 侧换了名字的元素：HTML 全局属性不拿来当配置，元素用另一个 property 收。
 * harness 照 prop 名落属性，先按这张表把键换过来；共享套件与 parity 两侧跑的因此是同一份用例。
 */
const WC_PROP_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  // title 写在宿主上会出浏览器原生提示，还会进宿主的可及描述
  'xh-notification-item': { title: 'titleText' },
  'xh-dialog': { title: 'titleText' },
  'xh-drawer': { title: 'titleText' },
}

// 标量 → 属性，对象/函数 → 属性(property)
function applyInputs(host: HTMLElement, props: Record<string, unknown>): void {
  const names = WC_PROP_NAMES[host.localName]
  for (const [name, v] of Object.entries(props)) {
    const k = names?.[name] ?? name
    if (v === undefined || v === null)
      continue
    if (typeof v === 'object' || typeof v === 'function') {
      (host as unknown as Record<string, unknown>)[k] = v
      continue
    }
    if (typeof v === 'boolean') {
      const name = kebab(k)
      // 真值一律写成 name=""，不用 toggleAttribute：属性已经在场时
      // toggleAttribute(name, true) 按规范是空操作，于是 name="false" → true
      // 这一跳在标记那侧原地不动，property 不变、watch 不跳，受控开关永远推不开。
      if (v)
        host.setAttribute(name, '')
      // 假值分两种写法，取决于元素怎么声明这个属性：
      // · 声明了自定义转换器（本仓的三态转换器）的，写 name="false"——
      //   摘掉属性在三态语义里是"没指定"，会落回默认值，缺省为真的开关因此永远关不掉；
      // · 用 Lit 自带 Boolean 转换器的，只能摘掉属性——它判的是 v !== null，
      //   写 "false" 反而成了真。
      else if (hasCustomConverter(host, k))
        host.setAttribute(name, 'false')
      else
        host.removeAttribute(name)
      continue
    }
    host.setAttribute(kebab(k), String(v))
  }
}

/**
 * 夹具带了全局配置时外包一层 <xh-config>，locale、size、translations 写在这一层上。
 * <xh-config> 不收 disabled：作用域禁用在 Web Components 里由字段集这类作用域经 xhConfig 压下来，
 * 走的是同一条祖先链解析，这里给这一层的 xhConfig 补上 disabled，代替字段集给出的那份。
 */
function configScope(config: Readonly<Record<string, unknown>>): HTMLElement {
  const scope = document.createElement('xh-config') as HTMLElement & XhConfig & { readonly xhConfig: XhConfig }
  const { disabled, ...rest } = config
  Object.assign(scope, rest)
  if (disabled !== undefined) {
    const own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(scope), 'xhConfig')!.get!
    Object.defineProperty(scope, 'xhConfig', { get: () => ({ ...own.call(scope), disabled }) })
  }
  return scope
}

/** settle 最多刷这么多轮；宿主一直自排新一轮时到此为止，不吊死。 */
const MAX_SETTLE_ROUNDS = 10

export function createWcHarness(): AdapterHarness {
  let host: Updatable | null = null
  let scope: HTMLElement | null = null
  let events: AdapterEvent[] = []
  const onEvent = (e: Event): void => {
    // 只收组件派发的语义事件（CustomEvent），冒泡上来的原生事件不算
    if (!(e instanceof CustomEvent))
      return
    events.push({ type: e.type, detail: e.detail })
  }

  /**
   * 一路刷到 DOM 不再动为止。
   *
   * 单等一次 updateComplete 只覆盖当下排着的那一轮。机器的 flush 效应要等这一轮渲染完才跑，
   * 跑完写回 context 又排下一轮，需要几轮取决于组件。停在中间那一轮，快照就少了后面几轮
   * 才写上去的属性。
   *
   * 改成看 DOM 还动不动：动就再等一轮。观察 document.body 是为了连传送到宿主外面的浮层
   * 一起看住。上限只是防死循环用的保险。
   */
  const settle = async (): Promise<void> => {
    const el = host
    if (el === null)
      return
    const observer = new MutationObserver(() => {})
    observer.observe(document.body, { attributes: true, childList: true, subtree: true, characterData: true })
    try {
      for (let round = 0; round < MAX_SETTLE_ROUNDS; round++) {
        // 让出一次微任务，等这一拍派出去的效应先把新一轮更新排上队
        await Promise.resolve()
        // resolve 成 false 表示更新途中又排了新一轮，接着等下一轮
        for (let self = 0; self < MAX_SETTLE_ROUNDS && !(await el.updateComplete); self++) { /* 等到不再自排新一轮 */ }
        await Promise.resolve()
        if (observer.takeRecords().length === 0)
          return
      }
    }
    finally {
      observer.disconnect()
    }
  }

  return {
    adapterName: 'wc',
    async mount(fixture: Fixture) {
      // 一个 harness 同时只挂一份：上一条轨迹超时后没走到卸载，它那份还挂着，先卸掉再挂新的
      if (host)
        await this.unmount()
      const el = document.createElement(`xh-${fixture.component}`) as Updatable
      // 写进具名插槽的节点没有插槽可进：按文档序摆在 root 之前，仍是宿主的直接子节点
      // （table 的工具条在三侧都渲成 role=grid 的兄弟）；标了 slotAfter 的摆在 root 之后
      const slotted = fixture.tree.children?.filter(c => rendersHere(c) && c.slot != null) ?? []
      for (const node of slotted.filter(c => !c.slotAfter))
        el.appendChild(renderNode(node, document))
      el.appendChild(renderNode(fixture.tree, document))
      for (const node of slotted.filter(c => c.slotAfter))
        el.appendChild(renderNode(node, document))
      applyInputs(el, fixture.props as Record<string, unknown>)
      for (const t of PUBLIC_EVENTS) el.addEventListener(t, onEvent)
      if (fixture.config) {
        scope = configScope(fixture.config)
        scope.appendChild(el)
        attachHost(scope, document, fixture.within)
      }
      else {
        attachHost(el, document, fixture.within)
      }
      await el.updateComplete
      host = el
      return { root: el }
    },
    async setProps(next) {
      applyInputs(host!, next as Record<string, unknown>)
      await settle()
    },
    async flush() {
      await settle()
    },
    drainEvents() {
      const e = events
      events = []
      return e
    },
    async unmount() {
      // 外包的 <xh-config> 与测试容器连同宿主一起摘
      detachHost(scope ?? host)
      host?.remove()
      host = null
      scope = null
      events = []
    },
  }
}
