/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size, VirtualAnchor } from '@xihan-ui/core'
import type { HoverCardApi, HoverCardSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, mergeProps } from 'vue'
import { mergeIntoChild } from '../../runtime/as-child'
import { mergePartProps } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { provideHoverCard, useHoverCardContext } from './context'
import { useHoverCard } from './use-hover-card'

type HoverCardProps = HoverCardSchema['props']

/** 默认插槽的载荷：浮层的开合状态与程序化开合的方法。 */
export type HoverCardRootSlotProps = Pick<HoverCardApi, 'open' | 'setOpen'>

export const XhHoverCardRoot = defineComponent({
  name: 'XhHoverCardRoot',
  // 缺省值由机器与 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 交叉轴上再挪多少（px），缺省 0；正值往结束方向，RTL 下行内轴往左。 */
    crossOffset: { type: Number },
    /** 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧。 */
    flip: { type: Boolean, default: undefined },
    /** 碰撞边界：卡片只在这块区域与视口的交集里摆。收元素或带 getBoundingClientRect() 的对象。 */
    boundary: { type: Object as PropType<Element | VirtualAnchor | null> },
    /** 第一次展开时才挂载 content 里的内容，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的内容，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    openDelay: { type: Number },
    closeDelay: { type: Number },
    dir: { type: String as PropType<Direction> },
    disabled: Boolean,
    size: { type: String as PropType<Size> },
  },
  // open-change 携带 { open }，update:open 携带裸布尔
  emits: {
    'open-change': (_details: PayloadOf<HoverCardProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<HoverCardProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: HoverCardRootSlotProps) => VNode[]
  }>,
  // 把 open-change 同时发成带详情的事件和供 v-model 的 update:open；
  // 登记机器并提供上下文，渲染根容器，插槽拿到 open 与 setOpen
  setup(props, { slots, emit }) {
    const notify: HoverCardProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    const ctx = useHoverCard(props as HoverCardProps, notify)
    provideHoverCard(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      open: ctx.api.value.open,
      setOpen: ctx.api.value.setOpen,
    }))
  },
})

export const XhHoverCardTrigger = defineComponent({
  name: 'XhHoverCardTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 合并部件属性与作者的直通属性并登记 trigger 引用；asChild 时合到作者的唯一子节点上，否则渲染 button
  setup(props, { slots, attrs }) {
    const ctx = useHoverCardContext()
    return () => {
      const part = mergePartProps({
        ...ctx.api.value.getTriggerProps(),
        ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
      }, attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'hover-card')
        // 合并成功就用作者的节点（子节点不合规时 mergeIntoChild 自己会抛错）
        if (merged)
          return merged
      }
      return h('button', part, children)
    }
  },
})

export const XhHoverCardPositioner = defineComponent({
  name: 'XhHoverCardPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 登记自绘滚动条，把 positioner 搬到 portal 落点渲染，并登记它的元素
  setup(props, { slots, attrs }) {
    const ctx = useHoverCardContext()
    // 卡片内容的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；浮层里走 4px 档
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.contentRef.value, props: { size: 'sm' } })
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhHoverCardContent = defineComponent({
  name: 'XhHoverCardContent',
  // 渲染内容面板：收起跟着退场闸门走，内容按懒挂载与退场卸载的设置决定挂不挂
  setup(_, { slots }) {
    const ctx = useHoverCardContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? slots.default?.() : undefined)
  },
})

export const XhHoverCardTitle = defineComponent({
  name: 'XhHoverCardTitle',
  // 渲染标题，并向描述链登记自己在场
  setup(_, { slots }) {
    const ctx = useHoverCardContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    return () => h('h2', ctx.api.value.getTitleProps(), slots.default?.())
  },
})

export const XhHoverCardDescription = defineComponent({
  name: 'XhHoverCardDescription',
  // 渲染说明，读得出文字才向描述链登记自己
  setup(_, { slots }) {
    const ctx = useHoverCardContext()
    // 读不出一句话的说明不进描述链
    const el = useDescriptionPart(ctx.presence)
    return () => h('p', { ...ctx.api.value.getDescriptionProps(), ref: el }, slots.default?.())
  },
})

export const XhHoverCardArrow = defineComponent({
  name: 'XhHoverCardArrow',
  // 渲染箭头，落点由定位结果写进属性
  setup() {
    const ctx = useHoverCardContext()
    return () => h('div', ctx.api.value.getArrowProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhHoverCardArrowProps = PropsOf<typeof XhHoverCardArrow>
export type XhHoverCardContentProps = PropsOf<typeof XhHoverCardContent>
export type XhHoverCardDescriptionProps = PropsOf<typeof XhHoverCardDescription>
export type XhHoverCardPositionerProps = PropsOf<typeof XhHoverCardPositioner>
export type XhHoverCardRootProps = PropsOf<typeof XhHoverCardRoot>
export type XhHoverCardTitleProps = PropsOf<typeof XhHoverCardTitle>
export type XhHoverCardTriggerProps = PropsOf<typeof XhHoverCardTrigger>
