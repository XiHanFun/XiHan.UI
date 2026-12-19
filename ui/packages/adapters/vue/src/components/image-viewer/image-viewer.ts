/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { OverlayBackdropVariant, Size } from '@xihan-ui/core'
import type { imageViewerCounterText as counterTextFn, ImageViewerApi, ImageViewerItem, ImageViewerSchema } from '@xihan-ui/headless'
import type { PropType, SetupContext, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { imageViewerCounterText } from '@xihan-ui/headless'
import { defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { mergePartProps } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { provideImageViewer, useImageViewerContext } from './context'
import { useImageViewer } from './use-image-viewer'

type ImageViewerProps = ImageViewerSchema['props']

/** 默认插槽的载荷：当前图与下标、变换与可翻页状态，以及翻页、缩放、旋转、翻转、归零等命令。 */
export type ImageViewerRootSlotProps = Pick<
  ImageViewerApi,
  | 'open'
  | 'index'
  | 'count'
  | 'currentItem'
  | 'transform'
  | 'imageStatus'
  | 'canPrev'
  | 'canNext'
  | 'setOpen'
  | 'setIndex'
  | 'next'
  | 'prev'
  | 'zoomIn'
  | 'zoomOut'
  | 'setScale'
  | 'rotateLeft'
  | 'rotateRight'
  | 'flipHorizontal'
  | 'flipVertical'
  | 'reset'
>

export const XhImageViewerRoot = defineComponent({
  name: 'XhImageViewerRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    collection: { type: Array as PropType<ImageViewerItem[]> },
    open: { type: Boolean, default: undefined },
    defaultOpen: Boolean,
    index: { type: Number },
    defaultIndex: { type: Number },
    loop: { type: Boolean, default: undefined },
    zoomStep: { type: Number },
    minScale: { type: Number },
    maxScale: { type: Number },
    closeOnEscape: { type: Boolean, default: undefined },
    closeOnInteractOutside: { type: Boolean, default: undefined },
    restoreFocus: { type: Boolean, default: undefined },
    variant: { type: String as PropType<OverlayBackdropVariant> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<ImageViewerProps['translations']> },
  },
  // *-change 携带 details 对象，update:* 携带裸值，支持 v-model:open 与 v-model:index
  emits: {
    'open-change': (_details: PayloadOf<ImageViewerProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<ImageViewerProps, 'onOpenChange'>['open']) => true,
    'index-change': (_details: PayloadOf<ImageViewerProps, 'onIndexChange'>) => true,
    'update:index': (_index: PayloadOf<ImageViewerProps, 'onIndexChange'>['index']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ImageViewerRootSlotProps) => VNode[]
  }>,
  // 把开合与翻页变化转成 Vue 事件（含 update:xxx 双向绑定）起机器，提供上下文，只渲染插槽、自己不出节点
  setup(props, { slots, emit }) {
    const ctx = useImageViewer(withXhConfig('image-viewer', props) as ImageViewerProps, {
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
      onIndexChange: (details) => {
        emit('index-change', details)
        emit('update:index', details.index)
      },
    })
    provideImageViewer(ctx)
    // 经插槽暴露状态与命令，供浮层外的按钮（如缩略图）使用
    return () => slots.default?.({
      open: ctx.api.value.open,
      index: ctx.api.value.index,
      count: ctx.api.value.count,
      currentItem: ctx.api.value.currentItem,
      transform: ctx.api.value.transform,
      imageStatus: ctx.api.value.imageStatus,
      canPrev: ctx.api.value.canPrev,
      canNext: ctx.api.value.canNext,
      setOpen: ctx.api.value.setOpen,
      setIndex: ctx.api.value.setIndex,
      next: ctx.api.value.next,
      prev: ctx.api.value.prev,
      zoomIn: ctx.api.value.zoomIn,
      zoomOut: ctx.api.value.zoomOut,
      setScale: ctx.api.value.setScale,
      rotateLeft: ctx.api.value.rotateLeft,
      rotateRight: ctx.api.value.rotateRight,
      flipHorizontal: ctx.api.value.flipHorizontal,
      flipVertical: ctx.api.value.flipVertical,
      reset: ctx.api.value.reset,
    })
  },
})

export const XhImageViewerTrigger = defineComponent({
  name: 'XhImageViewerTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 取上下文合并触发器属性；asChild 时合到作者的子节点上，否则渲染自己的按钮
  setup(props, { slots, attrs }) {
    const ctx = useImageViewerContext()
    return () => {
      const part = mergePartProps(ctx.api.value.getTriggerProps(), attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'image-viewer')
        // 子节点合并不成：退回自己渲染按钮
        if (merged)
          return merged
      }
      return h('button', part, children)
    }
  },
})

export const XhImageViewerContent = defineComponent({
  name: 'XhImageViewerContent',
  props: {
    /** 本实例的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 content 上
  inheritAttrs: false,
  // 取上下文，浮层渲染后经 Portal 输出遮罩、定位层与内容，并登记节点引用
  setup(props, { slots, attrs }) {
    const ctx = useImageViewerContext()
    return () => {
      // 浮层还没渲染（尚未打开，或退场已播完）：不出内容
      if (!ctx.rendered.value)
        return null
      const api = ctx.api.value
      return h(XhPortal, { to: props.container ?? ctx.portalTarget.value }, () => [
        h('div', {
          ...api.getBackdropProps(),
          ref: (el: unknown) => {
            ctx.backdropRef.value = el as HTMLElement
          },
        }),
        h('div', api.getPositionerProps(), [
          h('div', {
            ...mergeProps(api.getContentProps(), attrs),
            // 节点在场就是闸门开着（含退场窗口）：hidden 不跟开合走，否则宿主的 [hidden]{display:none!important} 让退场一帧都播不出来
            hidden: undefined,
            ref: (el: unknown) => {
              ctx.contentRef.value = el as HTMLElement
            },
          }, slots.default?.()),
        ]),
      ])
    }
  },
})

export const XhImageViewerViewport = defineComponent({
  name: 'XhImageViewerViewport',
  // 取上下文，渲染视口
  setup(_, { slots }) {
    const ctx = useImageViewerContext()
    return () => h('div', ctx.api.value.getViewportProps(), slots.default?.())
  },
})

export const XhImageViewerImage = defineComponent({
  name: 'XhImageViewerImage',
  // 取上下文，渲染当前图
  setup() {
    const ctx = useImageViewerContext()
    return () => h('img', ctx.api.value.getImageProps())
  },
})

export const XhImageViewerToolbar = defineComponent({
  name: 'XhImageViewerToolbar',
  // 取上下文，渲染工具条
  setup(_, { slots }) {
    const ctx = useImageViewerContext()
    return () => h('div', ctx.api.value.getToolbarProps(), slots.default?.())
  },
})

/** 工具条按钮共用的 setup：未写插槽内容时留空，皮肤据 :empty 绘制兜底图标。 */
function toolTriggerSetup(getProps: (api: ReturnType<typeof useImageViewerContext>['api']['value']) => Record<string, unknown>): (props: unknown, ctx: Pick<SetupContext, 'slots'>) => () => VNode {
  return (_, { slots }) => {
    const ctx = useImageViewerContext()
    return () => h('button', getProps(ctx.api.value), slots.default?.())
  }
}

export const XhImageViewerZoomInTrigger = defineComponent({ name: 'XhImageViewerZoomInTrigger', setup: toolTriggerSetup(api => api.getZoomInTriggerProps()) })
export const XhImageViewerZoomOutTrigger = defineComponent({ name: 'XhImageViewerZoomOutTrigger', setup: toolTriggerSetup(api => api.getZoomOutTriggerProps()) })
export const XhImageViewerRotateLeftTrigger = defineComponent({ name: 'XhImageViewerRotateLeftTrigger', setup: toolTriggerSetup(api => api.getRotateLeftTriggerProps()) })
export const XhImageViewerRotateRightTrigger = defineComponent({ name: 'XhImageViewerRotateRightTrigger', setup: toolTriggerSetup(api => api.getRotateRightTriggerProps()) })
export const XhImageViewerFlipHorizontalTrigger = defineComponent({ name: 'XhImageViewerFlipHorizontalTrigger', setup: toolTriggerSetup(api => api.getFlipHorizontalTriggerProps()) })
export const XhImageViewerFlipVerticalTrigger = defineComponent({ name: 'XhImageViewerFlipVerticalTrigger', setup: toolTriggerSetup(api => api.getFlipVerticalTriggerProps()) })
export const XhImageViewerResetTrigger = defineComponent({ name: 'XhImageViewerResetTrigger', setup: toolTriggerSetup(api => api.getResetTriggerProps()) })
export const XhImageViewerPrevTrigger = defineComponent({ name: 'XhImageViewerPrevTrigger', setup: toolTriggerSetup(api => api.getPrevTriggerProps()) })
export const XhImageViewerNextTrigger = defineComponent({ name: 'XhImageViewerNextTrigger', setup: toolTriggerSetup(api => api.getNextTriggerProps()) })
export const XhImageViewerCloseTrigger = defineComponent({ name: 'XhImageViewerCloseTrigger', setup: toolTriggerSetup(api => api.getCloseTriggerProps()) })

export const XhImageViewerCounter = defineComponent({
  name: 'XhImageViewerCounter',
  // 取上下文，渲染计数器：作者给了插槽用插槽，否则用缺省文案
  setup(_, { slots }) {
    const ctx = useImageViewerContext()
    return () => {
      const api = ctx.api.value
      // 无插槽内容时用「第 n / 共 m」的缺省文本兜底
      const fallback: ReturnType<typeof counterTextFn> = imageViewerCounterText(
        ctx.service.prop('translations'),
        api.index,
        api.count,
      )
      return h('div', api.getCounterProps(), slots.default ? slots.default() : fallback)
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhImageViewerCloseTriggerProps = PropsOf<typeof XhImageViewerCloseTrigger>
export type XhImageViewerContentProps = PropsOf<typeof XhImageViewerContent>
export type XhImageViewerCounterProps = PropsOf<typeof XhImageViewerCounter>
export type XhImageViewerFlipHorizontalTriggerProps = PropsOf<typeof XhImageViewerFlipHorizontalTrigger>
export type XhImageViewerFlipVerticalTriggerProps = PropsOf<typeof XhImageViewerFlipVerticalTrigger>
export type XhImageViewerImageProps = PropsOf<typeof XhImageViewerImage>
export type XhImageViewerNextTriggerProps = PropsOf<typeof XhImageViewerNextTrigger>
export type XhImageViewerPrevTriggerProps = PropsOf<typeof XhImageViewerPrevTrigger>
export type XhImageViewerResetTriggerProps = PropsOf<typeof XhImageViewerResetTrigger>
export type XhImageViewerRootProps = PropsOf<typeof XhImageViewerRoot>
export type XhImageViewerRotateLeftTriggerProps = PropsOf<typeof XhImageViewerRotateLeftTrigger>
export type XhImageViewerRotateRightTriggerProps = PropsOf<typeof XhImageViewerRotateRightTrigger>
export type XhImageViewerToolbarProps = PropsOf<typeof XhImageViewerToolbar>
export type XhImageViewerTriggerProps = PropsOf<typeof XhImageViewerTrigger>
export type XhImageViewerViewportProps = PropsOf<typeof XhImageViewerViewport>
export type XhImageViewerZoomInTriggerProps = PropsOf<typeof XhImageViewerZoomInTrigger>
export type XhImageViewerZoomOutTriggerProps = PropsOf<typeof XhImageViewerZoomOutTrigger>
