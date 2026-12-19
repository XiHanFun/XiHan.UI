/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size } from '@xihan-ui/core'
import type { CarouselApi, CarouselEffect, CarouselSchema, CarouselTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideCarousel, useCarouselContext } from './context'
import { useCarousel } from './use-carousel'

type CarouselProps = CarouselSchema['props']

/** 默认插槽的载荷：当前页与翻页区间、自动播放与拖拽状态，以及翻页、播放的命令。 */
export type CarouselRootSlotProps = Pick<
  CarouselApi,
  | 'page'
  | 'totalPages'
  | 'slideCount'
  | 'slideRange'
  | 'pageSnapPoints'
  | 'canScrollPrev'
  | 'canScrollNext'
  | 'autoplaying'
  | 'paused'
  | 'autoplayStopped'
  | 'dragging'
  | 'isInView'
  | 'setPage'
  | 'goToPrev'
  | 'goToNext'
  | 'play'
  | 'pause'
  | 'resume'
>

export const XhCarouselRoot = defineComponent({
  name: 'XhCarouselRoot',
  // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    page: { type: Number },
    defaultPage: { type: Number },
    slideCount: { type: Number },
    slidesPerPage: { type: Number },
    slidesPerMove: { type: Number },
    orientation: { type: String as PropType<Orientation> },
    dir: { type: String as PropType<Direction> },
    loop: { type: Boolean, default: undefined },
    // 布尔或毫秒：true 用默认间隔，数值即间隔
    autoplay: { type: [Boolean, Number] as PropType<boolean | number>, default: undefined },
    allowPointerDrag: { type: Boolean, default: undefined },
    spacing: { type: String },
    effect: { type: String as PropType<CarouselEffect> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<CarouselTranslations>> },
  },
  // page-change 携带 { page }，update:page 携带裸页码
  emits: {
    'page-change': (_details: PayloadOf<CarouselProps, 'onPageChange'>) => true,
    'update:page': (_page: PayloadOf<CarouselProps, 'onPageChange'>['page']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: CarouselRootSlotProps) => VNode[]
  }>,
  // 先建 notify，把页码变化同时发成 page-change 与 update:page；再建机器并经 provide 下发，渲染根节点，状态与方法交给默认插槽
  setup(props, { slots, emit }) {
    const notify: CarouselProps['onPageChange'] = (details) => {
      emit('page-change', details)
      emit('update:page', details.page)
    }
    const ctx = useCarousel(withXhConfig('carousel', props) as CarouselProps, notify)
    provideCarousel(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      page: ctx.api.value.page,
      totalPages: ctx.api.value.totalPages,
      slideCount: ctx.api.value.slideCount,
      slideRange: ctx.api.value.slideRange,
      pageSnapPoints: ctx.api.value.pageSnapPoints,
      canScrollPrev: ctx.api.value.canScrollPrev,
      canScrollNext: ctx.api.value.canScrollNext,
      autoplaying: ctx.api.value.autoplaying,
      paused: ctx.api.value.paused,
      autoplayStopped: ctx.api.value.autoplayStopped,
      dragging: ctx.api.value.dragging,
      isInView: ctx.api.value.isInView,
      setPage: ctx.api.value.setPage,
      goToPrev: ctx.api.value.goToPrev,
      goToNext: ctx.api.value.goToNext,
      play: ctx.api.value.play,
      pause: ctx.api.value.pause,
      resume: ctx.api.value.resume,
    }))
  },
})

export const XhCarouselViewport = defineComponent({
  name: 'XhCarouselViewport',
  // 取上下文，渲染视口 div（读屏播报区域与拖拽手势都挂在它上面）
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h('div', ctx.api.value.getViewportProps(), slots.default?.())
  },
})

export const XhCarouselList = defineComponent({
  name: 'XhCarouselList',
  // 取上下文，渲染轨道 div（位移、过渡开关随页码与拖拽更新）
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h('div', ctx.api.value.getListProps(), slots.default?.())
  },
})

export const XhCarouselItem = defineComponent({
  name: 'XhCarouselItem',
  props: {
    // 下标由作者声明，兼收字符串以支持模板里写 index="0"
    index: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 取上下文，按 index（字符串转数字）渲染一张幻灯片
  setup(props, { slots }) {
    const ctx = useCarouselContext()
    return () => h(
      'div',
      ctx.api.value.getItemProps({ index: Number(props.index) }),
      slots.default?.(),
    )
  },
})

export const XhCarouselPrevTrigger = defineComponent({
  name: 'XhCarouselPrevTrigger',
  // 取上下文，渲染上一页按钮
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h('button', ctx.api.value.getPrevTriggerProps(), slots.default?.())
  },
})

export const XhCarouselNextTrigger = defineComponent({
  name: 'XhCarouselNextTrigger',
  // 取上下文，渲染下一页按钮
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h('button', ctx.api.value.getNextTriggerProps(), slots.default?.())
  },
})

/**
 * 播放 / 暂停开关。开启 autoplay 后应当渲染它：
 * 自动翻页必须有一处能够停止，且停止之后不会被其他交互重新启动。
 *
 * 插槽得到的 `stopped` 是用户是否已按下停止，不含悬停与焦点两路的临时暂停。
 */
export const XhCarouselAutoplayTrigger = defineComponent({
  name: 'XhCarouselAutoplayTrigger',
  slots: Object as SlotsType<{
    default?: (props: { stopped: boolean }) => VNode[]
  }>,
  // 取上下文，渲染播放 / 暂停开关，并把「用户是否已按停」交给插槽
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h(
      'button',
      ctx.api.value.getAutoplayTriggerProps(),
      slots.default?.({ stopped: ctx.api.value.autoplayStopped }),
    )
  },
})

export const XhCarouselIndicatorGroup = defineComponent({
  name: 'XhCarouselIndicatorGroup',
  // 取上下文，渲染分页点容器
  setup(_, { slots }) {
    const ctx = useCarouselContext()
    return () => h('div', ctx.api.value.getIndicatorGroupProps(), slots.default?.())
  },
})

export const XhCarouselIndicator = defineComponent({
  name: 'XhCarouselIndicator',
  props: {
    // 指示点对应的页码，0 基；兼收字符串
    index: { type: [Number, String] as PropType<number | string>, required: true },
  },
  // 取上下文，按 index（字符串转数字）渲染一个分页点
  setup(props, { slots }) {
    const ctx = useCarouselContext()
    return () => h(
      'button',
      ctx.api.value.getIndicatorProps({ index: Number(props.index) }),
      slots.default?.(),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhCarouselAutoplayTriggerProps = PropsOf<typeof XhCarouselAutoplayTrigger>
export type XhCarouselIndicatorProps = PropsOf<typeof XhCarouselIndicator>
export type XhCarouselIndicatorGroupProps = PropsOf<typeof XhCarouselIndicatorGroup>
export type XhCarouselItemProps = PropsOf<typeof XhCarouselItem>
export type XhCarouselListProps = PropsOf<typeof XhCarouselList>
export type XhCarouselNextTriggerProps = PropsOf<typeof XhCarouselNextTrigger>
export type XhCarouselPrevTriggerProps = PropsOf<typeof XhCarouselPrevTrigger>
export type XhCarouselRootProps = PropsOf<typeof XhCarouselRoot>
export type XhCarouselViewportProps = PropsOf<typeof XhCarouselViewport>
