/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// hideOutside：沿每个 target 到 body 的祖先链逐层把其余兄弟设 aria-hidden，背景对辅助技术隐藏。
//
// 只打 aria-hidden，不打 inert：inert 会让浏览器把被罩住的整棵子树（通常是整个应用根）的样式重算一遍，
// 几千个节点的页面上开、关各要几十毫秒；aria-hidden 不进样式计算，开销与页面大小无关。键盘由焦点域
// 收在浮层里，指针由遮罩（或模态底板）拦下。
import type { RuntimeConfig } from '../../runtime-config'
import type { Cleanup } from '../../types'
import { DATA_INERT_EXEMPT } from '../../constants'
import { isElement, isHTMLElement } from '../../guards'
import { getAriaHiddenRegistry } from './aria-hidden-registry'

/** 默认豁免选择器。 */
const DEFAULT_EXEMPT_SELECTORS = [`[${DATA_INERT_EXEMPT}]`]

/**
 * 不藏的兄弟：脚本与样式这类不进无障碍树的节点，以及实时区域——藏起来的实时区域不再播报，
 * 模态浮层开着时页面上的状态提示、读屏播报都会哑掉。
 */
const UNHIDDEN_SELECTOR = 'script, style, template, link, meta, output, [aria-live], [role="status"], [role="alert"], [role="log"]'

export interface HideOutsideOptions {
  /** 追加豁免选择器（经 RuntimeConfig 扩展）。 */
  exemptSelectors?: string[]
}

/**
 * 从 body 沿各 target 的祖先链往下走，把链上每一层里既不在链上、也不豁免的兄弟设为 aria-hidden="true"。
 * aria-hidden 经 per-document 引用计数表施加，多层同时罩住同一元素时按计数叠加，
 * 最后一次撤销才写回该元素被接管前的原始值，因此各层的拆除顺序不影响还原结果。
 * @param getTargets 每次重算时求值一次；必须包含所有 branch 节点与栈中位于自己之上
 * 的层，漏传会误伤 portal 出去的嵌套浮层。晚于本次调用才挂载的节点也要能被算进来，
 * 所以取的是函数而不是数组。
 * @param config 提供同一运行时的 Scope 与 LayerRegistry；层栈变化会触发重算。
 * @param options 背景失活选项。
 * @returns Cleanup：撤销本次施加的全部藏起要求并停止监控，重复调用只生效一次。
 */
export function hideOutside(
  getTargets: () => Element[],
  config: Pick<RuntimeConfig, 'scope' | 'layerRegistry'>,
  options: HideOutsideOptions = {},
): Cleanup {
  const { scope, layerRegistry } = config
  const doc = scope.getDoc()
  // 引用计数表是按 document 建的，层注册表必须属于同一个 document
  if (layerRegistry.ownerDocument !== doc)
    throw new Error('[xh] hideOutside 的 layerRegistry 必须属于 Scope 的 Document')
  const win = scope.getWin()
  const body = doc.body
  // 没有 body 就没有可藏的背景
  if (!body)
    throw new Error('[xh] hideOutside 的 Document 没有 body')
  const MutationObserver = win.MutationObserver
  // 需要所属 Window 的 MutationObserver 监视背景变化
  if (typeof MutationObserver !== 'function')
    throw new Error('[xh] hideOutside 所属 Window 不支持 MutationObserver')
  const ariaHidden = getAriaHiddenRegistry(doc)
  const exemptSelector = [...DEFAULT_EXEMPT_SELECTORS, ...(options.exemptSelectors ?? [])].join(',')

  // 本次调用当前持有藏起要求的元素。
  const held = new Set<HTMLElement>()
  // 上次重算向下走过的容器；只有它们的直接子节点增删才会改变结果。
  let walked = new Set<Node>()

  // 本次调用对元素登记一次藏起；已经持有就不重复登记。
  const acquire = (el: HTMLElement): void => {
    if (held.has(el))
      return
    held.add(el)
    ariaHidden.acquire(el)
  }

  // 释放本次调用对元素的藏起；本来就没持有就忽略。
  const release = (el: HTMLElement): void => {
    if (!held.delete(el))
      return
    ariaHidden.release(el)
  }

  /** 文档里当前带豁免标记的元素。 */
  const exemptNodes = (): Element[] =>
    Array.from(body.querySelectorAll(exemptSelector))

  /** 各节点到 body 的祖先链的并集。 */
  const chainOf = (nodes: readonly Element[]): Set<Element> => {
    const chain = new Set<Element>()
    // 逐个节点向上走到 body，把沿途的祖先都记进链里
    for (const node of nodes) {
      let cursor: Element | null = node
      // 走到 body 或遇到已记过的祖先就停
      while (cursor && !chain.has(cursor)) {
        chain.add(cursor)
        // 到 body 为止，不再往上
        if (cursor === body)
          break
        cursor = cursor.parentElement
      }
    }
    return chain
  }

  /** 按当前 targets 重算应罩住的集合，与已持有的集合做差分，多退少补。 */
  const sync = (): void => {
    const targets = getTargets()
    // target 必须与 Scope 同属一个 Document
    if (targets.some(target => !isElement(target) || target.ownerDocument !== doc))
      throw new Error('[xh] hideOutside 的 target 必须属于 Scope 的 Document')
    // 豁免节点与 target 一样要留出通路：它们的祖先只递归、不整块藏起
    const exempt = exemptNodes()
    const chain = chainOf([...targets, ...exempt])
    const stop = new Set<Element>([...targets, ...exempt])
    const next = new Set<HTMLElement>()
    const nextWalked = new Set<Node>()

    /** 从 parent 往下走：链上的子节点继续往里走，链外的兄弟进入待藏集合。 */
    const walk = (parent: Element): void => {
      nextWalked.add(parent)
      // 逐个子节点判断
      for (const child of Array.from(parent.children)) {
        // 在祖先链上：是通路，不整块藏起
        if (chain.has(child)) {
          // 走到 target 本身即止，其内部一律不动
          if (!stop.has(child))
            walk(child)
        }
        else if (isHTMLElement(child) && !child.matches(exemptSelector) && !child.matches(UNHIDDEN_SELECTOR)) {
          next.add(child)
        }
      }
    }
    // body 自己就是 target 或豁免节点：没有背景可藏
    if (!stop.has(body))
      walk(body)

    // 上次藏起而这次不再需要的：释放
    for (const el of Array.from(held)) {
      if (!next.has(el))
        release(el)
    }
    // 这次需要藏起的：登记（已持有的会被忽略）
    for (const el of next) acquire(el)
    walked = nextWalked

    // aria-hidden 不像 inert 那样让浏览器把焦点从藏起的子树里收走：焦点还留在背景里（展开中才切成模态之类）
    // 就照 inert 的样子放掉，免得停在读屏读不到的地方；之后再往背景里塞焦点，由焦点域拉回
    const active = doc.activeElement
    // 焦点还在要被藏起的背景里：把它放掉
    if (active && active !== body && isHTMLElement(active)) {
      // 逐个待藏元素看是否包含焦点
      for (const el of next) {
        // 焦点在这个元素里：失焦并停止检查
        if (el.contains(active)) {
          active.blur()
          break
        }
      }
    }
  }

  /** 增删的节点里是否带豁免标记（含其后代）。 */
  const touchesExempt = (nodes: NodeList): boolean =>
    Array.from(nodes).some(node =>
      isElement(node) && (node.matches(exemptSelector) || node.querySelector(exemptSelector) != null),
    )

  // 祖先链任一层增删子节点、豁免节点增删、层栈变动都重算一次；其余链外子树要么整块已
  // 藏起、要么在 target 内，它们的变动改不了结果，回调里筛一遍就跳过。
  // 构造器严格取自 Scope Window：跨 iframe 时使用 ambient 构造器不会收到目标文档的变更。
  const observer = new MutationObserver((records) => {
    // 只有祖先链上的容器增删子节点或豁免节点增删才需要重算
    if (records.some(record =>
      walked.has(record.target) || touchesExempt(record.addedNodes) || touchesExempt(record.removedNodes),
    )) {
      sync()
    }
  })
  let unsubscribe: Cleanup = () => {}
  // 先开始监视并订阅层栈变化，再算第一次；中途出错要把已做的撤干净再抛出
  try {
    observer.observe(body, { childList: true, subtree: true })
    unsubscribe = layerRegistry.subscribe(() => sync())
    sync()
  }
  catch (error) {
    observer.disconnect()
    unsubscribe()
    // 失败回滚：释放已经登记的藏起
    for (const el of Array.from(held)) release(el)
    throw error
  }

  let disposed = false
  return () => {
    // 重复调用只生效一次
    if (disposed)
      return
    disposed = true
    observer.disconnect()
    unsubscribe()
    // 撤销本次施加的全部藏起
    for (const el of Array.from(held)) release(el)
  }
}
