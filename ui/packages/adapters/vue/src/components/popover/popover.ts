/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size, VirtualAnchor } from '@xihan-ui/core'
import type { PopoverApi, PopoverSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergePartProps } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { providePopover, usePopoverContext } from './context'
import { usePopover } from './use-popover'

type PopoverProps = PopoverSchema['props']

/** 默认插槽的载荷：浮层的展开态与开合命令。 */
export type PopoverRootSlotProps = Pick<PopoverApi, 'open' | 'setOpen'>

export const XhPopoverRoot = defineComponent({
  name: 'XhPopoverRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    /**
     * 外部锚点：给了就锚在它上面、收起时焦点归还到它，不再取 trigger。
     * 也收带 getBoundingClientRect() 的虚拟锚点（指针落点、文本选区），这时焦点归还给 trigger。
     */
    anchor: { type: Object as PropType<HTMLElement | VirtualAnchor | null> },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 交叉轴上再挪多少（px），缺省 0；正值往结束方向，RTL 下行内轴往左。 */
    crossOffset: { type: Number },
    /** 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧。 */
    flip: { type: Boolean, default: undefined },
    /** 碰撞边界：浮层只在这块区域与视口的交集里摆。收元素或带 getBoundingClientRect() 的对象。 */
    boundary: { type: Object as PropType<Element | VirtualAnchor | null> },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
    modal: { type: Boolean, default: undefined },
    /** 展开后先聚焦到 content 内匹配该选择器的元素；没给或不匹配时落到第一个可聚焦元素。 */
    initialFocus: { type: String },
    /** 收起时把焦点归还给 trigger（或元素锚点），默认 true。 */
    restoreFocus: { type: Boolean, default: undefined },
    /** 第一次打开时才挂载 content 里的内容，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的内容，默认 false；下次打开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    closeOnEscape: { type: Boolean, default: undefined },
    closeOnInteractOutside: { type: Boolean, default: undefined },
    /** 浮层不可打开：触发器转原生 disabled。 */
    disabled: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<PopoverProps['translations']> },
    size: { type: String as PropType<Size> },
  },
  // open-change 携带 { open }，update:open 携带裸布尔
  emits: {
    'open-change': (_details: PayloadOf<PopoverProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<PopoverProps, 'onOpenChange'>['open']) => true,
    'exit-complete': () => true,
  },
  slots: Object as SlotsType<{
    default?: (props: PopoverRootSlotProps) => VNode[]
  }>,
  // 依次：把开合变化同时发成 open-change 与 update:open；接上字段集的禁用；建机器并提供给子部件；渲染默认插槽
  setup(props, { slots, emit }) {
    const notify: PopoverProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    useFieldsetDisabled()
    const ctx = usePopover(withXhConfig('popover', props) as PopoverProps, notify, () => emit('exit-complete'))
    providePopover(ctx)
    return () => slots.default?.({ open: ctx.api.value.open, setOpen: ctx.api.value.setOpen })
  },
})

export const XhPopoverTrigger = defineComponent({
  name: 'XhPopoverTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 触发器：合并触发器属性与作者直通属性并登记触发器 ref；asChild 时把属性并到作者的子节点上
  setup(props, { slots, attrs }) {
    const ctx = usePopoverContext()
    return () => {
      const part = mergePartProps({
        ...ctx.api.value.getTriggerProps(),
        ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
      }, attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'popover')
        // 借到了作者的节点就用它；借不到退回自己渲染的 button
        if (merged)
          return merged
      }
      return h('button', part, children)
    }
  },
})

export const XhPopoverPositioner = defineComponent({
  name: 'XhPopoverPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层：同时渲染面板的自绘滚动条，再整体搬到 portal 落点
  setup(props, { slots, attrs }) {
    const ctx = usePopoverContext()
    // 面板内容的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；浮层里走 4px 档
    const bars = useOverlayScrollbars({ present: () => ctx.visible.value, scrollable: () => ctx.contentRef.value, props: { size: 'sm' } })
    // 定位层搬到 portal 落点，逃开祖先的层叠上下文
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.portalSource.value, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, [...(slots.default?.() ?? []), ...bars.render()]),
    ])
  },
})

export const XhPopoverContent = defineComponent({
  name: 'XhPopoverContent',
  // 内容面：收起时 hidden 与内联 display 要等退场闸门放行才落，内容按挂载策略决定渲不渲染
  setup(_, { slots }) {
    const ctx = usePopoverContext()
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

export const XhPopoverTitle = defineComponent({
  name: 'XhPopoverTitle',
  // 标题：渲染时登记「标题在场」，content 的 aria-labelledby 才会指向它
  setup(_, { slots }) {
    const ctx = usePopoverContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    return () => h('h2', ctx.api.value.getTitleProps(), slots.default?.())
  },
})

export const XhPopoverDescription = defineComponent({
  name: 'XhPopoverDescription',
  // 说明：读得出一句话时才进描述链，aria-describedby 才会指向它
  setup(_, { slots }) {
    const ctx = usePopoverContext()
    // 读不出一句话的说明不进描述链
    const el = useDescriptionPart(ctx.presence)
    return () => h('p', { ...ctx.api.value.getDescriptionProps(), ref: el }, slots.default?.())
  },
})

export const XhPopoverCloseTrigger = defineComponent({
  name: 'XhPopoverCloseTrigger',
  // 关闭按钮：点击以 close-trigger 为来源请求收起
  setup(_, { slots }) {
    const ctx = usePopoverContext()
    return () => h('button', ctx.api.value.getCloseTriggerProps(), slots.default?.())
  },
})

export const XhPopoverArrow = defineComponent({
  name: 'XhPopoverArrow',
  // 箭头：落点由定位引擎的结果给出
  setup() {
    const ctx = usePopoverContext()
    return () => h('div', ctx.api.value.getArrowProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhPopoverArrowProps = PropsOf<typeof XhPopoverArrow>
export type XhPopoverCloseTriggerProps = PropsOf<typeof XhPopoverCloseTrigger>
export type XhPopoverContentProps = PropsOf<typeof XhPopoverContent>
export type XhPopoverDescriptionProps = PropsOf<typeof XhPopoverDescription>
export type XhPopoverPositionerProps = PropsOf<typeof XhPopoverPositioner>
export type XhPopoverRootProps = PropsOf<typeof XhPopoverRoot>
export type XhPopoverTitleProps = PropsOf<typeof XhPopoverTitle>
export type XhPopoverTriggerProps = PropsOf<typeof XhPopoverTrigger>
