/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Placement, Size, VirtualAnchor } from '@xihan-ui/core'
import type { HoverCardApi, HoverCardSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { AsChildProps } from '../../runtime/as-child'
import type { SlotChildren } from '../../runtime/slot-content'
import { renderAsChild } from '../../runtime/as-child'
import { mergePartProps, mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { XhPortal } from '../../runtime/portal'
import { renderSlot } from '../../runtime/slot-content'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { machineHostRef } from '../../runtime/use-machine'
import { useOverlayScrollbars } from '../../runtime/use-overlay-scrollbars'
import { HoverCardProvider, useHoverCardContext } from './context'
import { useHoverCard } from './use-hover-card'

type HoverCardProps = HoverCardSchema['props']

/** 函数式 children 的载荷：卡片的展开态与开合命令。 */
export interface HoverCardRootSlotProps extends Pick<HoverCardApi, 'open' | 'setOpen'> {}

export interface XhHoverCardRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'dir'> {
  open?: boolean
  defaultOpen?: boolean
  placement?: Placement
  offset?: number
  /** 交叉轴上再挪多少（px），缺省 0；正值往结束方向，RTL 下行内轴往左。 */
  crossOffset?: number
  /** 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧。 */
  flip?: boolean
  /** 碰撞边界：卡片只在这块区域与视口的交集里摆。收元素或带 getBoundingClientRect() 的对象。 */
  boundary?: Element | VirtualAnchor | null
  /** 第一次展开时才挂载 content 里的内容，默认 false。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载 content 里的内容，默认 false；下次展开重新挂载。 */
  unmountOnExit?: boolean
  /** 悬停进入到展开的等待毫秒。 */
  openDelay?: number
  /** 指针离开到收起的等待毫秒。 */
  closeDelay?: number
  /** 文字方向；浮层迁移到落点后无法继承作者子树上的方向，需要 RTL 时显式提供。 */
  dir?: Direction
  /** 只关闭卡片本身，trigger 元素照常可聚焦。 */
  disabled?: boolean
  size?: Size
  onOpenChange?: HoverCardProps['onOpenChange']
  children?: SlotChildren<HoverCardRootSlotProps>
}

/** 根：登记机器并提供上下文，根节点登记为机器宿主；children 拿到 open 与 setOpen。 */
export function XhHoverCardRoot({
  open,
  defaultOpen,
  placement,
  offset,
  crossOffset,
  flip,
  boundary,
  lazyMount,
  unmountOnExit,
  openDelay,
  closeDelay,
  dir,
  disabled,
  size,
  onOpenChange,
  children,
  ...rest
}: XhHoverCardRootProps): ReactNode {
  const ctx = useHoverCard({
    open,
    defaultOpen,
    placement,
    offset,
    crossOffset,
    flip,
    boundary,
    lazyMount,
    unmountOnExit,
    openDelay,
    closeDelay,
    dir,
    disabled,
    size,
    onOpenChange,
  } as HoverCardProps)
  return (
    <HoverCardProvider value={ctx}>
      <div {...mergeReactProps(ctx.api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {renderSlot(children, { open: ctx.api.open, setOpen: ctx.api.setOpen })}
      </div>
    </HoverCardProvider>
  )
}

XhHoverCardRoot.xhEvents = ['open-change'] as const

export interface XhHoverCardTriggerProps extends ComponentPropsWithRef<'button'>, AsChildProps {}

/** 触发器：合并部件属性与作者属性，登记 trigger 引用；指针进出与聚焦装成原生监听器。 */
export function XhHoverCardTrigger({ children, asChild, ...rest }: XhHoverCardTriggerProps): ReactNode {
  const ctx = useHoverCardContext()
  // 指针进出与聚焦装成原生监听器：这三个事件不冒泡，委派在根容器上的合成事件收不到。
  // onBlur 不动——connect 挂的是失焦离场判定，React 的 onBlur 收的正是冒泡的 focusout
  const bind = useNativeEvents(
    ctx.api.getTriggerProps(),
    ['onFocus', 'onPointerEnter', 'onPointerLeave'],
  )
  const props = mergePartProps(
    mergeReactProps(
      bind.attrs,
      { ref: bind.ref },
      { ref: (el: HTMLElement | null) => { ctx.triggerRef.current = el } },
    ),
    rest,
  )
  return renderAsChild(asChild, children, props, 'hover-card', (p, kids) => <button {...p}>{kids}</button>)
}

export interface XhHoverCardPositionerProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}
/** 迁移到浮层落点：留在原地时，宿主祖先只要建立了层叠上下文就能遮住浮层。 */
export function XhHoverCardPositioner({ children, container, ...rest }: XhHoverCardPositionerProps): ReactNode {
  const ctx = useHoverCardContext()
  // 卡片内容的自绘条：与 content 同级、绝对定位不占布局，壳是这层已经 fixed 的 positioner；浮层里走 4px 档
  const bars = useOverlayScrollbars({ present: () => ctx.rendered, scrollable: () => ctx.contentRef.current, props: () => ({ size: 'sm' }) })
  return (
    <XhPortal container={container ?? ctx.portalContainer} source={ctx.triggerRef} present={ctx.rendered}>
      <div
        {...mergeReactProps(
          ctx.api.getPositionerProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.positionerRef.current = el } },
        )}
      >
        {children}
        {bars.render()}
      </div>
    </XhPortal>
  )
}

export interface XhHoverCardContentProps extends ComponentPropsWithRef<'div'> {}
/** 内容面板：指针进出装成原生监听器；收起跟着退场闸门走，内容按懒挂载与退场卸载的设置决定挂不挂。 */
export function XhHoverCardContent({ children, ...rest }: XhHoverCardContentProps): ReactNode {
  const ctx = useHoverCardContext()
  // 只摘指针进出：content 上那两个焦点处理器挂的是冒泡的 focusin / focusout，
  // 归一化后正好落在 React 的 onFocus / onBlur 上，改装成原生监听器反而收不到后代
  const bind = useNativeEvents(
    ctx.api.getContentProps(),
    ['onPointerEnter', 'onPointerLeave'],
  )
  return (
    <div
      {...mergeReactProps(
        bind.attrs,
        rest,
        { ref: bind.ref },
        {
          // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
          // [hidden]{display:none!important}（Tailwind preflight、VitePress 默认主题）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
          hidden: !ctx.rendered || undefined,
          style: ctx.rendered ? undefined : { display: 'none' },
          ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
        },
      )}
    >
      {ctx.api.isContentMounted(ctx.rendered) ? children : null}
    </div>
  )
}

export interface XhHoverCardTitleProps extends ComponentPropsWithRef<'h2'> {}
/** 标题：向描述链登记自己在场。 */
export function XhHoverCardTitle({ children, ...rest }: XhHoverCardTitleProps): ReactNode {
  const ctx = useHoverCardContext()
  useTitleDescriptionPart(ctx.presence, 'title')
  return (
    <h2
      {...mergeReactProps(
        ctx.api.getTitleProps(),
        rest,
      )}
    >
      {children}
    </h2>
  )
}

export interface XhHoverCardDescriptionProps extends ComponentPropsWithRef<'p'> {}
/** 说明：读得出文字才向描述链登记自己。 */
export function XhHoverCardDescription({ children, ...rest }: XhHoverCardDescriptionProps): ReactNode {
  const ctx = useHoverCardContext()
  // 读不出一句话的说明不进描述链
  const el = useDescriptionPart<HTMLParagraphElement>(ctx.presence)
  return (
    <p
      {...mergeReactProps(
        ctx.api.getDescriptionProps(),
        rest,
        { ref: el },
      )}
    >
      {children}
    </p>
  )
}

export interface XhHoverCardArrowProps extends ComponentPropsWithRef<'div'> {}
/** 箭头：落点由定位结果写进属性。 */
export function XhHoverCardArrow({ children, ...rest }: XhHoverCardArrowProps): ReactNode {
  const ctx = useHoverCardContext()
  return <div {...mergeReactProps(ctx.api.getArrowProps(), rest)}>{children}</div>
}
