/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant } from '@xihan-ui/core'
import type { CardProps } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PropsOf } from '../../runtime/props-of'
import { cardStructure, connectCard } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { mergePartProps } from '../../runtime/merge-props'
import { vueNormalize } from '../../runtime/normalize-props'
import { renderStructure } from '../../runtime/structure'
import { provideCard, useCardContext } from './context'

export const XhCardRoot = defineComponent({
  name: 'XhCardRoot',
  // 缺省值由 connect 给出。
  props: {
    variant: { type: String as PropType<ControlVariant> },
    /** 整卡可交互：标题里的 trigger 把点击区铺满整张卡片。 */
    interactive: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[]
    title?: () => VNode[]
    description?: () => VNode[]
    content?: () => VNode[]
    footer?: () => VNode[]
  }>,
  // 取机器配置并生成 api，provide 给子部件；写了默认插槽用作者的结构，否则按四个具名插槽铺标准结构
  setup(props, { slots }) {
    // withXhConfig 只能在 setup 期调，连接层在渲染期读这份代理
    const configured = withXhConfig('card', props)
    const api = computed(() => connectCard(configured as CardProps, vueNormalize))
    provideCard({ api })
    return () => h('div', api.value.getRootProps(), slots.default
      ? slots.default()
      : renderDefaultStructure({ title: slots.title, description: slots.description, content: slots.content, footer: slots.footer }))
  },
})

export const XhCardHeader = defineComponent({
  name: 'XhCardHeader',
  // 取上下文，渲染页头容器
  setup(_, { slots }) {
    const ctx = useCardContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhCardTitle = defineComponent({
  name: 'XhCardTitle',
  // 取上下文，渲染标题 h3
  setup(_, { slots }) {
    const ctx = useCardContext()
    return () => h('h3', ctx.api.value.getTitleProps(), slots.default?.())
  },
})

/**
 * 整卡的触发器，放在 title 里：给了 href 渲染链接，不给渲染 `<button type="button">`；
 * 路由链接等作者自己的节点用 asChild。卡片 interactive 时它的点击区铺满整张卡片。
 */
export const XhCardTrigger = defineComponent({
  name: 'XhCardTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 链接地址；给了渲染 `<a>`，不给渲染按钮。 */
    href: { type: String },
    /** 借用作者的子节点作为触发器，不再渲染自己的元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 合并作者直通属性与部件属性；asChild 落到作者的子节点，有 href 渲染 a，否则渲染 button
  setup(props, { slots, attrs }) {
    const ctx = useCardContext()
    return () => {
      const part = mergePartProps(ctx.api.value.getTriggerProps(), attrs)
      const children = slots.default?.()
      // asChild：属性落到作者给的子节点上（如路由链接），不再自己渲染元素
      if (props.asChild)
        return mergeIntoChild(children, part, 'card')
      return props.href == null
        ? h('button', { type: 'button', ...part }, children)
        : h('a', { ...part, href: props.href }, children)
    }
  },
})

export const XhCardDescription = defineComponent({
  name: 'XhCardDescription',
  // 取上下文，渲染说明 p
  setup(_, { slots }) {
    const ctx = useCardContext()
    return () => h('p', ctx.api.value.getDescriptionProps(), slots.default?.())
  },
})

export const XhCardContent = defineComponent({
  name: 'XhCardContent',
  // 取上下文，渲染正文容器
  setup(_, { slots }) {
    const ctx = useCardContext()
    return () => h('div', ctx.api.value.getContentProps(), slots.default?.())
  },
})

export const XhCardFooter = defineComponent({
  name: 'XhCardFooter',
  // 取上下文，渲染页脚容器
  setup(_, { slots }) {
    const ctx = useCardContext()
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const CARD_PARTS = {
  header: XhCardHeader,
  title: XhCardTitle,
  description: XhCardDescription,
  content: XhCardContent,
  footer: XhCardFooter,
}

type CardSectionSlots = Readonly<Partial<Record<'title' | 'description' | 'content' | 'footer', () => VNode[]>>>

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 cardStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。给了哪个插槽才铺哪一段。
 */
function renderDefaultStructure(sections: CardSectionSlots): VNode[] {
  const nodes = cardStructure({ slotted: name => sections[name as keyof CardSectionSlots] != null })
  return renderStructure(nodes, CARD_PARTS, node => (node.slot ? sections[node.slot.name as keyof CardSectionSlots]?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhCardContentProps = PropsOf<typeof XhCardContent>
export type XhCardDescriptionProps = PropsOf<typeof XhCardDescription>
export type XhCardFooterProps = PropsOf<typeof XhCardFooter>
export type XhCardHeaderProps = PropsOf<typeof XhCardHeader>
export type XhCardRootProps = PropsOf<typeof XhCardRoot>
export type XhCardTitleProps = PropsOf<typeof XhCardTitle>
export type XhCardTriggerProps = PropsOf<typeof XhCardTrigger>
