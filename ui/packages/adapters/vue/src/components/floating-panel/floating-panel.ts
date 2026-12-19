/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  FloatingPanelApi,
  FloatingPanelPosition,
  FloatingPanelResizeEdge,
  FloatingPanelSchema,
  FloatingPanelSize,
  FloatingPanelWindowState,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { XhPortal } from '../../runtime/portal'
import { useTitleDescriptionPart } from '../../runtime/title-description'
import { provideFloatingPanel, useFloatingPanelContext } from './context'
import { useFloatingPanel } from './use-floating-panel'

type FloatingPanelProps = FloatingPanelSchema['props']

/** 默认插槽的载荷：开合、形态与矩形，以及修改这四项的动作。 */
export type FloatingPanelRootSlotProps = Pick<
  FloatingPanelApi,
  'open' | 'windowState' | 'position' | 'dimensions' | 'dragging' | 'resizing' | 'canDrag' | 'canResize'
  | 'setOpen' | 'setPosition' | 'setDimensions' | 'setWindowState'
>

export const XhFloatingPanelRoot = defineComponent({
  name: 'XhFloatingPanelRoot',
  // 缺省值由 connect 与机器决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    position: { type: Object as PropType<FloatingPanelPosition> },
    defaultPosition: { type: Object as PropType<FloatingPanelPosition> },
    dimensions: { type: Object as PropType<FloatingPanelSize> },
    defaultDimensions: { type: Object as PropType<FloatingPanelSize> },
    minSize: { type: Object as PropType<FloatingPanelSize> },
    maxSize: { type: Object as PropType<FloatingPanelSize> },
    windowState: { type: String as PropType<FloatingPanelWindowState> },
    defaultWindowState: { type: String as PropType<FloatingPanelWindowState> },
    // 缺省为真的两个开关：写成裸 Boolean 会被 Vue 的布尔 casting 永久关死
    draggable: { type: Boolean, default: undefined },
    resizable: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<FloatingPanelProps['translations']> },
  },
  // 语义事件收整个 details，update: 收裸值
  emits: {
    'open-change': (_details: PayloadOf<FloatingPanelProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<FloatingPanelProps, 'onOpenChange'>['open']) => true,
    'position-change': (_details: PayloadOf<FloatingPanelProps, 'onPositionChange'>) => true,
    'update:position': (_position: PayloadOf<FloatingPanelProps, 'onPositionChange'>['position']) => true,
    'dimensions-change': (_details: PayloadOf<FloatingPanelProps, 'onDimensionsChange'>) => true,
    'update:dimensions': (_dimensions: PayloadOf<FloatingPanelProps, 'onDimensionsChange'>['dimensions']) => true,
    'window-state-change': (_details: PayloadOf<FloatingPanelProps, 'onWindowStateChange'>) => true,
    'update:windowState': (_windowState: PayloadOf<FloatingPanelProps, 'onWindowStateChange'>['windowState']) => true,
    'drag-start': (_details: PayloadOf<FloatingPanelProps, 'onDragStart'>) => true,
    'drag-end': (_details: PayloadOf<FloatingPanelProps, 'onDragEnd'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: FloatingPanelRootSlotProps) => VNode[]
  }>,
  // 按顺序：接原生 fieldset 的禁用，建机器并把语义事件转成 emit（同时发 update:*），提供给后代部件，最后渲染根节点并把状态与命令交给默认插槽
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const ctx = useFloatingPanel(withXhConfig('floating-panel', props) as FloatingPanelProps, {
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
      onPositionChange: (details) => {
        emit('position-change', details)
        emit('update:position', details.position)
      },
      onDimensionsChange: (details) => {
        emit('dimensions-change', details)
        emit('update:dimensions', details.dimensions)
      },
      onWindowStateChange: (details) => {
        emit('window-state-change', details)
        emit('update:windowState', details.windowState)
      },
      onDragStart: details => emit('drag-start', details),
      onDragEnd: details => emit('drag-end', details),
    })
    provideFloatingPanel(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      open: ctx.api.value.open,
      windowState: ctx.api.value.windowState,
      position: ctx.api.value.position,
      dimensions: ctx.api.value.dimensions,
      dragging: ctx.api.value.dragging,
      resizing: ctx.api.value.resizing,
      canDrag: ctx.api.value.canDrag,
      canResize: ctx.api.value.canResize,
      setOpen: ctx.api.value.setOpen,
      setPosition: ctx.api.value.setPosition,
      setDimensions: ctx.api.value.setDimensions,
      setWindowState: ctx.api.value.setWindowState,
    }))
  },
})

export const XhFloatingPanelTrigger = defineComponent({
  name: 'XhFloatingPanelTrigger',
  // 开合触发器：渲染成原生 button，点击切换开合
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    // 用原生 button，激活交给平台
    return () => h('button', ctx.api.value.getTriggerProps(), slots.default?.())
  },
})

export const XhFloatingPanelPositioner = defineComponent({
  name: 'XhFloatingPanelPositioner',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层搬到 portal 落点，随退场闸门显隐，并把作者写的 class 与 style 落到它身上
  setup(props, { slots, attrs }) {
    const ctx = useFloatingPanelContext()
    // 定位层搬到 portal 落点，逃开祖先的层叠上下文
    return () => h(XhPortal, { to: props.container ?? ctx.portalTarget.value, present: ctx.visible.value }, () => [
      h(
        'div',
        {
          ...mergeProps(
            ctx.api.value.getPositionerProps(),
            attrs,
            // hidden 与内联 display 都等退场播完才落：宿主的 [hidden]{display:none!important} 压得过皮肤。
            // 收起跟着退场闸门走：皮肤刻意没给 positioner 补 [hidden]{display:none}（补了
            // 退场就一帧都播不出来），所以真正的收起落成内联 display
            ctx.visible.value ? { hidden: undefined } : { hidden: true, style: { display: 'none' } },
          ),
          ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
        },
        slots.default?.(),
      ),
    ])
  },
})

export const XhFloatingPanelContent = defineComponent({
  name: 'XhFloatingPanelContent',
  // 内容面：节点引用交给机器，跟手期间的指针监听要挂在它所在的文档上
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    // 节点交给机器：跟手期间的指针监听要挂在它所在的那个文档上
    return () => h(
      'div',
      { ...ctx.api.value.getContentProps(), ref: ctx.contentRef },
      slots.default?.(),
    )
  },
})

export const XhFloatingPanelHeader = defineComponent({
  name: 'XhFloatingPanelHeader',
  // 标题栏容器
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    return () => h('div', ctx.api.value.getHeaderProps(), slots.default?.())
  },
})

export const XhFloatingPanelTitle = defineComponent({
  name: 'XhFloatingPanelTitle',
  // 面板标题：渲出来就登记在场，内容面的 aria-labelledby 只在标题真在场时才指过来
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    return () => h('h2', ctx.api.value.getTitleProps(), slots.default?.())
  },
})

export const XhFloatingPanelDragTrigger = defineComponent({
  name: 'XhFloatingPanelDragTrigger',
  // 拖动把手：按下开始拖动，聚焦后方向键推动面板，Enter / Space 送回初始落点
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    return () => h('button', ctx.api.value.getDragTriggerProps(), slots.default?.())
  },
})

export const XhFloatingPanelResizeTrigger = defineComponent({
  name: 'XhFloatingPanelResizeTrigger',
  props: {
    /** 该把手负责哪条边：n / e / s / w 四条边与 ne / nw / se / sw 四个角。 */
    edge: { type: String as PropType<FloatingPanelResizeEdge>, required: true },
  },
  // 改尺寸把手：edge 指明守哪条边，连接层据此写 role、方向与可读数值
  setup(props, { slots }) {
    const ctx = useFloatingPanelContext()
    // 把手是 role=separator 的元素而不是按钮：方向键推边，按钮的激活键在这里没有语义
    return () => h(
      'div',
      ctx.api.value.getResizeTriggerProps({ edge: props.edge }),
      slots.default?.(),
    )
  },
})

export const XhFloatingPanelWindowStateTrigger = defineComponent({
  name: 'XhFloatingPanelWindowStateTrigger',
  props: {
    /** 按下它切换到哪个形态；已处于该形态时再按一次回到常规。 */
    windowState: { type: String as PropType<FloatingPanelWindowState>, required: true },
  },
  // 窗口形态按钮：按下切到 windowState 指定的形态，已处于该形态时再按回到常规
  setup(props, { slots }) {
    const ctx = useFloatingPanelContext()
    return () => h(
      'button',
      ctx.api.value.getWindowStateTriggerProps({ windowState: props.windowState }),
      slots.default?.(),
    )
  },
})

export const XhFloatingPanelCloseTrigger = defineComponent({
  name: 'XhFloatingPanelCloseTrigger',
  // 关闭按钮：按下收起面板
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    return () => h('button', ctx.api.value.getCloseTriggerProps(), slots.default?.())
  },
})

export const XhFloatingPanelBody = defineComponent({
  name: 'XhFloatingPanelBody',
  // 正文区：收拢时连同其中可聚焦元素一起收起
  setup(_, { slots }) {
    const ctx = useFloatingPanelContext()
    return () => h('div', ctx.api.value.getBodyProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhFloatingPanelBodyProps = PropsOf<typeof XhFloatingPanelBody>
export type XhFloatingPanelCloseTriggerProps = PropsOf<typeof XhFloatingPanelCloseTrigger>
export type XhFloatingPanelContentProps = PropsOf<typeof XhFloatingPanelContent>
export type XhFloatingPanelDragTriggerProps = PropsOf<typeof XhFloatingPanelDragTrigger>
export type XhFloatingPanelHeaderProps = PropsOf<typeof XhFloatingPanelHeader>
export type XhFloatingPanelPositionerProps = PropsOf<typeof XhFloatingPanelPositioner>
export type XhFloatingPanelResizeTriggerProps = PropsOf<typeof XhFloatingPanelResizeTrigger>
export type XhFloatingPanelRootProps = PropsOf<typeof XhFloatingPanelRoot>
export type XhFloatingPanelTitleProps = PropsOf<typeof XhFloatingPanelTitle>
export type XhFloatingPanelTriggerProps = PropsOf<typeof XhFloatingPanelTrigger>
export type XhFloatingPanelWindowStateTriggerProps = PropsOf<typeof XhFloatingPanelWindowStateTrigger>
