/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ReasoningApi, ReasoningProps, ReasoningTranslations, ToolCallSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderSlot } from '../../runtime/slot-content'
import { machineHostRef } from '../../runtime/use-machine'
import { ReasoningProvider, useReasoningContext } from './context'
import { useReasoning } from './use-reasoning'

type MachineProps = ToolCallSchema['props']

/** 函数式 children 的载荷：开合、是否仍在思考、思考时长，以及当前应显示的状态文案。 */
export type ReasoningRootSlotProps = Pick<ReasoningApi, 'open' | 'streaming' | 'disabled' | 'durationMs' | 'statusText' | 'setOpen'>

export interface XhReasoningRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 仍在思考。映射为状态机的运行中。 */
  streaming?: boolean
  /** 开始思考的时刻，毫秒时间戳。 */
  startTime?: number
  /** 思考结束的时刻，可能缺席。 */
  endTime?: number
  /** 给定即受控。 */
  open?: boolean
  defaultOpen?: boolean
  /** 开始思考时自动展开、思考完成时自动收起，用户手动操作过即锁定。 */
  autoDisclosure?: boolean
  disabled?: boolean
  /** 形态：outline 描边、subtle 底色分区、ghost 无壳内联。 */
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<ReasoningTranslations>
  onOpenChange?: MachineProps['onOpenChange']
  children?: SlotChildren<ReasoningRootSlotProps>
}

/** 思考过程根：并入全局配置后建机器，经上下文下发给子部件，渲染根容器并把开合、用时、状态文案交给插槽。 */
export function XhReasoningRoot({
  streaming,
  startTime,
  endTime,
  open,
  defaultOpen,
  autoDisclosure,
  disabled,
  variant,
  tone,
  size,
  translations,
  onOpenChange,
  children,
  ...rest
}: XhReasoningRootProps): ReactNode {
  const configured = withXhConfig('reasoning', {
    streaming,
    startTime,
    endTime,
    open,
    defaultOpen,
    autoDisclosure,
    disabled,
    variant,
    tone,
    size,
    translations,
    onOpenChange,
  }) as XhReasoningRootProps
  const ctx = useReasoning(
    {
      // 思考中每秒走一次表，已用时据此跟着走
      clock: true,
      // 还在写就是还在跑，自动开合据此走
      running: configured.streaming,
      open: configured.open,
      defaultOpen: configured.defaultOpen,
      autoDisclosure: configured.autoDisclosure,
      disabled: configured.disabled,
      onOpenChange: configured.onOpenChange,
    },
    {
      streaming: configured.streaming,
      startTime: configured.startTime,
      endTime: configured.endTime,
      variant: configured.variant,
      tone: configured.tone,
      size: configured.size,
      translations: configured.translations,
    } as ReasoningProps,
  )
  const { api } = ctx
  return (
    <ReasoningProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {renderSlot(children, {
          open: api.open,
          streaming: api.streaming,
          disabled: api.disabled,
          durationMs: api.durationMs,
          statusText: api.statusText,
          setOpen: api.setOpen,
        })}
      </div>
    </ReasoningProvider>
  )
}

XhReasoningRoot.xhEvents = ['open-change'] as const

export interface XhReasoningTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 开关按钮：属性（含按压通道与点击切换）全部来自 connect。 */
export function XhReasoningTrigger({ children, ...rest }: XhReasoningTriggerProps): ReactNode {
  const ctx = useReasoningContext()
  return <button {...mergeReactProps(ctx.api.getTriggerProps(), rest)}>{children}</button>
}

export interface XhReasoningIconProps extends ComponentPropsWithRef<'span'> {}
/** 状态图形位：随是否在思考换色，对读屏隐藏。 */
export function XhReasoningIcon({ children, ...rest }: XhReasoningIconProps): ReactNode {
  const ctx = useReasoningContext()
  return <span {...mergeReactProps(ctx.api.getIconProps(), rest)}>{children}</span>
}

export interface XhReasoningIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 开合箭头：纯装饰，对读屏隐藏。 */
export function XhReasoningIndicator({ children, ...rest }: XhReasoningIndicatorProps): ReactNode {
  const ctx = useReasoningContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</span>
}

export interface XhReasoningLabelProps extends ComponentPropsWithRef<'span'> {}
/** 未提供内容时显示当前状态的文案。 */
export function XhReasoningLabel({ children, ...rest }: XhReasoningLabelProps): ReactNode {
  const ctx = useReasoningContext()
  return (
    <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children ?? ctx.api.statusText}
    </span>
  )
}

export interface XhReasoningDurationProps extends ComponentPropsWithRef<'span'> {}
/** 用时部位：属性来自 connect，内容由作者放。 */
export function XhReasoningDuration({ children, ...rest }: XhReasoningDurationProps): ReactNode {
  const ctx = useReasoningContext()
  return <span {...mergeReactProps(ctx.api.getDurationProps(), rest)}>{children}</span>
}

export interface XhReasoningContentProps extends ComponentPropsWithRef<'div'> {}
/** 折叠内容区：收起后等退场动画播完才真正隐藏。 */
export function XhReasoningContent({ children, ...rest }: XhReasoningContentProps): ReactNode {
  const ctx = useReasoningContext()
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
      {children}
    </div>
  )
}
