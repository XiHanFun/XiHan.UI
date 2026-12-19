/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size } from '@xihan-ui/core'
import type { CarouselApi, CarouselEffect, CarouselSchema, CarouselTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { renderSlot } from '../../runtime/slot-content'
import { CarouselProvider, useCarouselContext } from './context'
import { useCarousel } from './use-carousel'

type CarouselProps = CarouselSchema['props']

/** 函数式 children 的载荷：当前页与翻页区间、自动播放与拖拽状态，以及翻页、播放的命令。 */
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

/** 根上自有的取值；dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'dir'>

export interface XhCarouselRootProps extends RootElementProps {
  page?: number
  defaultPage?: number
  slideCount?: number
  slidesPerPage?: number
  slidesPerMove?: number
  orientation?: Orientation
  /** 文字方向；只在作者显式提供时才写入，写死会切断从 RTL 祖先继承的方向。 */
  dir?: Direction
  loop?: boolean
  /** 布尔或毫秒：true 使用默认间隔，数值即间隔。 */
  autoplay?: boolean | number
  allowPointerDrag?: boolean
  spacing?: string
  /** 换页方式：slide 轨道平移（缺省）；fade 条目叠放、新一页淡入旧一页淡出，一页只放一张。 */
  effect?: CarouselEffect
  /** 尺寸：sm / md / lg，默认 md；翻页与播放三颗钮是圆形浮层钮，视觉盒 24 / 24 / 28px、字形 12 / 16 / 20px。 */
  size?: Size
  translations?: Partial<CarouselTranslations>
  onPageChange?: CarouselProps['onPageChange']
  children?: SlotChildren<CarouselRootSlotProps>
}

/** 根部件：建立轮播机器并经上下文分发，把悬停与焦点接给自动播放，再把状态与操作方法交给 children。 */
export function XhCarouselRoot({
  page,
  defaultPage,
  slideCount,
  slidesPerPage,
  slidesPerMove,
  orientation,
  dir,
  loop,
  autoplay,
  allowPointerDrag,
  spacing,
  effect,
  size,
  translations,
  onPageChange,
  children,
  ...rest
}: XhCarouselRootProps): ReactNode {
  const ctx = useCarousel(withXhConfig('carousel', {
    page,
    defaultPage,
    slideCount,
    slidesPerPage,
    slidesPerMove,
    orientation,
    dir,
    loop,
    autoplay,
    allowPointerDrag,
    spacing,
    effect,
    size,
    translations,
    onPageChange,
  }) as CarouselProps)
  const api = ctx.api
  // 根上的 onPointerEnter / onPointerLeave 是 DOM 的 pointerenter / pointerleave（不冒泡）。
  // React 的同名合成事件是从 pointerover / pointerout 合出来的，指针在幻灯片之间划过也会重放一遍，
  // 自动播放的按停与续播会跟着乱跳——装成原生监听器，到达路径才与另外两家一致。
  // onFocusIn / onFocusOut 归到的 onFocus / onBlur 本就是冒泡的 focusin / focusout，不动它们
  const bind = useNativeEvents(
    api.getRootProps(),
    ['onPointerEnter', 'onPointerLeave'],
  )
  return (
    <CarouselProvider value={ctx}>
      <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
        {renderSlot(children, {
          page: api.page,
          totalPages: api.totalPages,
          slideCount: api.slideCount,
          slideRange: api.slideRange,
          pageSnapPoints: api.pageSnapPoints,
          canScrollPrev: api.canScrollPrev,
          canScrollNext: api.canScrollNext,
          autoplaying: api.autoplaying,
          paused: api.paused,
          autoplayStopped: api.autoplayStopped,
          dragging: api.dragging,
          isInView: api.isInView,
          setPage: api.setPage,
          goToPrev: api.goToPrev,
          goToNext: api.goToNext,
          play: api.play,
          pause: api.pause,
          resume: api.resume,
        })}
      </div>
    </CarouselProvider>
  )
}

XhCarouselRoot.xhEvents = ['page-change'] as const

export interface XhCarouselViewportProps extends ComponentPropsWithRef<'div'> {}
/** 测量幻灯片的盒子：轨道在其中位移，触摸也落在它上面。 */
export function XhCarouselViewport({ children, ...rest }: XhCarouselViewportProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <div {...mergeReactProps(ctx.api.getViewportProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhCarouselListProps extends ComponentPropsWithRef<'div'> {}
/** 轨道部件：套用 connect 给的轨道属性（位移、过渡开关随页码与拖拽更新），幻灯片放在它里面。 */
export function XhCarouselList({ children, ...rest }: XhCarouselListProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <div {...mergeReactProps(ctx.api.getListProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhCarouselItemProps extends ComponentPropsWithRef<'div'> {
  /** 该张的下标，0 基；兼收字符串。 */
  index: number | string
}
/** 单张幻灯片：按 index 取条目属性（是否在可见页、无障碍名、占位宽度）。 */
export function XhCarouselItem({ index, children, ...rest }: XhCarouselItemProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getItemProps({ index: Number(index) }),
        rest,
      )}
    >
      {children}
    </div>
  )
}

export interface XhCarouselPrevTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 上一页按钮：到首页且不循环时由 connect 标成禁用。 */
export function XhCarouselPrevTrigger({ children, ...rest }: XhCarouselPrevTriggerProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <button {...mergeReactProps(ctx.api.getPrevTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhCarouselNextTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 下一页按钮：到末页且不循环时由 connect 标成禁用。 */
export function XhCarouselNextTrigger({ children, ...rest }: XhCarouselNextTriggerProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <button {...mergeReactProps(ctx.api.getNextTriggerProps(), rest)}>
      {children}
    </button>
  )
}

/** 函数式 children 的载荷：用户是否已按下停止，不含悬停与焦点两路的临时暂停。 */
export interface CarouselAutoplayTriggerSlotProps {
  stopped: boolean
}

export interface XhCarouselAutoplayTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'children'> {
  children?: SlotChildren<CarouselAutoplayTriggerSlotProps>
}

/**
 * 播放 / 暂停开关。开启 autoplay 后应当渲染它：
 * 自动翻页必须有一处能够停止，且停止之后不会被其他交互重新启动。
 */
export function XhCarouselAutoplayTrigger({ children, ...rest }: XhCarouselAutoplayTriggerProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <button
      {...mergeReactProps(
        ctx.api.getAutoplayTriggerProps(),
        rest,
      )}
    >
      {renderSlot(children, { stopped: ctx.api.autoplayStopped })}
    </button>
  )
}

export interface XhCarouselIndicatorGroupProps extends ComponentPropsWithRef<'div'> {}
/** 分页点容器：给所有指示点一个分组名。 */
export function XhCarouselIndicatorGroup({ children, ...rest }: XhCarouselIndicatorGroupProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <div {...mergeReactProps(ctx.api.getIndicatorGroupProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhCarouselIndicatorProps extends ComponentPropsWithRef<'button'> {
  /** 指示点对应的页码，0 基；兼收字符串。 */
  index: number | string
}
/** 单个分页点：index 是页码（从 0 起），当前页会标 aria-current。 */
export function XhCarouselIndicator({ index, children, ...rest }: XhCarouselIndicatorProps): ReactNode {
  const ctx = useCarouselContext()
  return (
    <button
      {...mergeReactProps(
        ctx.api.getIndicatorProps({ index: Number(index) }),
        rest,
      )}
    >
      {children}
    </button>
  )
}
