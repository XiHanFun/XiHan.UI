/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  ImageCropperApi,
  ImageCropperFlip,
  ImageCropperFlipAxis,
  ImageCropperHandlePosition,
  ImageCropperRect,
  ImageCropperSchema,
  ImageCropperShape,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { useFormControlProps } from '../form/use-form-control'
import { provideImageCropper, useImageCropperContext } from './context'
import { useImageCropper } from './use-image-cropper'

type ImageCropperProps = ImageCropperSchema['props']

/** 默认插槽的载荷：裁切矩形与图片自然尺寸、缩放、旋转与翻转、两种拖动标记，以及修改值、修改呈现与出图。 */
export type ImageCropperRootSlotProps = Pick<
  ImageCropperApi,
  'value' | 'zoom' | 'rotation' | 'flip' | 'natural' | 'dragging' | 'resizing' | 'disabled' | 'readOnly'
  | 'getCropRect' | 'toCanvas' | 'setValue' | 'setZoom' | 'setRotation' | 'setFlip' | 'toggleFlip'
>

export const XhImageCropperRoot = defineComponent({
  name: 'XhImageCropperRoot',
  // 缺省值由 connect 与机器决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    src: { type: String },
    alt: { type: String },
    aspectRatio: { type: Number as PropType<number | null> },
    value: { type: Object as PropType<ImageCropperRect> },
    defaultValue: { type: Object as PropType<ImageCropperRect> },
    minWidth: { type: Number },
    minHeight: { type: Number },
    zoom: { type: Number },
    defaultZoom: { type: Number },
    minZoom: { type: Number },
    maxZoom: { type: Number },
    zoomStep: { type: Number },
    rotation: { type: Number },
    defaultRotation: { type: Number },
    minRotation: { type: Number },
    maxRotation: { type: Number },
    rotationStep: { type: Number },
    flip: { type: Object as PropType<ImageCropperFlip> },
    defaultFlip: { type: Object as PropType<ImageCropperFlip> },
    shape: { type: String as PropType<ImageCropperShape> },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    name: { type: String },
    translations: {
      type: Object as PropType<ImageCropperProps['translations']>,
    },
  },
  // value-change 携带 { value }，update:value 携带裸矩形；
  // value-change-end 在一次指针拖动松手时发一次，一次方向键微调也发一次
  emits: {
    'value-change': (_details: PayloadOf<ImageCropperProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<ImageCropperProps, 'onValueChange'>['value']) => true,
    'value-change-end': (_details: PayloadOf<ImageCropperProps, 'onValueChangeEnd'>) => true,
    'zoom-change': (_details: PayloadOf<ImageCropperProps, 'onZoomChange'>) => true,
    'update:zoom': (_zoom: PayloadOf<ImageCropperProps, 'onZoomChange'>['zoom']) => true,
    'rotation-change': (_details: PayloadOf<ImageCropperProps, 'onRotationChange'>) => true,
    'update:rotation': (_rotation: PayloadOf<ImageCropperProps, 'onRotationChange'>['rotation']) => true,
    'flip-change': (_details: PayloadOf<ImageCropperProps, 'onFlipChange'>) => true,
    'update:flip': (_flip: PayloadOf<ImageCropperProps, 'onFlipChange'>['flip']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ImageCropperRootSlotProps) => VNode[]
  }>,
  // 先把各变更事件转成 Vue 事件（带 update:xxx 双向绑定），再接入原生 fieldset 的禁用，起机器并提供上下文，最后渲染根节点
  setup(props, { slots, emit }) {
    const onValueChange: ImageCropperProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const onValueChangeEnd: ImageCropperProps['onValueChangeEnd'] = (details) => {
      emit('value-change-end', details)
    }
    const onZoomChange: ImageCropperProps['onZoomChange'] = (details) => {
      emit('zoom-change', details)
      emit('update:zoom', details.zoom)
    }
    const onRotationChange: ImageCropperProps['onRotationChange'] = (details) => {
      emit('rotation-change', details)
      emit('update:rotation', details.rotation)
    }
    const onFlipChange: ImageCropperProps['onFlipChange'] = (details) => {
      emit('flip-change', details)
      emit('update:flip', details.flip)
    }
    useFieldsetDisabled()
    const ctx = useImageCropper(
      withXhConfig('image-cropper', useFormControlProps(props)) as ImageCropperProps,
      { onValueChange, onValueChangeEnd, onZoomChange, onRotationChange, onFlipChange },
    )
    provideImageCropper(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      value: ctx.api.value.value,
      zoom: ctx.api.value.zoom,
      rotation: ctx.api.value.rotation,
      flip: ctx.api.value.flip,
      natural: ctx.api.value.natural,
      dragging: ctx.api.value.dragging,
      resizing: ctx.api.value.resizing,
      disabled: ctx.api.value.disabled,
      readOnly: ctx.api.value.readOnly,
      getCropRect: ctx.api.value.getCropRect,
      toCanvas: ctx.api.value.toCanvas,
      setValue: ctx.api.value.setValue,
      setZoom: ctx.api.value.setZoom,
      setRotation: ctx.api.value.setRotation,
      setFlip: ctx.api.value.setFlip,
      toggleFlip: ctx.api.value.toggleFlip,
    }))
  },
})

export const XhImageCropperViewport = defineComponent({
  name: 'XhImageCropperViewport',
  // 取上下文，渲染视口
  setup(_, { slots }) {
    const ctx = useImageCropperContext()
    // 视口节点交给机器，矩形在指针事件里现量
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: ctx.viewportRef,
    }, slots.default?.())
  },
})

export const XhImageCropperImage = defineComponent({
  name: 'XhImageCropperImage',
  // 取上下文，渲染原生 img
  setup() {
    const ctx = useImageCropperContext()
    // 用原生 img：自然尺寸与 load 事件都归它，出图也从它取像素。src 与 alt 由根上的同名 prop 写进来
    return () => h('img', {
      ...ctx.api.value.getImageProps(),
      ref: ctx.imageRef,
    })
  },
})

export const XhImageCropperCropArea = defineComponent({
  name: 'XhImageCropperCropArea',
  // 取上下文，渲染裁切框
  setup(_, { slots }) {
    const ctx = useImageCropperContext()
    return () => h('div', ctx.api.value.getCropAreaProps(), slots.default?.())
  },
})

export const XhImageCropperCropHandle = defineComponent({
  name: 'XhImageCropperCropHandle',
  props: {
    /** 该把手拖动的方位，必填。 */
    position: { type: String as PropType<ImageCropperHandlePosition>, required: true },
  },
  // 取上下文，按 position 渲染某个方位的把手
  setup(props, { slots }) {
    const ctx = useImageCropperContext()
    // 用原生 button：它天然可聚焦、天然在 Tab 序列里
    return () => h(
      'button',
      ctx.api.value.getCropHandleProps({ position: props.position }),
      slots.default?.(),
    )
  },
})

export const XhImageCropperGrid = defineComponent({
  name: 'XhImageCropperGrid',
  // 取上下文，渲染构图参考线
  setup(_, { slots }) {
    const ctx = useImageCropperContext()
    return () => h('div', ctx.api.value.getGridProps(), slots.default?.())
  },
})

export const XhImageCropperZoomSlider = defineComponent({
  name: 'XhImageCropperZoomSlider',
  // 取上下文，渲染缩放滑块
  setup() {
    const ctx = useImageCropperContext()
    // 用原生 range：拇指拖动、方向键步进与读屏播报都归它
    return () => h('input', ctx.api.value.getZoomSliderProps())
  },
})

export const XhImageCropperRotateSlider = defineComponent({
  name: 'XhImageCropperRotateSlider',
  // 取上下文，渲染旋转滑块
  setup() {
    const ctx = useImageCropperContext()
    return () => h('input', ctx.api.value.getRotateSliderProps())
  },
})

export const XhImageCropperFlipTrigger = defineComponent({
  name: 'XhImageCropperFlipTrigger',
  props: {
    /** 这颗按钮翻哪条轴，必填。 */
    axis: { type: String as PropType<ImageCropperFlipAxis>, required: true },
  },
  // 取上下文，按 axis 渲染某条轴的翻转按钮
  setup(props, { slots }) {
    const ctx = useImageCropperContext()
    return () => h(
      'button',
      ctx.api.value.getFlipTriggerProps({ axis: props.axis }),
      slots.default?.(),
    )
  },
})

export const XhImageCropperHiddenInput = defineComponent({
  name: 'XhImageCropperHiddenInput',
  // 取上下文，渲染随表单提交的隐藏输入
  setup() {
    const ctx = useImageCropperContext()
    return () => h('input', ctx.api.value.getHiddenInputProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhImageCropperCropAreaProps = PropsOf<typeof XhImageCropperCropArea>
export type XhImageCropperCropHandleProps = PropsOf<typeof XhImageCropperCropHandle>
export type XhImageCropperFlipTriggerProps = PropsOf<typeof XhImageCropperFlipTrigger>
export type XhImageCropperGridProps = PropsOf<typeof XhImageCropperGrid>
export type XhImageCropperHiddenInputProps = PropsOf<typeof XhImageCropperHiddenInput>
export type XhImageCropperImageProps = PropsOf<typeof XhImageCropperImage>
export type XhImageCropperRootProps = PropsOf<typeof XhImageCropperRoot>
export type XhImageCropperRotateSliderProps = PropsOf<typeof XhImageCropperRotateSlider>
export type XhImageCropperViewportProps = PropsOf<typeof XhImageCropperViewport>
export type XhImageCropperZoomSliderProps = PropsOf<typeof XhImageCropperZoomSlider>
