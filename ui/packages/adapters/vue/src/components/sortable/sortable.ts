/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction } from '@xihan-ui/core'
import type { SortableItemState, SortableMode, SortableSchema, SortableTranslations } from '@xihan-ui/headless'
import type { SortableAxis } from '@xihan-ui/pointer'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideSortable, useSortableContext } from './context'
import { useSortable } from './use-sortable'

type SortableProps = SortableSchema['props']

/** 默认插槽的载荷：逐项呈现状态与整体拖动态。 */
export interface SortableRootSlotProps {
  items: SortableItemState[]
  dragging: boolean
  activeId: string | null
  from: number
  to: number
  mode: SortableMode | null
}

/** 每一项的插槽载荷。`dragging` 表示该项正被拖动，而不是列表中有任意项在拖动。 */
export interface SortableItemSlotProps {
  dragging: boolean
  index: number
}

export const XhSortableRoot = defineComponent({
  name: 'XhSortableRoot',
  props: {
    ids: { type: Array as PropType<string[]>, default: () => [] },
    orientation: { type: String as PropType<SortableAxis> },
    dir: { type: String as PropType<Direction> },
    disabled: Boolean,
    activationDistance: { type: Number },
    autoScroll: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<SortableTranslations>> },
    /** 所在的组：同一文档里 group 相同的列表可以互相拖入拖出。 */
    group: { type: String },
    /** 这个列表在组里的标识，写了 group 就必须写。 */
    listId: { type: String },
  },
  // sort 携带 { from, to, id, ids }，update:ids 携带重排好的裸数组，可直接 v-model:ids
  emits: {
    'sort': (_details: PayloadOf<SortableProps, 'onSort'>) => true,
    'update:ids': (_ids: PayloadOf<SortableProps, 'onSort'>['ids']) => true,
    // 落进同组另一个列表：由源列表发一次，两个列表的新顺序都在载荷里，写回归宿主
    'transfer': (_details: PayloadOf<SortableProps, 'onTransfer'>) => true,
    'drag-start': (_details: PayloadOf<SortableProps, 'onDragStart'>) => true,
    'drag-end': (_details: PayloadOf<SortableProps, 'onDragEnd'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: SortableRootSlotProps) => VNode[]
  }>,
  // 依次做：包装排序通知（同时发 sort 与 update:ids）、接上禁用来源、建机器并提供给子部件、渲染容器
  setup(props, { slots, emit }) {
    const notifySort: SortableProps['onSort'] = (details) => {
      emit('sort', details)
      emit('update:ids', details.ids)
    }
    useFieldsetDisabled()
    const ctx = useSortable(
      withXhConfig('sortable', props) as SortableProps,
      notifySort,
      details => emit('transfer', details),
      details => emit('drag-start', details),
      details => emit('drag-end', details),
    )
    provideSortable(ctx)

    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: ctx.rootRef,
    }, slots.default?.({
      items: ctx.api.value.items,
      dragging: ctx.api.value.dragging,
      activeId: ctx.api.value.activeId,
      from: ctx.api.value.from,
      to: ctx.api.value.to,
      mode: ctx.api.value.mode,
    }))
  },
})

export const XhSortableItem = defineComponent({
  name: 'XhSortableItem',
  props: {
    /** 项标识，与 `ids` 中的值一一对应。 */
    itemId: { type: String, required: true },
    /** 单独禁用该项。整份 `disabled` 在 Root 上，该项是项级的。 */
    disabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: (props: SortableItemSlotProps) => VNode[]
  }>,
  // 按 itemId 取本项的拖动状态与下标交给插槽；itemId 不在 ids 里时下标给 -1
  setup(props, { slots }) {
    const ctx = useSortableContext()
    const state = computed(() => ctx.api.value.items.find(item => item.id === props.itemId))
    return () => h(
      'div',
      ctx.api.value.getItemProps({ id: props.itemId, disabled: props.disabled }),
      slots.default?.({
        dragging: state.value?.dragging ?? false,
        index: state.value?.index ?? -1,
      }),
    )
  },
})

export const XhSortableItemDragTrigger = defineComponent({
  name: 'XhSortableItemDragTrigger',
  props: {
    /** 项标识，与 `ids` 中的值一一对应。 */
    itemId: { type: String, required: true },
    /** 单独禁用该项。整份 `disabled` 在 Root 上，该项是项级的。 */
    disabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
  }>,
  // 拖动把手：指针与键盘都从它拾起这一项
  setup(props, { slots }) {
    const ctx = useSortableContext()
    return () => h(
      'button',
      ctx.api.value.getItemDragTriggerProps({ id: props.itemId, disabled: props.disabled }),
      slots.default?.(),
    )
  },
})

/**
 * 落点线：拖动中绘制在松手后该项将插入的缝隙上，落点与起点同一位置时不在场。
 *
 * 它是容器的绝对定位子节点，写在 Root 中、排在末项之后：这样才绘制在各项之上。
 */
export const XhSortableDropIndicator = defineComponent({
  name: 'XhSortableDropIndicator',
  // 渲染落点线节点，位置与显隐由 connect 给
  setup() {
    const ctx = useSortableContext()
    return () => h('div', ctx.api.value.getDropIndicatorProps())
  },
})

/**
 * 拖动过程的读屏播报区，视觉上不可见。
 *
 * 放进列表中即可，位置不限。它必须在拖动开始之前就在 DOM 上：
 * 读屏不播报后插入的节点，等到拾起才渲染等于没有。
 */
export const XhSortableLiveRegion = defineComponent({
  name: 'XhSortableLiveRegion',
  // 播报区常驻，文本取机器里的 announcement
  setup() {
    const ctx = useSortableContext()
    return () => h(
      'div',
      ctx.api.value.getLiveRegionProps(),
      ctx.service.context.get('announcement'),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhSortableDropIndicatorProps = PropsOf<typeof XhSortableDropIndicator>
export type XhSortableItemProps = PropsOf<typeof XhSortableItem>
export type XhSortableItemDragTriggerProps = PropsOf<typeof XhSortableItemDragTrigger>
export type XhSortableLiveRegionProps = PropsOf<typeof XhSortableLiveRegion>
export type XhSortableRootProps = PropsOf<typeof XhSortableRoot>
