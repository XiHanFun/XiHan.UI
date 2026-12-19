/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement } from '@xihan-ui/core'
import type { TourApi, TourSchema, TourStep, TourTarget } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h, mergeProps } from 'vue'
import { withXhConfig } from '../../config/config'
import { XhPortal } from '../../runtime/portal'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { provideTour, useTourContext } from './context'
import { useTour } from './use-tour'

type TourProps = TourSchema['props']

/** 默认插槽的载荷：引导的开合与步序状态，以及开关、切换步骤、放弃与校准位置的动作。 */
export type TourRootSlotProps = Pick<
  TourApi,
  | 'open'
  | 'value'
  | 'count'
  | 'currentStep'
  | 'firstStep'
  | 'lastStep'
  | 'progressText'
  | 'setOpen'
  | 'setValue'
  | 'goToNextStep'
  | 'goToPrevStep'
  | 'skip'
  | 'remeasure'
>

export const XhTourRoot = defineComponent({
  name: 'XhTourRoot',
  // 全部 default: undefined —— 缺省值的唯一事实源在 machine 与 connect
  props: {
    steps: { type: Array as PropType<TourStep[]> },
    value: { type: Number },
    defaultValue: { type: Number },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    placement: { type: String as PropType<Placement> },
    offset: { type: Number },
    /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
    dir: { type: String as PropType<Direction> },
    closeOnEscape: { type: Boolean, default: undefined },
    closeOnInteractOutside: { type: Boolean, default: undefined },
    showBackdrop: { type: Boolean, default: undefined },
    spotlightPadding: { type: Number },
    autoScroll: { type: Boolean, default: undefined },
    /** 目标缺席时等它出现的时长（ms），默认 3000；0 即不等。 */
    targetTimeout: { type: Number },
    /** 引导只在这块区域里进行：遮罩只盖它、高亮框裁在它里面，区域外照常可用；省略即整个视口。 */
    boundary: { type: [String, Object, Function] as PropType<TourTarget | null> },
    translations: { type: Object as PropType<TourProps['translations']> },
    /** 本实例三张 Tour 浮层的 Portal 容器；优先于应用级配置。 */
    container: { type: Object as PropType<Element> },
  },
  // open-change / value-change 携带对象；update:* 携带裸值，支持 v-model:open 与 v-model:value
  emits: {
    'open-change': (_details: PayloadOf<TourProps, 'onOpenChange'>) => true,
    'update:open': (_open: PayloadOf<TourProps, 'onOpenChange'>['open']) => true,
    'value-change': (_details: PayloadOf<TourProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<TourProps, 'onValueChange'>['value']) => true,
    'complete': (_details: PayloadOf<TourProps, 'onComplete'>) => true,
    'skip': (_details: PayloadOf<TourProps, 'onSkip'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TourRootSlotProps) => VNode[]
  }>,
  // 转发开合、步序、完成与放弃四类事件（含 v-model），建上下文下发，渲染根节点并经默认插槽交出状态与命令
  setup(props, { slots, emit }) {
    const ctx = useTour(withXhConfig('tour', props) as TourProps, {
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
      onValueChange: (details) => {
        emit('value-change', details)
        emit('update:value', details.value)
      },
      onComplete: details => emit('complete', details),
      onSkip: details => emit('skip', details),
    }, () => props.container)
    provideTour(ctx)
    // 经插槽暴露状态与走步、放弃等命令，供浮层外的按钮使用
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      open: ctx.api.value.open,
      value: ctx.api.value.value,
      count: ctx.api.value.count,
      currentStep: ctx.api.value.currentStep,
      firstStep: ctx.api.value.firstStep,
      lastStep: ctx.api.value.lastStep,
      progressText: ctx.api.value.progressText,
      setOpen: ctx.api.value.setOpen,
      setValue: ctx.api.value.setValue,
      goToNextStep: ctx.api.value.goToNextStep,
      goToPrevStep: ctx.api.value.goToPrevStep,
      skip: ctx.api.value.skip,
      remeasure: ctx.api.value.remeasure,
    }))
  },
})

export const XhTourBackdrop = defineComponent({
  name: 'XhTourBackdrop',
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到遮罩上
  inheritAttrs: false,
  // 遮罩：搬到与浮层同一个落点，收起跟着退场闸门走
  setup(_, { slots, attrs }) {
    const ctx = useTourContext()
    // 与浮层同去一个落点：遮罩留在原地就会被面板甩下，两层不再叠在一起
    return () => h(XhPortal, { to: ctx.portalTarget.value, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getBackdropProps(), attrs),
        // 收起跟着退场闸门走：遮罩的淡出与气泡的退场并行播
        hidden: (!ctx.visible.value || !ctx.showBackdrop()) || undefined,
        ref: (el: unknown) => { ctx.backdropRef.value = el as HTMLElement },
      }, slots.default?.()),
    ])
  },
})

export const XhTourSpotlight = defineComponent({
  name: 'XhTourSpotlight',
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到高亮框上
  inheritAttrs: false,
  // 高亮框：与遮罩同落点；居中步不画
  setup(_, { attrs }) {
    const ctx = useTourContext()
    // 高亮框与遮罩是同一层暗幕的两半，必须一起搬
    return () => h(XhPortal, { to: ctx.portalTarget.value, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getSpotlightProps(), attrs),
        // 收起跟着退场闸门走：高亮框的退场与气泡并行播；居中步照常不画
        hidden: (!ctx.visible.value || !ctx.api.value.anchored) || undefined,
        ref: (el: unknown) => { ctx.spotlightRef.value = el as HTMLElement },
      }),
    ])
  },
})

export const XhTourPositioner = defineComponent({
  name: 'XhTourPositioner',
  // 根是 Teleport，Vue 不会把直通属性合上去，作者写的 class 与 style 得自己接住落到 positioner 上
  inheritAttrs: false,
  // 定位层：搬进 portal 落点，收起跟着退场闸门走
  setup(_, { slots, attrs }) {
    const ctx = useTourContext()
    // 搬到 portal 落点：留在原地的话，宿主祖先只要建了层叠上下文就能盖住浮层
    return () => h(XhPortal, { to: ctx.portalTarget.value, present: ctx.visible.value }, () => [
      h('div', {
        ...mergeProps(ctx.api.value.getPositionerProps(), attrs),
        // 定位层收起跟着退场闸门走：它先 display:none 的话，里面气泡的退场一帧都播不出来
        hidden: !ctx.visible.value || undefined,
        ref: (el: unknown) => { ctx.positionerRef.value = el as HTMLElement },
      }, slots.default?.()),
    ])
  },
})

export const XhTourContent = defineComponent({
  name: 'XhTourContent',
  // 气泡内容：收起跟着退场闸门走，hidden 与内联 display 一并处理
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

// 标题与描述的文字取自步骤声明，有插槽则用插槽
export const XhTourTitle = defineComponent({
  name: 'XhTourTitle',
  // 标题：登记进标题链，没写插槽就显示当前步的 title
  setup(_, { slots }) {
    const ctx = useTourContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    return () => h(
      'h2',
      ctx.api.value.getTitleProps(),
      slots.default?.() ?? ctx.api.value.currentStep?.title,
    )
  },
})

export const XhTourDescription = defineComponent({
  name: 'XhTourDescription',
  // 说明：没写插槽就显示当前步的 description
  setup(_, { slots }) {
    const ctx = useTourContext()
    // 读不出一句话的说明不进描述链
    const el = useDescriptionPart(ctx.presence)
    return () => h(
      'p',
      { ...ctx.api.value.getDescriptionProps(), ref: el },
      slots.default?.() ?? ctx.api.value.currentStep?.description,
    )
  },
})

export const XhTourProgressText = defineComponent({
  name: 'XhTourProgressText',
  // 进度文案：没写插槽就显示 progressText
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h(
      'span',
      ctx.api.value.getProgressTextProps(),
      slots.default?.() ?? ctx.api.value.progressText,
    )
  },
})

/** 圆点组：未提供默认插槽时按步数铺设圆点，作者提供后按作者的内容。 */
export const XhTourProgressIndicator = defineComponent({
  name: 'XhTourProgressIndicator',
  // 圆点组：没写插槽就按步数铺圆点，写了就用作者的
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => {
      const api = ctx.api.value
      const dots = Array.from({ length: api.count }, (_, index) =>
        h('div', api.getProgressDotProps({ index })))
      return h(
        'div',
        api.getProgressIndicatorProps(),
        slots.default?.() ?? dots,
      )
    }
  },
})

export const XhTourProgressDot = defineComponent({
  name: 'XhTourProgressDot',
  props: {
    // 圆点对应的步序，0 基；兼收字符串
    index: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 单个圆点：index 兼收字符串
  setup(props) {
    const ctx = useTourContext()
    return () => h('div', ctx.api.value.getProgressDotProps({ index: Number(props.index) }))
  },
})

export const XhTourPrevTrigger = defineComponent({
  name: 'XhTourPrevTrigger',
  // 上一步按钮：首步时原生禁用
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h('button', ctx.api.value.getPrevTriggerProps(), slots.default?.())
  },
})

export const XhTourNextTrigger = defineComponent({
  name: 'XhTourNextTrigger',
  // 下一步按钮：末步时它的语义是完成
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h('button', ctx.api.value.getNextTriggerProps(), slots.default?.())
  },
})

export const XhTourSkipTrigger = defineComponent({
  name: 'XhTourSkipTrigger',
  // 跳过按钮：放弃引导
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h('button', ctx.api.value.getSkipTriggerProps(), slots.default?.())
  },
})

export const XhTourCloseTrigger = defineComponent({
  name: 'XhTourCloseTrigger',
  // 关闭按钮
  setup(_, { slots }) {
    const ctx = useTourContext()
    return () => h('button', ctx.api.value.getCloseTriggerProps(), slots.default?.())
  },
})

export const XhTourArrow = defineComponent({
  name: 'XhTourArrow',
  // 箭头：居中步不出
  setup() {
    const ctx = useTourContext()
    return () => h('div', ctx.api.value.getArrowProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhTourArrowProps = PropsOf<typeof XhTourArrow>
export type XhTourBackdropProps = PropsOf<typeof XhTourBackdrop>
export type XhTourCloseTriggerProps = PropsOf<typeof XhTourCloseTrigger>
export type XhTourContentProps = PropsOf<typeof XhTourContent>
export type XhTourDescriptionProps = PropsOf<typeof XhTourDescription>
export type XhTourNextTriggerProps = PropsOf<typeof XhTourNextTrigger>
export type XhTourPositionerProps = PropsOf<typeof XhTourPositioner>
export type XhTourPrevTriggerProps = PropsOf<typeof XhTourPrevTrigger>
export type XhTourProgressDotProps = PropsOf<typeof XhTourProgressDot>
export type XhTourProgressIndicatorProps = PropsOf<typeof XhTourProgressIndicator>
export type XhTourProgressTextProps = PropsOf<typeof XhTourProgressText>
export type XhTourRootProps = PropsOf<typeof XhTourRoot>
export type XhTourSkipTriggerProps = PropsOf<typeof XhTourSkipTrigger>
export type XhTourSpotlightProps = PropsOf<typeof XhTourSpotlight>
export type XhTourTitleProps = PropsOf<typeof XhTourTitle>
