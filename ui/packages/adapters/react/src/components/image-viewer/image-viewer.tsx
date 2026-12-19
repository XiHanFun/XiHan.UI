/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { OverlayBackdropVariant, Size } from '@xihan-ui/core'
import type { ImageViewerApi, ImageViewerItem, ImageViewerSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { AsChildProps } from '../../runtime/as-child'
import type { SlotChildren } from '../../runtime/slot-content'
import { imageViewerCounterText } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { renderAsChild } from '../../runtime/as-child'
import { mergePartProps, mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { XhPortal } from '../../runtime/portal'
import { renderSlot, slotPaints } from '../../runtime/slot-content'
import { ImageViewerProvider, useImageViewerContext } from './context'
import { useImageViewer } from './use-image-viewer'

type ImageViewerProps = ImageViewerSchema['props']

/** 函数式 children 的载荷：当前图与下标、变换与可翻页状态，以及翻页、缩放、旋转、翻转、归零等命令。 */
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

export interface XhImageViewerRootProps {
  collection?: ImageViewerItem[]
  open?: boolean
  defaultOpen?: boolean
  index?: number
  defaultIndex?: number
  loop?: boolean
  zoomStep?: number
  minScale?: number
  maxScale?: number
  closeOnEscape?: boolean
  closeOnInteractOutside?: boolean
  restoreFocus?: boolean
  variant?: OverlayBackdropVariant
  /** 尺寸：sm / md / lg，默认 md；翻页钮与关闭钮随它取控件高（28 / 32 / 36px 圆形，紧凑档各低 4px），工具条按钮不随它变。 */
  size?: Size
  translations?: ImageViewerProps['translations']
  onOpenChange?: ImageViewerProps['onOpenChange']
  onIndexChange?: ImageViewerProps['onIndexChange']
  children?: SlotChildren<ImageViewerRootSlotProps>
}

/** 根不产出自己的元素：状态与命令经 children 载荷交出，供浮层外的按钮（如缩略图）使用。 */
export function XhImageViewerRoot({ children, ...props }: XhImageViewerRootProps): ReactNode {
  const ctx = useImageViewer(withXhConfig('image-viewer', props) as ImageViewerProps)
  const api = ctx.api
  return (
    <ImageViewerProvider value={ctx}>
      {renderSlot(children, {
        open: api.open,
        index: api.index,
        count: api.count,
        currentItem: api.currentItem,
        transform: api.transform,
        imageStatus: api.imageStatus,
        canPrev: api.canPrev,
        canNext: api.canNext,
        setOpen: api.setOpen,
        setIndex: api.setIndex,
        next: api.next,
        prev: api.prev,
        zoomIn: api.zoomIn,
        zoomOut: api.zoomOut,
        setScale: api.setScale,
        rotateLeft: api.rotateLeft,
        rotateRight: api.rotateRight,
        flipHorizontal: api.flipHorizontal,
        flipVertical: api.flipVertical,
        reset: api.reset,
      })}
    </ImageViewerProvider>
  )
}

XhImageViewerRoot.xhEvents = ['open-change', 'index-change'] as const

export interface XhImageViewerTriggerProps extends ComponentPropsWithRef<'button'>, AsChildProps {}

/** 触发器：点击打开看片层，可用 asChild 借用作者的节点。 */
export function XhImageViewerTrigger({ children, asChild, ...rest }: XhImageViewerTriggerProps): ReactNode {
  const ctx = useImageViewerContext()
  const props = mergePartProps(
    ctx.api.getTriggerProps(),
    rest,
  )
  return renderAsChild(asChild, children, props, 'image-viewer', (p, kids) => <button {...p}>{kids}</button>)
}

export interface XhImageViewerContentProps extends ComponentPropsWithRef<'div'> {
  /** 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 */
  container?: () => Element | null
}

/** 遮罩与定位层随内容一起迁移到浮层落点：留在原地时，宿主祖先建立了层叠上下文就能遮住浮层。 */
export function XhImageViewerContent({ children, container, ...rest }: XhImageViewerContentProps): ReactNode {
  const ctx = useImageViewerContext()
  // 浮层还没渲染（尚未打开，或退场已播完）：不出内容
  if (!ctx.rendered)
    return null
  const api = ctx.api
  return (
    <XhPortal container={container ?? ctx.portalContainer}>
      <div
        {...api.getBackdropProps()}
        ref={(el: HTMLDivElement | null) => { ctx.backdropRef.current = el }}
      />
      <div {...api.getPositionerProps()}>
        <div
          // 节点在场就是闸门开着（含退场窗口）：hidden 不跟开合走，否则宿主的 [hidden]{display:none!important} 让退场一帧都播不出来
          {...mergeReactProps(api.getContentProps(), rest, { hidden: undefined })}
          ref={(el: HTMLDivElement | null) => { ctx.contentRef.current = el }}
        >
          {children}
        </div>
      </div>
    </XhPortal>
  )
}

export interface XhImageViewerViewportProps extends ComponentPropsWithRef<'div'> {}

/**
 * 图片的可视窗口。滚轮缩放要 preventDefault 拦截页面滚动，而 React 把 wheel 委派在根容器上
 * 且登记为被动监听器，该路径上的 preventDefault 是空操作：装为本节点上的原生监听器才能拦截。
 */
export function XhImageViewerViewport({ children, ...rest }: XhImageViewerViewportProps): ReactNode {
  const ctx = useImageViewerContext()
  const bind = useNativeEvents(ctx.api.getViewportProps(), ['onWheel'])
  return (
    <div {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children}
    </div>
  )
}

export interface XhImageViewerImageProps extends Omit<ComponentPropsWithRef<'img'>, 'children' | 'src' | 'alt'> {}

/** 当前这张图：原生 img，地址与变换由连接层给。 */
export function XhImageViewerImage({ ...rest }: XhImageViewerImageProps): ReactNode {
  const ctx = useImageViewerContext()
  return <img {...mergeReactProps(ctx.api.getImageProps(), rest)} />
}

export interface XhImageViewerToolbarProps extends ComponentPropsWithRef<'div'> {}

/** 工具条：放缩放、旋转、翻转、翻页等按钮的容器。 */
export function XhImageViewerToolbar({ children, ...rest }: XhImageViewerToolbarProps): ReactNode {
  const ctx = useImageViewerContext()
  return (
    <div {...mergeReactProps(ctx.api.getToolbarProps(), rest)}>
      {children}
    </div>
  )
}

/** 工具条上各按钮同一副 props。 */
interface ImageViewerToolTriggerProps extends ComponentPropsWithRef<'button'> {}
export type XhImageViewerZoomInTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerZoomOutTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerRotateLeftTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerRotateRightTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerFlipHorizontalTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerFlipVerticalTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerResetTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerPrevTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerNextTriggerProps = ImageViewerToolTriggerProps
export type XhImageViewerCloseTriggerProps = ImageViewerToolTriggerProps

type ToolTrigger = (props: ImageViewerToolTriggerProps) => ReactNode

/** 工具条按钮共用的组件工厂：未写内容时留空，皮肤据 :empty 绘制兜底图标。 */
function toolTrigger(
  name: string,
  getProps: (api: ImageViewerApi) => Record<string, unknown>,
): ToolTrigger {
  // 工具条按钮：没写内容时留空，让皮肤画兜底图标
  function Trigger({ children, ...rest }: ImageViewerToolTriggerProps): ReactNode {
    const ctx = useImageViewerContext()
    return (
      <button {...mergeReactProps(getProps(ctx.api), rest)}>
        {slotPaints(children) ? children : null}
      </button>
    )
  }
  Trigger.displayName = name
  return Trigger
}

export const XhImageViewerZoomInTrigger: ToolTrigger = toolTrigger('XhImageViewerZoomInTrigger', api => api.getZoomInTriggerProps())
export const XhImageViewerZoomOutTrigger: ToolTrigger = toolTrigger('XhImageViewerZoomOutTrigger', api => api.getZoomOutTriggerProps())
export const XhImageViewerRotateLeftTrigger: ToolTrigger = toolTrigger('XhImageViewerRotateLeftTrigger', api => api.getRotateLeftTriggerProps())
export const XhImageViewerRotateRightTrigger: ToolTrigger = toolTrigger('XhImageViewerRotateRightTrigger', api => api.getRotateRightTriggerProps())
export const XhImageViewerFlipHorizontalTrigger: ToolTrigger = toolTrigger('XhImageViewerFlipHorizontalTrigger', api => api.getFlipHorizontalTriggerProps())
export const XhImageViewerFlipVerticalTrigger: ToolTrigger = toolTrigger('XhImageViewerFlipVerticalTrigger', api => api.getFlipVerticalTriggerProps())
export const XhImageViewerResetTrigger: ToolTrigger = toolTrigger('XhImageViewerResetTrigger', api => api.getResetTriggerProps())
export const XhImageViewerPrevTrigger: ToolTrigger = toolTrigger('XhImageViewerPrevTrigger', api => api.getPrevTriggerProps())
export const XhImageViewerNextTrigger: ToolTrigger = toolTrigger('XhImageViewerNextTrigger', api => api.getNextTriggerProps())
export const XhImageViewerCloseTrigger: ToolTrigger = toolTrigger('XhImageViewerCloseTrigger', api => api.getCloseTriggerProps())

export interface XhImageViewerCounterProps extends ComponentPropsWithRef<'div'> {}

/** 第几张 / 共几张；作者未写内容时使用「n / m」的默认文本兜底。 */
export function XhImageViewerCounter({ children, ...rest }: XhImageViewerCounterProps): ReactNode {
  const ctx = useImageViewerContext()
  const api = ctx.api
  const fallback = imageViewerCounterText(ctx.service.prop('translations'), api.index, api.count)
  return (
    <div {...mergeReactProps(api.getCounterProps(), rest)}>
      {slotPaints(children) ? children : fallback}
    </div>
  )
}
