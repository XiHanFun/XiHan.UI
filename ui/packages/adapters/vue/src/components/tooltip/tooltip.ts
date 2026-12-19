/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size, Tone, VirtualAnchor } from '@xihan-ui/core'
import type { KbdPlatform } from '@xihan-ui/core/hotkey'
import type { TooltipApi, TooltipSchema, TooltipStructureOptions, TooltipTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { createTooltipGroup, tooltipStructure } from '@xihan-ui/headless'
import { defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergePartProps } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { renderStructure } from '../../runtime/structure'
import { provideTooltip, provideTooltipGroup, useTooltipContext } from './context'
import { useTooltip } from './use-tooltip'

type TooltipProps = TooltipSchema['props']

/** 默认插槽的载荷：展开状态与开合方法。 */
export type TooltipRootSlotProps = Pick<TooltipApi, 'open' | 'setOpen'>

/**
 * 提示组：子树里的提示归同一组，共用接替窗口、同一时刻只开一个，没写延时的取这里给的缺省。
 * 本身不渲染节点，也不改动子节点的排布。
 */
export const XhTooltipProvider = defineComponent({
  name: 'XhTooltipProvider',
  props: {
    /** 组内提示悬停进入到展开的缺省等待毫秒；提示自己写了就以提示为准。 */
    openDelay: { type: Number },
    /** 组内提示悬停移出到收起的缺省等待毫秒。 */
    closeDelay: { type: Number },
    /** 组内提示的缺省接替窗口毫秒；0 表示组内不接替。 */
    skipDelay: { type: Number },
  },
  // 组在 Provider 里只建一次，并下发给子树的提示
  setup(props, { slots }) {
    // 组在 Provider 的一生里只建一次；缺省值每次现读，改 props 下一次开合即生效
    provideTooltipGroup(createTooltipGroup(() => ({
      openDelay: props.openDelay,
      closeDelay: props.closeDelay,
      skipDelay: props.skipDelay,
    })))
    return () => slots.default?.()
  },
})

export const XhTooltipRoot = defineComponent({
  name: 'XhTooltipRoot',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 交叉轴上再挪多少（px），缺省 0；正值往结束方向，RTL 下行内轴往左。 */
    crossOffset: { type: Number },
    /** 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧。 */
    flip: { type: Boolean, default: undefined },
    /** 碰撞边界：提示只在这块区域与视口的交集里摆。收元素或带 getBoundingClientRect() 的对象。 */
    boundary: { type: Object as PropType<Element | VirtualAnchor | null> },
    /** 第一次展开时才挂载 content 里的内容，默认 false。 */
    lazyMount: { type: Boolean, default: undefined },
    /** 收起动画播完后卸载 content 里的内容，默认 false；下次展开重新挂载。 */
    unmountOnExit: { type: Boolean, default: undefined },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
    openDelay: { type: Number },
    closeDelay: { type: Number },
    /** 跳过等待的窗口毫秒，默认 300：另一个提示开着或刚收起时，指向这一个直接接替、不播进场；0 不参与。 */
    skipDelay: { type: Number },
    disabled: Boolean,
    /** 跟随鼠标：由指针打开的提示锚在指针落点上并随移动更新；触屏与聚焦打开时锚回 trigger。 */
    followCursor: { type: Boolean, default: undefined },
    /** 委托模式：CSS 选择器。trigger 是容器，命中它的元素悬停或键盘聚焦时打开提示并作锚点，文字与快捷键从锚点上读。 */
    delegate: { type: String },
    /** 委托模式下快捷键按哪个平台的写法显示，默认 auto：指向锚点时测一次。 */
    platform: { type: String as PropType<KbdPlatform> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<TooltipTranslations>> },
    // —— 不写默认插槽时的标准结构（tooltipStructure）——
    /** 触发按钮的文字；trigger 插槽有内容时以插槽为准。 */
    triggerText: { type: String },
    /** 提示文字；content 插槽有内容时以插槽为准。 */
    content: { type: String },
  },
  // open-change 携带 { open }；update:open 携带裸布尔，支持 v-model:open
  emits: {
    'open-change': (_details: PayloadOf<TooltipProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<TooltipProps, 'onOpenChange'>['open']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TooltipRootSlotProps) => VNode[]
    /** 触发按钮的内容，压过 trigger-text；委托模式下是装在容器里的一个个锚点。 */
    trigger?: () => VNode[]
    /** 提示文字，压过 content。 */
    content?: () => VNode[]
  }>,
  // 依次：转发开合事件（含 v-model:open）→ 接字段集禁用 → 建机器上下文并下发 → 有默认插槽交出开合载荷，否则铺标准结构
  setup(props, { slots, emit }) {
    const notify: TooltipProps['onOpenChange'] = (details) => {
      emit('open-change', details)
      emit('update:open', details.open)
    }
    useFieldsetDisabled()
    const ctx = useTooltip(withXhConfig('tooltip', props) as TooltipProps, notify)
    provideTooltip(ctx)
    return () => (slots.default
      ? slots.default({ open: ctx.api.value.open, setOpen: ctx.api.value.setOpen })
      : renderDefaultStructure(
          { triggerText: props.triggerText, content: props.content, delegated: ctx.api.value.delegated },
          { trigger: slots.trigger, content: slots.content },
        ))
  },
})

export const XhTooltipTrigger = defineComponent({
  name: 'XhTooltipTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 合并触发器属性与作者直通属性；asChild 借用作者的节点，否则委托模式渲染 div、普通模式渲染 button
  setup(props, { slots, attrs }) {
    const ctx = useTooltipContext()
    return () => {
      const part = mergePartProps({
        ...ctx.api.value.getTriggerProps(),
        ref: (el: unknown) => { ctx.triggerRef.value = el as HTMLElement },
      }, attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'tooltip')
        // 合并成功就用作者的节点，否则落回自己渲染的元素
        if (merged)
          return merged
      }
      // 委托模式下 trigger 是装着一个个锚点的容器，不是按钮
      return h(ctx.api.value.delegated ? 'div' : 'button', part, children)
    }
  },
})

export const XhTooltipPositioner = defineComponent({
  name: 'XhTooltipPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 把定位层搬进 portal 落点：容器取本实例的 container，没写就用应用级落点
  setup(props, { slots, attrs }) {
    const ctx = useTooltipContext()
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, source: ctx.triggerRef, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, slots.default?.()),
    ])
  },
})

/** 委托模式下的提示文字：缺省显示当前锚点的文字。 */
export const XhTooltipText = defineComponent({
  name: 'XhTooltipText',
  // 提示文字：没写插槽就显示当前锚点的文字
  setup(_, { slots }) {
    const ctx = useTooltipContext()
    return () => h('span', ctx.api.value.getTextProps(), slots.default?.() ?? ctx.api.value.text)
  },
})

/** 委托模式下的快捷键：缺省显示当前锚点的快捷键，按平台的写法。 */
export const XhTooltipShortcut = defineComponent({
  name: 'XhTooltipShortcut',
  // 快捷键：没写插槽就显示当前锚点的快捷键
  setup(_, { slots }) {
    const ctx = useTooltipContext()
    return () => h('span', ctx.api.value.getShortcutProps(), slots.default?.() ?? ctx.api.value.shortcut ?? undefined)
  },
})

export const XhTooltipContent = defineComponent({
  name: 'XhTooltipContent',
  // 提示内容：收起跟着退场闸门走，里面的内容挂不挂由 headless 判定
  setup(_, { slots }) {
    const ctx = useTooltipContext()
    // 委托模式下文字与快捷键由组件铺在作者写的节点（箭头）之后，没有快捷键时不铺 shortcut
    const children = (): unknown => ctx.api.value.delegated
      ? [...(slots.default?.() ?? []), h(XhTooltipText), ctx.api.value.shortcut === null ? null : h(XhTooltipShortcut)]
      : slots.default?.()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：皮肤给 content 声明了 display 来盖掉 UA 的 [hidden]{display:none}
      // （盒子得先在，退场才播得出来），所以真正的收起落成内联 display
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, ctx.api.value.isContentMounted(ctx.visible.value) ? children() as VNode[] | undefined : undefined)
  },
})

export const XhTooltipArrow = defineComponent({
  name: 'XhTooltipArrow',
  // 箭头
  setup(_, { slots }) {
    const ctx = useTooltipContext()
    return () => h('div', ctx.api.value.getArrowProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const TOOLTIP_PARTS = {
  trigger: XhTooltipTrigger,
  positioner: XhTooltipPositioner,
  content: XhTooltipContent,
  text: XhTooltipText,
  arrow: XhTooltipArrow,
}

type TooltipSectionSlots = Readonly<Partial<Record<'trigger' | 'content', () => VNode[]>>>

/**
 * 未写默认插槽时铺开的整套结构：照 headless 的 tooltipStructure 渲，与 Web Components 不写部件时元素生成的节点出自同一份。
 * 触发器取 trigger-text 或 trigger 插槽，提示文字取 content 或 content 插槽，箭头恒铺。
 */
function renderDefaultStructure(text: Omit<TooltipStructureOptions, 'slotted'>, sections: TooltipSectionSlots): VNode[] {
  const nodes = tooltipStructure({ ...text, slotted: name => sections[name as keyof TooltipSectionSlots] != null })
  return renderStructure(nodes, TOOLTIP_PARTS, node => (node.slot ? sections[node.slot.name as keyof TooltipSectionSlots]?.() : undefined))
}

// 各组件接受的 props，与 React 同名
export type XhTooltipArrowProps = PropsOf<typeof XhTooltipArrow>
export type XhTooltipContentProps = PropsOf<typeof XhTooltipContent>
export type XhTooltipPositionerProps = PropsOf<typeof XhTooltipPositioner>
export type XhTooltipProviderProps = PropsOf<typeof XhTooltipProvider>
export type XhTooltipRootProps = PropsOf<typeof XhTooltipRoot>
export type XhTooltipShortcutProps = PropsOf<typeof XhTooltipShortcut>
export type XhTooltipTextProps = PropsOf<typeof XhTooltipText>
export type XhTooltipTriggerProps = PropsOf<typeof XhTooltipTrigger>
