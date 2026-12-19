/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 条目到达：首帧就在的内容不播进场，之后同一批新到的条目按到达顺序错开。
//
// 进场只属于「用户操作或新数据带来的出现」。列表首次渲染时已有的条目（历史消息、打开时已有的结果）
// 直接呈现；之后新到的条目播进场，同一批里按到达顺序错开，不按 DOM 位置——排在第 6 位的新通知
// 不该先等 5 个错开步长。

/** 不播进场的标记：皮肤把进场关键帧写在 `:not([data-instant])` 下。 */
export const INSTANT_ATTR = 'data-instant'

/** 同一批新到条目的错开序号，0 起；皮肤写 `animation-delay: calc(var(--xh-_stagger-index, 0) * var(--xh-motion-stagger-step))`。 */
export const STAGGER_INDEX_PROPERTY = '--xh-_stagger-index'

/** 错开序号的封顶：一批来得再多，最后一条也只等这么多个步长。 */
export const STAGGER_CAP = 4

export interface TrackArrivalsOptions {
  /** 条目选择器：容器里匹配它的元素算一个条目，可以不是直接子节点。 */
  item: string
  /**
   * 开始时已在的条目怎么算：`'instant'`（缺省）属于首帧、打上 data-instant 不播进场；
   * `'arrive'` 算作第一批到达，照常进场并按顺序错开——通知这类「每一条都是一件新事」的条目用它。
   */
  initial?: 'instant' | 'arrive'
  /**
   * 撤掉 `hidden` 重新露出来的条目怎么算：`'arrive'`（缺省）算新到，照常进场并错开；
   * `'instant'` 算同一批已有内容换了显隐，打上 data-instant 直接呈现——检索过滤这类随输入即时换一批结果的集合用它，
   * 逐键重播进场会让列表一直在动、读不稳。新插进 DOM 的条目不受影响，照常算新到。
   */
  reveal?: 'arrive' | 'instant'
}

/**
 * 盯住容器里的条目到达。
 *
 * 开始时已在的条目打上 `data-instant`：它们属于首帧，进场不播（`initial: 'arrive'` 时改算第一批到达）。
 * 之后每一批到达——插入 DOM，或撤掉 `hidden` 重新露出来（露出来时 CSS 动画会从头播）——按文档顺序排号，写进私有槽
 * `--xh-_stagger-index`（封顶 {@link STAGGER_CAP}），并撤掉它身上可能带着的 `data-instant`。
 * `reveal: 'instant'` 时重新露出来的条目改打 `data-instant`，不算到达。
 * 同一次 DOM 变更回调收到的算同一批：框架一次提交插入的条目落在同一个微任务里。
 *
 * 标记在插入所在的微任务里写好，赶在样式计算之前，进场动画按新的序号起播。
 * 返回停止观察的函数。
 */
export function trackArrivals(container: Element, options: TrackArrivalsOptions): () => void {
  const { item } = options
  const present = [...container.querySelectorAll(item)]
  // 首批条目：initial 为 arrive 时算第一批到达播进场，否则打 data-instant 直接呈现
  if (options.initial === 'arrive')
    arrive(present)
  else present.forEach(el => el.setAttribute(INSTANT_ATTR, ''))

  const win = container.ownerDocument.defaultView
  const Observer = win?.MutationObserver
  // 没有 MutationObserver：不盯后续到达
  if (typeof Observer !== 'function')
    return () => {}

  const observer = new Observer((records) => {
    const inserted = new Set<Element>()
    const revealed = new Set<Element>()
    // 把 node 自己以及子孙里匹配条目选择器的元素收进 into
    const collect = (node: Node, into: Set<Element>): void => {
      // 不是元素节点
      if (node.nodeType !== 1)
        return
      const el = node as Element
      // 自己匹配条目选择器
      if (el.matches(item))
        into.add(el)
      // 子孙里匹配的也收
      for (const inner of el.querySelectorAll(item))
        into.add(inner)
    }
    // 逐条处理变更记录：节点增删收新插入的，hidden 被撤掉的收重新露出的
    for (const record of records) {
      // 节点增删：只看新增的
      if (record.type === 'childList')
        record.addedNodes.forEach(node => collect(node, inserted))
      else if (record.oldValue !== null && !(record.target as Element).hasAttribute('hidden'))
        // hidden 被撤掉（旧值有、现在没了）：条目重新露出
        collect(record.target, revealed)
    }
    const visible = (el: Element): boolean => el.isConnected && container.contains(el) && !el.closest('[hidden]')
    const arrived = options.reveal === 'instant' ? inserted : new Set([...inserted, ...revealed])
    // reveal 为 instant：重新露出的条目不播进场，打 data-instant 直接呈现
    if (options.reveal === 'instant') {
      for (const el of revealed) {
        // 同批里新插入的已算到达，不重复打标
        if (!inserted.has(el) && visible(el))
          el.setAttribute(INSTANT_ATTR, '')
      }
    }
    arrive([...arrived]
      .filter(visible)
      .sort((a, b) => (a.compareDocumentPosition(b) & 4 /* DOCUMENT_POSITION_FOLLOWING */ ? -1 : 1)))
  })
  observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true })
  return () => observer.disconnect()
}

/** 一批到达：按给定顺序排号，撤掉首帧标记。 */
function arrive(batch: readonly Element[]): void {
  batch.forEach((el, index) => {
    el.removeAttribute(INSTANT_ATTR)
    ;(el as HTMLElement).style.setProperty(STAGGER_INDEX_PROPERTY, String(Math.min(index, STAGGER_CAP)))
  })
}
