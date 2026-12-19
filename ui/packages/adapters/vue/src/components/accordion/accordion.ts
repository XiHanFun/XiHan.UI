/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { AccordionApi, AccordionNode, AccordionNodeMeta, AccordionSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { accordionStructure } from '@xihan-ui/headless'
import { defineComponent, h, ref } from 'vue'
import { renderStructure } from '../../runtime/structure'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { provideAccordion, provideAccordionItem, useAccordionContext, useAccordionItemContext } from './context'
import { useAccordion } from './use-accordion'

type AccordionProps = AccordionSchema['props']

export const XhAccordionRoot = defineComponent({
  name: 'XhAccordionRoot',
  props: {
    collection: { type: Array as PropType<AccordionNode[]> },
    value: { type: Array as PropType<string[]> },
    defaultValue: { type: Array as PropType<string[]> },
    multiple: Boolean,
    collapsible: Boolean,
    loop: Boolean,
    disabled: Boolean,
    variant: { type: String as PropType<ControlVariant> },
    orientation: { type: String as PropType<Orientation> },
    // 只改水平轴上左右键的语义，不写进 DOM
    dir: { type: String as PropType<Direction> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    lazyMount: Boolean,
    unmountOnExit: Boolean,
    contentRole: { type: String as PropType<AccordionProps['contentRole']> },
  },
  // value-change 携带 { value }，update:value 携带裸数组
  emits: {
    'value-change': (_details: PayloadOf<AccordionProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<AccordionProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    /** 每一节内容区的内容；不写时用数据里的 content。 */
    content?: (node: AccordionNodeMeta) => VNode[]
  }>,
  // 先把值变化同时发成 value-change 与 update:value，再起机器并提供上下文；
  // 渲染根节点时，没写默认插槽就按 collection 铺标准结构
  setup(props, { slots, emit }) {
    const notify: AccordionProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const ctx = useAccordion(props as AccordionProps, notify)
    provideAccordion(ctx)
    return () => h(
      'div',
      ctx.api.value.getRootProps(),
      slots.default ? slots.default() : renderDefaultStructure(ctx.api.value, slots.content),
    )
  },
})

export const XhAccordionItem = defineComponent({
  name: 'XhAccordionItem',
  props: {
    value: { type: String, required: true },
    // 缺省交给 connect 回 collection 里查，写死 false 会盖掉数据里的禁用
    disabled: { type: Boolean, default: undefined },
  },
  // 把 value 与 disabled 经注入交给内部各部件，渲染条目外壳
  setup(props, { slots }) {
    const ctx = useAccordionContext()
    provideAccordionItem(() => ({ value: props.value, disabled: props.disabled }))
    return () => h(
      'div',
      ctx.api.value.getItemProps({ value: props.value, disabled: props.disabled }),
      slots.default?.(),
    )
  },
})

/** 条目之间的分隔线，纯视觉；不渲染它时条目直接相邻 */
export const XhAccordionItemSeparator = defineComponent({
  name: 'XhAccordionItemSeparator',
  // 纯视觉的分隔线，不带状态
  setup(_, { slots }) {
    const ctx = useAccordionContext()
    return () => h('div', ctx.api.value.getItemSeparatorProps(), slots.default?.())
  },
})

// 渲染为 h3，与 connect 给出的 aria-level 对齐
export const XhAccordionHeader = defineComponent({
  name: 'XhAccordionHeader',
  // 取当前条目的身份，渲染标题行
  setup(_, { slots }) {
    const ctx = useAccordionContext()
    const item = useAccordionItemContext()
    return () => h('h3', ctx.api.value.getHeaderProps(item()), slots.default?.())
  },
})

export const XhAccordionTrigger = defineComponent({
  name: 'XhAccordionTrigger',
  // 标题按钮：属性、点击与方向键导航都来自 connect
  setup(_, { slots }) {
    const ctx = useAccordionContext()
    const item = useAccordionItemContext()
    return () => h('button', ctx.api.value.getTriggerProps(item()), slots.default?.())
  },
})

export const XhAccordionContent = defineComponent({
  name: 'XhAccordionContent',
  // 内容区：自带退场闸门，收起后等退场播完才落 hidden；正文是否挂载由 connect 判断
  setup(_, { slots }) {
    const ctx = useAccordionContext()
    const item = useAccordionItemContext()
    const contentRef = ref<HTMLElement | null>(null)
    // 闸门按面板各开一个：手风琴模式下切换项时，一个进场一个退场是同时发生的
    const visible = useOverlayExit({
      config: ctx.config,
      isOpen: () => ctx.api.value.isOpen(item().value),
      contentRef,
    })
    return () => h('div', {
      ...ctx.api.value.getContentProps(item()),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !visible.value || undefined,
      style: visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { contentRef.value = el as HTMLElement },
    }, ctx.api.value.isContentMounted(item(), visible.value) ? slots.default?.() : undefined)
  },
})

export const XhAccordionIndicator = defineComponent({
  name: 'XhAccordionIndicator',
  // 展开指示（箭头）：随条目开合变化
  setup(_, { slots }) {
    const ctx = useAccordionContext()
    const item = useAccordionItemContext()
    return () => h('span', ctx.api.value.getIndicatorProps(item()), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const ACCORDION_PARTS = {
  item: XhAccordionItem,
  header: XhAccordionHeader,
  trigger: XhAccordionTrigger,
  indicator: XhAccordionIndicator,
  content: XhAccordionContent,
}

/**
 * 未写默认插槽时照 accordionStructure 铺开的整套结构，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 正文默认取 node.content，写 content 插槽即由作者接管；挂不挂由正文部件自己按挂载判定决定。
 */
function renderDefaultStructure(api: AccordionApi, contentSlot?: (node: AccordionNodeMeta) => VNode[]): VNode[] {
  const nodes = accordionStructure(api, { slotted: name => name === 'content' && contentSlot != null })
  return renderStructure(nodes, ACCORDION_PARTS, node =>
    node.slot?.name === 'content' ? contentSlot?.(node.data as AccordionNodeMeta) ?? (node.data as AccordionNodeMeta).content : undefined)
}

// 各组件接受的 props，与 React 同名
export type XhAccordionContentProps = PropsOf<typeof XhAccordionContent>
export type XhAccordionHeaderProps = PropsOf<typeof XhAccordionHeader>
export type XhAccordionIndicatorProps = PropsOf<typeof XhAccordionIndicator>
export type XhAccordionItemProps = PropsOf<typeof XhAccordionItem>
export type XhAccordionItemSeparatorProps = PropsOf<typeof XhAccordionItemSeparator>
export type XhAccordionRootProps = PropsOf<typeof XhAccordionRoot>
export type XhAccordionTriggerProps = PropsOf<typeof XhAccordionTrigger>
