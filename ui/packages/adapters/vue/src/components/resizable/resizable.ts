/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction } from '@xihan-ui/core'
import type { ResizableDimensions, ResizableOffset, ResizableSchema, ResizableTranslations } from '@xihan-ui/headless'
import type { ResizeEdge } from '@xihan-ui/pointer'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideResizable, useResizableContext } from './context'
import { useResizable } from './use-resizable'

type ResizableProps = ResizableSchema['props']

/** 默认插槽的载荷：当前尺寸、位移与调整态。 */
export interface ResizableRootSlotProps {
  dimensions: ResizableDimensions
  offset: ResizableOffset
  resizing: boolean
  activeEdge: ResizeEdge | null
}

export const XhResizableRoot = defineComponent({
  name: 'XhResizableRoot',
  props: {
    dimensions: { type: Object as PropType<ResizableDimensions> },
    defaultDimensions: { type: Object as PropType<ResizableDimensions> },
    minWidth: { type: Number },
    minHeight: { type: Number },
    maxWidth: { type: Number },
    maxHeight: { type: Number },
    aspectRatio: { type: Number },
    step: { type: Number },
    keyboardStep: { type: Number },
    keyboardLargeStep: { type: Number },
    edges: { type: Array as PropType<ResizeEdge[]> },
    disabled: Boolean,
    dir: { type: String as PropType<Direction> },
    translations: { type: Object as PropType<Partial<ResizableTranslations>> },
  },
  // dimensions-change 携带 { dimensions }，update:dimensions 携带裸尺寸（v-model:dimensions）；
  // dimensions-change-end 只在一次调整收尾时发一次，存尺寸用它
  emits: {
    'dimensions-change': (_details: PayloadOf<ResizableProps, 'onDimensionsChange'>) => true,
    'update:dimensions': (_dimensions: PayloadOf<ResizableProps, 'onDimensionsChange'>['dimensions']) => true,
    'dimensions-change-end': (_details: PayloadOf<ResizableProps, 'onDimensionsChangeEnd'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ResizableRootSlotProps) => VNode[]
  }>,
  // 按序：把机器的变化通知同时发成 dimensions-change 与 update:dimensions → 同步 fieldset 禁用 → 建上下文并下发 → 渲染根容器
  setup(props, { slots, emit }) {
    const notify: ResizableProps['onDimensionsChange'] = (details) => {
      emit('dimensions-change', details)
      emit('update:dimensions', details.dimensions)
    }
    useFieldsetDisabled()
    const ctx = useResizable(withXhConfig('resizable', props) as ResizableProps, notify, details => emit('dimensions-change-end', details))
    provideResizable(ctx)

    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: ctx.rootRef,
    }, slots.default?.({
      dimensions: ctx.api.value.dimensions,
      offset: ctx.api.value.offset,
      resizing: ctx.api.value.resizing,
      activeEdge: ctx.api.value.activeEdge,
    }))
  },
})

/**
 * 一条边上的把手。
 *
 * 推动西边与北边时容器的起点会移动，该段位移写为 root 的 left / top：皮肤已提供
 * `position: relative`，默认即正确。把 root 改为 static 会使这两个方向只改变尺寸不移动位置。
 */
export const XhResizableHandle = defineComponent({
  name: 'XhResizableHandle',
  props: {
    edge: { type: String as PropType<ResizeEdge>, required: true },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
  }>,
  // 一条边的把手，把手属性按所在边由 connect 给出
  setup(props, { slots }) {
    const ctx = useResizableContext()
    return () => h(
      'span',
      ctx.api.value.getHandleProps({ edge: props.edge }),
      slots.default?.(),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhResizableHandleProps = PropsOf<typeof XhResizableHandle>
export type XhResizableRootProps = PropsOf<typeof XhResizableRoot>
