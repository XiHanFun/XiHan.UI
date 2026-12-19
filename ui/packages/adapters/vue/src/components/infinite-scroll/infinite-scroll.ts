/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { InfiniteScrollApi, InfiniteScrollEdge, InfiniteScrollSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { provideInfiniteScroll, useInfiniteScrollContext } from './context'
import { useInfiniteScroll } from './use-infinite-scroll'

type InfiniteScrollProps = InfiniteScrollSchema['props']

/** 默认插槽的载荷：取数所处的阶段，以及正在取数与已关闭两个状态。 */
export type InfiniteScrollRootSlotProps = Pick<InfiniteScrollApi, 'phase' | 'loading' | 'disabled'>

/** 根节点是列表的外壳，状态挂在它上面；滚动本身经浏览器原生通路，组件不接管。 */
export const XhInfiniteScrollRoot = defineComponent({
  name: 'XhInfiniteScrollRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    distance: { type: Number },
    disabled: { type: Boolean, default: undefined },
    loading: { type: Boolean, default: undefined },
    /** 取数的那一头：end 在末尾往后取，start 在开头往前取、取数期间保住视口。 */
    edge: { type: String as PropType<InfiniteScrollEdge> },
    /** 裁剪出可视区的滚动容器，默认即整页滚动；distance 的提前量扩展的正是这块区域。 */
    target: { type: Object as PropType<HTMLElement | null> },
  },
  emits: {
    'load-more': () => true,
  },
  slots: Object as SlotsType<{
    default?: (props: InfiniteScrollRootSlotProps) => VNode[]
  }>,
  // 把 load-more 转成 Vue 事件，起机器并提供上下文，渲染根节点；目标容器取响应式的 target
  setup(props, { slots, emit }) {
    const notify: InfiniteScrollProps['onLoadMore'] = () => emit('load-more')
    // 传响应式 props 对象本身而非快照，供机器每次读时重新展开
    const ctx = useInfiniteScroll(props as InfiniteScrollProps, notify, () => props.target ?? null)
    provideInfiniteScroll(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      phase: ctx.api.value.phase,
      loading: ctx.api.value.loading,
      disabled: ctx.api.value.disabled,
    }))
  },
})

/**
 * 取下一页的按钮：与哨兵是同一条通路的两个入口。
 * 读屏在虚拟光标模式下不产生滚动事件，哨兵路径无法触及，该按钮是它的键盘等价通路。
 * 文案写在插槽中，组件不代填。
 */
export const XhInfiniteScrollLoadMoreTrigger = defineComponent({
  name: 'XhInfiniteScrollLoadMoreTrigger',
  // 取上下文，渲染取下一页的按钮
  setup(_, { slots }) {
    const ctx = useInfiniteScrollContext()
    return () => h(
      'button',
      ctx.api.value.getLoadMoreTriggerProps(),
      slots.default?.(),
    )
  },
})

/** 放置在列表末尾的哨兵，进入可视区即报告应取下一页。 */
export const XhInfiniteScrollSentinel = defineComponent({
  name: 'XhInfiniteScrollSentinel',
  // 取上下文，渲染哨兵并把节点登记给机器去观察
  setup(_, { slots }) {
    const ctx = useInfiniteScrollContext()
    return () => h('div', {
      ...ctx.api.value.getSentinelProps(),
      ref: (el: unknown) => { ctx.sentinelRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhInfiniteScrollLoadMoreTriggerProps = PropsOf<typeof XhInfiniteScrollLoadMoreTrigger>
export type XhInfiniteScrollRootProps = PropsOf<typeof XhInfiniteScrollRoot>
export type XhInfiniteScrollSentinelProps = PropsOf<typeof XhInfiniteScrollSentinel>
