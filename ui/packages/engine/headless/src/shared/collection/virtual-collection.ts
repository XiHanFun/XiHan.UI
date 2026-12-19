/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 集合组件与 Virtualizer 的共享数据导航协议：语义按完整集合计算，DOM 只负责承载当前窗口。

import type { NavIntent } from '@xihan-ui/core'
import type { CollectionVirtualizer } from '../../virtualizer/index'
import { matchTypeaheadIndex, stepIndex } from '@xihan-ui/core'

export interface VirtualCollectionOptions<T> {
  value: (item: T) => string
  disabled?: (item: T) => boolean
  loop?: boolean
}

export interface VirtualCollectionTarget<T> {
  index: number
  item: T
  value: string
}

/** 接了虚拟列表就必须同时给完整 collection：只有它知道有哪些条目。 */
export function assertVirtualizerCollection(component: string, virtualizer: CollectionVirtualizer | undefined, hasCollection: boolean): void {
  if (virtualizer && !hasCollection)
    throw new Error(`[xh] ${component} 接入 CollectionVirtualizer 时必须提供 collection`)
}

/** 虚拟列表报的总数必须等于语义条目数，否则按下标滚动与聚焦会落到别的条目上。 */
export function assertVirtualizerCount(component: string, virtualizer: CollectionVirtualizer | undefined, count: number): void {
  if (virtualizer && virtualizer.count !== count)
    throw new RangeError(`[xh] ${component} 的 CollectionVirtualizer.count 必须等于 ${count}，实际为 ${virtualizer.count}`)
}

/**
 * 渲染时一次核完上面两条，给虚拟列表包在组件外面的用：条数由宿主先算好，渲染当时就该对得上。
 * 虚拟列表嵌在组件里面、条数取自组件算出的条目时（穿梭框的两侧），条数要等组件渲染完才跟上，
 * 渲染时只核 collection，条数留到按下标滚动与聚焦之前再核。
 */
export function assertCollectionVirtualizer(
  component: string,
  virtualizer: CollectionVirtualizer | undefined,
  count: number,
  hasCollection: boolean,
): void {
  assertVirtualizerCollection(component, virtualizer, hasCollection)
  assertVirtualizerCount(component, virtualizer, count)
}

/** 按完整数据序求方向键目标；禁用项跳过，Home / End 与回绕语义与 DOM 导航一致。 */
export function virtualCollectionTarget<T>(
  items: readonly T[],
  from: string | null,
  intent: NavIntent,
  options: VirtualCollectionOptions<T>,
): VirtualCollectionTarget<T> | null {
  const fromIndex = from == null ? -1 : items.findIndex(item => options.value(item) === from)
  const index = stepIndex(items.length, fromIndex, intent, {
    loop: options.loop,
    skip: options.disabled ? i => options.disabled!(items[i]!) : undefined,
  })
  // 没有可去的条目（全部禁用，或不回绕时已到头）
  if (index < 0)
    return null
  const item = items[index]!
  return { index, item, value: options.value(item) }
}

/** 数据条目上的连打检索，规则即 Core 的 matchTypeaheadIndex：普通前缀允许命中当前项，同一字符连打从下一项轮换。 */
export function virtualCollectionMatch<T>(
  items: readonly T[],
  from: string | null,
  query: string,
  options: VirtualCollectionOptions<T> & { text: (item: T) => string },
): VirtualCollectionTarget<T> | null {
  // 没有条目或检索串为空：不命中
  if (!items.length || !query)
    return null
  const fromIndex = from == null ? -1 : items.findIndex(item => options.value(item) === from)
  const { disabled } = options
  const index = matchTypeaheadIndex(items.length, fromIndex, query, i => options.text(items[i]!), disabled && (i => disabled(items[i]!)))
  // 没有命中的条目
  if (index < 0)
    return null
  const item = items[index]!
  return { index, item, value: options.value(item) }
}

/** 虚拟列表里 DOM 条数不等于语义总数，集合条目必须显式报告其全局位置。 */
export function virtualCollectionAria(
  index: number | undefined,
  count: number,
): { 'aria-posinset'?: number, 'aria-setsize'?: number } {
  return index == null || index < 0
    ? {}
    : { 'aria-posinset': index + 1, 'aria-setsize': count }
}
