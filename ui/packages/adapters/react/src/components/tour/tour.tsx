/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement } from '@xihan-ui/core'
import type { TourApi, TourSchema, TourStep, TourTarget, TourTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotPaints } from '../../runtime/slot-content'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { TourProvider, useTourContext } from './context'
import { useTour } from './use-tour'

type TourProps = TourSchema['props']

/** 函数式 children 的载荷：引导的开合与步序状态，以及开关、切换步骤、放弃与校准位置的动作。 */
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

export interface XhTourRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 本实例三张 Tour 浮层的 Portal 容器；优先于应用级配置。 */
  container?: () => Element | null
  steps?: TourStep[]
  value?: number
  defaultValue?: number
  open?: boolean
  defaultOpen?: boolean
  placement?: Placement
  offset?: number
  /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
  dir?: Direction
  closeOnEscape?: boolean
  closeOnInteractOutside?: boolean
  showBackdrop?: boolean
  spotlightPadding?: number
  autoScroll?: boolean
  /** 目标缺席时等它出现的时长（ms），默认 3000；0 即不等。 */
  targetTimeout?: number
  /** 引导只在这块区域里进行：遮罩只盖它、高亮框裁在它里面，区域外照常可用；省略即整个视口。 */
  boundary?: TourTarget | null
  translations?: Partial<TourTranslations>
  onOpenChange?: TourProps['onOpenChange']
  onValueChange?: TourProps['onValueChange']
  onComplete?: TourProps['onComplete']
  onSkip?: TourProps['onSkip']
  children?: SlotChildren<TourRootSlotProps>
}

/** 引导根：合并全局配置建机器，提供上下文，并把状态与走步、放弃等命令经 children 载荷交出。 */
export function XhTourRoot({
  container,
  steps,
  value,
  defaultValue,
  open,
  defaultOpen,
  placement,
  offset,
  dir,
  closeOnEscape,
  closeOnInteractOutside,
  showBackdrop,
  spotlightPadding,
  autoScroll,
  targetTimeout,
  boundary,
  translations,
  onOpenChange,
  onValueChange,
  onComplete,
  onSkip,
  children,
  ...rest
}: XhTourRootProps): ReactNode {
  const ctx = useTour(withXhConfig('tour', {
    steps,
    value,
    defaultValue,
    open,
    defaultOpen,
    placement,
    offset,
    dir,
    closeOnEscape,
    closeOnInteractOutside,
    showBackdrop,
    spotlightPadding,
    autoScroll,
    targetTimeout,
    boundary,
    translations,
    onOpenChange,
    onValueChange,
    onComplete,
    onSkip,
  }) as TourProps, container)
  const api = ctx.api
  // 经 children 载荷交出状态与走步、放弃等命令，供浮层外的按钮使用
  return (
    <TourProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest)}>
        {renderSlot(children, {
          open: api.open,
          value: api.value,
          count: api.count,
          currentStep: api.currentStep,
          firstStep: api.firstStep,
          lastStep: api.lastStep,
          progressText: api.progressText,
          setOpen: api.setOpen,
          setValue: api.setValue,
          goToNextStep: api.goToNextStep,
          goToPrevStep: api.goToPrevStep,
          skip: api.skip,
          remeasure: api.remeasure,
        })}
      </div>
    </TourProvider>
  )
}

XhTourRoot.xhEvents = ['open-change', 'value-change', 'complete', 'skip'] as const

export interface XhTourBackdropProps extends ComponentPropsWithRef<'div'> {}
/** 遮罩：搬到与浮层同一个落点，收起跟着退场闸门走；showBackdrop 为 false 时不显示。 */
export function XhTourBackdrop({ children, ...rest }: XhTourBackdropProps): ReactNode {
  const ctx = useTourContext()
  // 与浮层同去一个落点：遮罩留在原地就会被面板甩下，两层不再叠在一起
  return (
    <XhPortal container={ctx.portalContainer} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getBackdropProps(),
          rest,
          {
            // 收起跟着退场闸门走：遮罩的淡出与气泡的退场并行播
            hidden: (!ctx.rendered || !ctx.showBackdrop) || undefined,
            ref: (el: HTMLDivElement | null) => { ctx.backdropRef.current = el },
          },
        )}
      >
        {children}
      </div>
    </XhPortal>
  )
}

export interface XhTourSpotlightProps extends ComponentPropsWithRef<'div'> {}
/** 高亮框：与遮罩同落点；居中步（没有锚点）不画。 */
export function XhTourSpotlight({ ...rest }: XhTourSpotlightProps): ReactNode {
  const ctx = useTourContext()
  // 高亮框与遮罩是同一层暗幕的两半，必须一起搬
  return (
    <XhPortal container={ctx.portalContainer} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getSpotlightProps(),
          rest,
          // 收起跟着退场闸门走：高亮框的退场与气泡并行播；居中步照常不画
          {
            hidden: (!ctx.rendered || !ctx.api.anchored) || undefined,
            ref: (el: HTMLDivElement | null) => { ctx.spotlightRef.current = el },
          },
        )}
      />
    </XhPortal>
  )
}

export interface XhTourPositionerProps extends ComponentPropsWithRef<'div'> {}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhTourPositioner({ children, ...rest }: XhTourPositionerProps): ReactNode {
  const ctx = useTourContext()
  return (
    <XhPortal container={ctx.portalContainer} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getPositionerProps(),
          rest,
          {
            // 定位层收起跟着退场闸门走：它先 display:none 的话，里面气泡的退场一帧都播不出来
            hidden: !ctx.rendered || undefined,
            ref: (el: HTMLDivElement | null) => { ctx.positionerRef.current = el },
          },
        )}
      >
        {children}
      </div>
    </XhPortal>
  )
}

export interface XhTourContentProps extends ComponentPropsWithRef<'div'> {}
/** 气泡内容：hidden 与内联 display 都等退场播完才落，并登记节点供闸门读取退场动画。 */
export function XhTourContent({ children, ...rest }: XhTourContentProps): ReactNode {
  const ctx = useTourContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getContentProps(),
        rest,
        {
          // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
          // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
          hidden: !ctx.rendered || undefined,
          style: ctx.rendered ? undefined : { display: 'none' },
          ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
        },
      )}
    >
      {children}
    </div>
  )
}

export interface XhTourTitleProps extends ComponentPropsWithRef<'h2'> {}
// 标题与描述的文字取自步骤声明，作者写了内容就用作者的
export function XhTourTitle({ children, ...rest }: XhTourTitleProps): ReactNode {
  const ctx = useTourContext()
  useTitleDescriptionPart(ctx.presence, 'title')
  return (
    <h2 {...mergeReactProps(ctx.api.getTitleProps(), rest)}>
      {slotPaints(children) ? children : ctx.api.currentStep?.title}
    </h2>
  )
}

export interface XhTourDescriptionProps extends ComponentPropsWithRef<'p'> {}
/** 说明：写了子内容用子内容，否则显示当前步声明的 description，并登记进描述链。 */
export function XhTourDescription({ children, ...rest }: XhTourDescriptionProps): ReactNode {
  const ctx = useTourContext()
  // 读不出一句话的说明不进描述链
  const el = useDescriptionPart(ctx.presence)
  return (
    <p {...mergeReactProps({ ...ctx.api.getDescriptionProps() as Record<string, unknown>, ref: el }, rest as Record<string, unknown>)}>
      {slotPaints(children) ? children : ctx.api.currentStep?.description}
    </p>
  )
}

export interface XhTourProgressTextProps extends ComponentPropsWithRef<'span'> {}
/** 进度文案：没写子内容时显示当前步序与总步数。 */
export function XhTourProgressText({ children, ...rest }: XhTourProgressTextProps): ReactNode {
  const ctx = useTourContext()
  return (
    <span {...mergeReactProps(ctx.api.getProgressTextProps(), rest)}>
      {slotPaints(children) ? children : ctx.api.progressText}
    </span>
  )
}

export interface XhTourProgressIndicatorProps extends ComponentPropsWithRef<'div'> {}
/** 圆点组：未提供 children 时按步数铺设圆点，作者提供后按作者的内容。 */
export function XhTourProgressIndicator({ children, ...rest }: XhTourProgressIndicatorProps): ReactNode {
  const ctx = useTourContext()
  const api = ctx.api
  return (
    <div {...mergeReactProps(api.getProgressIndicatorProps(), rest)}>
      {slotPaints(children)
        ? children
        : Array.from({ length: api.count }, (_, index) => (
            <div key={index} {...api.getProgressDotProps({ index })} />
          ))}
    </div>
  )
}

export interface XhTourProgressDotProps extends ComponentPropsWithRef<'div'> {
  /** 圆点对应的步序，0 基；兼收字符串。 */
  index: number | string
}
/** 进度圆点：index 是它对应的步序（0 基）。 */
export function XhTourProgressDot({ index, ...rest }: XhTourProgressDotProps): ReactNode {
  const ctx = useTourContext()
  return <div {...mergeReactProps(ctx.api.getProgressDotProps({ index: Number(index) }), rest)} />
}

export interface XhTourPrevTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 上一步按钮：首步时原生禁用。 */
export function XhTourPrevTrigger({ children, ...rest }: XhTourPrevTriggerProps): ReactNode {
  const ctx = useTourContext()
  return <button {...mergeReactProps(ctx.api.getPrevTriggerProps(), rest)}>{children}</button>
}

export interface XhTourNextTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 下一步按钮：末步时它的语义是完成。 */
export function XhTourNextTrigger({ children, ...rest }: XhTourNextTriggerProps): ReactNode {
  const ctx = useTourContext()
  return <button {...mergeReactProps(ctx.api.getNextTriggerProps(), rest)}>{children}</button>
}

export interface XhTourSkipTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 跳过按钮：放弃引导。 */
export function XhTourSkipTrigger({ children, ...rest }: XhTourSkipTriggerProps): ReactNode {
  const ctx = useTourContext()
  return <button {...mergeReactProps(ctx.api.getSkipTriggerProps(), rest)}>{children}</button>
}

export interface XhTourCloseTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 关闭按钮。 */
export function XhTourCloseTrigger({ children, ...rest }: XhTourCloseTriggerProps): ReactNode {
  const ctx = useTourContext()
  return <button {...mergeReactProps(ctx.api.getCloseTriggerProps(), rest)}>{children}</button>
}

export interface XhTourArrowProps extends ComponentPropsWithRef<'div'> {}
/** 箭头：指向目标，居中步不出。 */
export function XhTourArrow({ ...rest }: XhTourArrowProps): ReactNode {
  const ctx = useTourContext()
  return <div {...mergeReactProps(ctx.api.getArrowProps(), rest)} />
}
