/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type { CollapsibleSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { AsChildProps } from '../../runtime/as-child'
import { renderAsChild } from '../../runtime/as-child'
import { mergePartProps, mergeReactProps } from '../../runtime/merge-props'
import { machineHostRef } from '../../runtime/use-machine'
import { CollapsibleProvider, useCollapsibleContext } from './context'
import { useCollapsible } from './use-collapsible'

type CollapsibleProps = CollapsibleSchema['props']

/** 根上自有的取值；dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'dir'>

export interface XhCollapsibleRootProps extends RootElementProps {
  open?: boolean
  defaultOpen?: boolean
  disabled?: boolean
  tone?: Tone
  size?: Size
  dir?: Direction
  /** 内容第一次展开时才挂载。 */
  lazyMount?: boolean
  /** 收起动画播完后卸载内容，再展开时重新挂载。 */
  unmountOnExit?: boolean
  onOpenChange?: CollapsibleProps['onOpenChange']
  children?: ReactNode
}

/** 折叠面板根：建机器、向后代提供上下文、渲出根容器。 */
export function XhCollapsibleRoot({
  open,
  defaultOpen,
  disabled,
  tone,
  size,
  dir,
  lazyMount,
  unmountOnExit,
  onOpenChange,
  children,
  ...rest
}: XhCollapsibleRootProps): ReactNode {
  const ctx = useCollapsible({ open, defaultOpen, disabled, tone, size, dir, lazyMount, unmountOnExit, onOpenChange } as CollapsibleProps)
  return (
    <CollapsibleProvider value={ctx}>
      <div {...mergeReactProps(ctx.api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {children}
      </div>
    </CollapsibleProvider>
  )
}

XhCollapsibleRoot.xhEvents = ['open-change'] as const

export interface XhCollapsibleHeaderProps extends ComponentPropsWithRef<'div'> {}
/** 触发器与其同排内容所在的行；只写触发器时可以省略它。 */
export function XhCollapsibleHeader({ children, ...rest }: XhCollapsibleHeaderProps): ReactNode {
  const ctx = useCollapsibleContext()
  return <div {...mergeReactProps(ctx.api.getHeaderProps(), rest)}>{children}</div>
}

export interface XhCollapsibleTriggerProps extends ComponentPropsWithRef<'button'>, AsChildProps {}
/** 触发按钮：asChild 时把触发器属性合到作者的子节点上，否则渲原生 button。 */
export function XhCollapsibleTrigger({ children, asChild, ...rest }: XhCollapsibleTriggerProps): ReactNode {
  const ctx = useCollapsibleContext()
  const props = mergePartProps(
    ctx.api.getTriggerProps(),
    rest,
  )
  return renderAsChild(asChild, children, props, 'collapsible', (p, kids) => <button {...p}>{kids}</button>)
}

export interface XhCollapsibleIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 开合指示图标。 */
export function XhCollapsibleIndicator({ children, ...rest }: XhCollapsibleIndicatorProps): ReactNode {
  const ctx = useCollapsibleContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</span>
}

export interface XhCollapsibleContentProps extends ComponentPropsWithRef<'div'> {}
/** 内容区：收起要等退场闸门放行才真正藏起；懒挂载与退场后卸载由 isContentMounted 决定。 */
export function XhCollapsibleContent({ children, ...rest }: XhCollapsibleContentProps): ReactNode {
  const ctx = useCollapsibleContext()
  return (
    <div
      {...mergeReactProps(
        ctx.api.getContentProps(),
        rest,
        {
          // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
          // [hidden]{display:none!important}（Tailwind preflight）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
          hidden: !ctx.visible || undefined,
          style: ctx.visible ? undefined : { display: 'none' },
          ref: (el: HTMLDivElement | null) => { ctx.contentRef.current = el },
        },
      )}
    >
      {ctx.api.isContentMounted(ctx.visible) ? children : null}
    </div>
  )
}
