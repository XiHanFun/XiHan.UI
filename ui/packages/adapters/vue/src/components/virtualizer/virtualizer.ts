/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { VirtualizerAnchor, VirtualizerApi, VirtualizerRangeChangeDetails, VirtualizerSchema, VirtualizerScrollContainer } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import { provideVirtualizer, useVirtualizerContext } from './context'
import { useVirtualizer } from './use-virtualizer'

type VirtualizerProps = VirtualizerSchema['props']

/** 默认插槽的载荷：当前应渲染的条目与总长、可视区首末下标与滚动态，以及滚动与测量尺寸的动作。 */
export type VirtualizerRootSlotProps = Pick<
  VirtualizerApi,
  | 'virtualItems'
  | 'totalSize'
  | 'startIndex'
  | 'endIndex'
  | 'scrolling'
  | 'lanes'
  | 'collectionVirtualizer'
  | 'scrollToIndex'
  | 'measureElement'
  | 'measure'
>

export const XhVirtualizerRoot = defineComponent({
  name: 'XhVirtualizerRoot',
  // 有机器与 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    count: { type: Number },
    estimateSize: { type: [Number, Function] as PropType<number | ((index: number) => number)> },
    overscan: { type: Number },
    orientation: { type: String as PropType<VirtualizerSchema['props']['orientation']> },
    gap: { type: Number },
    getItemKey: { type: Function as PropType<(index: number) => string | number> },
    scrollMargin: { type: Number },
    paddingStart: { type: Number },
    paddingEnd: { type: Number },
    lanes: { type: Number },
    viewportTabIndex: { type: Number },
    scrollContainer: { type: String as PropType<VirtualizerScrollContainer> },
    anchor: { type: String as PropType<VirtualizerAnchor> },
    stickyIndices: { type: Array as PropType<number[]> },
    estimateFromMeasured: { type: Boolean, default: undefined },
  },
  // change 携带当前该渲染哪些条目的详情
  emits: {
    'range-change': (_details: PayloadOf<VirtualizerProps, 'onRangeChange'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: VirtualizerRootSlotProps) => VNode[]
  }>,
  // 依次做：把区间变化转成组件事件、建机器并提供给子部件、渲染根并经默认插槽交出窗口条目、总长与命令式方法
  setup(props, { slots, emit }) {
    const notify: VirtualizerProps['onRangeChange'] = (details: VirtualizerRangeChangeDetails) => emit('range-change', details)
    const ctx = useVirtualizer(props as VirtualizerProps, notify)
    provideVirtualizer(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      virtualItems: ctx.api.value.virtualItems,
      totalSize: ctx.api.value.totalSize,
      startIndex: ctx.api.value.startIndex,
      endIndex: ctx.api.value.endIndex,
      scrolling: ctx.api.value.scrolling,
      lanes: ctx.api.value.lanes,
      collectionVirtualizer: ctx.api.value.collectionVirtualizer,
      scrollToIndex: ctx.api.value.scrollToIndex,
      measureElement: ctx.api.value.measureElement,
      measure: ctx.api.value.measure,
    }))
  },
})

export const XhVirtualizerViewport = defineComponent({
  name: 'XhVirtualizerViewport',
  // 取虚拟化上下文，渲染视口并把节点交给机器
  setup(_, { slots }) {
    const ctx = useVirtualizerContext()
    // 视口节点经 ref 交给机器，由内核在效应里接上
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: ctx.viewportRef,
    }, slots.default?.())
  },
})

export const XhVirtualizerContent = defineComponent({
  name: 'XhVirtualizerContent',
  // 取虚拟化上下文，渲染内容层并把节点交给机器
  setup(_, { slots }) {
    const ctx = useVirtualizerContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      ref: ctx.contentRef,
    }, slots.default?.())
  },
})

export const XhVirtualizerItem = defineComponent({
  name: 'XhVirtualizerItem',
  props: {
    /** 该节点的下标。 */
    value: { type: [Number, String] as PropType<number | string>, required: true },
    /** 是否把真实尺寸回传给内核；未开启时条目尺寸按 estimateSize 计算。 */
    measure: { type: Boolean, default: undefined },
  },
  // 依次做：取虚拟化上下文、渲染条目外壳并向机器登记节点、挂载与更新后按需回传真实尺寸、卸载前注销
  setup(props, { slots }) {
    const ctx = useVirtualizerContext()
    const el = ref<HTMLElement | null>(null)
    let registeredIndex: number | null = null

    // 条目节点的 ref 回调：节点出现、下标变化或卸载时更新机器里的节点登记
    const bindItem = (value: unknown): void => {
      const node = value as HTMLElement | null
      const next = Number(props.value)
      // 之前登记过，而节点没了或下标变了：先注销旧下标
      if (registeredIndex != null && (node == null || registeredIndex !== next))
        ctx.api.value.registerItemElement(registeredIndex, null)
      registeredIndex = node == null ? null : next
      el.value = node
      // 有新节点：按当前下标登记
      if (node)
        ctx.api.value.registerItemElement(next, node)
    }

    // 在挂载与更新后量尺寸，此时节点已落进 DOM
    const report = (): void => {
      // 没开 measure：尺寸按估算值计算，不回传
      if (props.measure)
        ctx.api.value.measureElement(el.value)
    }
    onMounted(report)
    onUpdated(report)
    onBeforeUnmount(() => {
      // 卸载前注销登记的节点
      if (registeredIndex != null)
        ctx.api.value.registerItemElement(registeredIndex, null)
    })

    return () => h('div', {
      ...ctx.api.value.getItemProps({ index: Number(props.value) }),
      ref: bindItem,
    }, slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhVirtualizerContentProps = PropsOf<typeof XhVirtualizerContent>
export type XhVirtualizerItemProps = PropsOf<typeof XhVirtualizerItem>
export type XhVirtualizerRootProps = PropsOf<typeof XhVirtualizerRoot>
export type XhVirtualizerViewportProps = PropsOf<typeof XhVirtualizerViewport>
