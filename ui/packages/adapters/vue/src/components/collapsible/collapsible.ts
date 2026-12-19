/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type { CollapsibleSchema } from '@xihan-ui/headless'
import type { PropType } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { mergeIntoChild } from '../../runtime/as-child'
import { mergePartProps } from '../../runtime/merge-props'
import { provideCollapsible, useCollapsibleContext } from './context'
import { useCollapsible } from './use-collapsible'

type CollapsibleProps = CollapsibleSchema['props']

export const XhCollapsibleRoot = defineComponent({
  name: 'XhCollapsibleRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    disabled: Boolean,
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    dir: { type: String as PropType<Direction> },
    lazyMount: Boolean,
    unmountOnExit: Boolean,
  },
  // open-change 携带 { open }，update:open 携带裸布尔
  emits: {
    'open-change': (_details: PayloadOf<CollapsibleProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<CollapsibleProps, 'onOpenChange'>['open']) => true,
  },
  // setup：把 open-change 与 update:open 两路事件并成一个 onOpenChange，建机器并向后代提供上下文，返回渲染根容器的函数
  setup(props, { slots, emit }) {
    const notify: CollapsibleProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const ctx = useCollapsible(props as CollapsibleProps, notify)
    provideCollapsible(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.())
  },
})

/** 触发器与其同排内容所在的行；只写触发器时可以省略它 */
export const XhCollapsibleHeader = defineComponent({
  name: 'XhCollapsibleHeader',
  // 触发器与内容所在的行
  setup(_, { slots }) {
    const ctx = useCollapsibleContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhCollapsibleTrigger = defineComponent({
  name: 'XhCollapsibleTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 触发器：合并部件属性与作者的直通属性，asChild 时借用作者的子节点，否则渲原生 button
  setup(props, { slots, attrs }) {
    const ctx = useCollapsibleContext()
    return () => {
      const part = mergePartProps(ctx.api.value.getTriggerProps(), attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'collapsible')
        // 合并不成（子节点不是恰好一个可用节点）：退回自己渲按钮
        if (merged)
          return merged
      }
      return h('button', part, children)
    }
  },
})

export const XhCollapsibleIndicator = defineComponent({
  name: 'XhCollapsibleIndicator',
  // 开合指示图标
  setup(_, { slots }) {
    const ctx = useCollapsibleContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhCollapsibleContent = defineComponent({
  name: 'XhCollapsibleContent',
  // 内容区：收起要等退场闸门放行才真正藏起；懒挂载与退场后卸载由 isContentMounted 决定
  setup(_, { slots }) {
    const ctx = useCollapsibleContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

// 各组件接受的 props，与 React 同名
export type XhCollapsibleContentProps = PropsOf<typeof XhCollapsibleContent>
export type XhCollapsibleHeaderProps = PropsOf<typeof XhCollapsibleHeader>
export type XhCollapsibleIndicatorProps = PropsOf<typeof XhCollapsibleIndicator>
export type XhCollapsibleRootProps = PropsOf<typeof XhCollapsibleRoot>
export type XhCollapsibleTriggerProps = PropsOf<typeof XhCollapsibleTrigger>
