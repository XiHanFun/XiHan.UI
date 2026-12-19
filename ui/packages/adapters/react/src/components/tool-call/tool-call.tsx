/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ToolCallApi, ToolCallPhase, ToolCallProps, ToolCallSchema, ToolCallTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { isToolCallRunning } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderSlot } from '../../runtime/slot-content'
import { machineHostRef } from '../../runtime/use-machine'
import { ToolCallProvider, useToolCallContext } from './context'
import { useToolCall } from './use-tool-call'

type MachineProps = ToolCallSchema['props']

/** 函数式 children 的载荷：开合、阶段与是否运行中，一句可播报的状态文本，以及运行时长。 */
export type ToolCallRootSlotProps = Pick<ToolCallApi, 'open' | 'phase' | 'running' | 'disabled' | 'statusText' | 'durationMs' | 'setOpen'>

export interface XhToolCallRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 本次调用所处的步骤，默认 input-available。 */
  phase?: ToolCallPhase
  /** 本次调用开始的时刻，毫秒时间戳。 */
  startTime?: number
  /** 本次调用结束的时刻，可能缺席。 */
  endTime?: number
  /** 给定即受控。 */
  open?: boolean
  defaultOpen?: boolean
  /** 运行时自动展开、结束时自动收起，用户手动操作过即锁定。 */
  autoDisclosure?: boolean
  disabled?: boolean
  /** 形态：outline 描边、subtle 底色分区、ghost 无壳内联。 */
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<ToolCallTranslations>
  onOpenChange?: MachineProps['onOpenChange']
  children?: SlotChildren<ToolCallRootSlotProps>
}

/** 工具调用根：合并全局配置，建机器与连接并提供给后代，渲染根节点，并把状态与开合命令经 children 载荷交出。 */
export function XhToolCallRoot({
  phase,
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
}: XhToolCallRootProps): ReactNode {
  // 作者属性与全局缺省配置合并
  const configured = withXhConfig('tool-call', {
    phase,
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
  }) as XhToolCallRootProps
  // 机器属性（是否在跑、开合）与视图属性（阶段、时刻、外观、文案）分开传
  const ctx = useToolCall(
    {
      // 作者只写 phase，跑不跑由纯函数折出来交给机器
      running: isToolCallRunning(configured.phase ?? 'input-available'),
      open: configured.open,
      defaultOpen: configured.defaultOpen,
      autoDisclosure: configured.autoDisclosure,
      disabled: configured.disabled,
      onOpenChange: configured.onOpenChange,
    },
    {
      phase: configured.phase,
      startTime: configured.startTime,
      endTime: configured.endTime,
      variant: configured.variant,
      tone: configured.tone,
      size: configured.size,
      translations: configured.translations,
    } as ToolCallProps,
  )
  const { api } = ctx
  return (
    <ToolCallProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {renderSlot(children, {
          open: api.open,
          phase: api.phase,
          running: api.running,
          disabled: api.disabled,
          statusText: api.statusText,
          durationMs: api.durationMs,
          setOpen: api.setOpen,
        })}
      </div>
    </ToolCallProvider>
  )
}

XhToolCallRoot.xhEvents = ['open-change'] as const

export interface XhToolCallTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 开关按钮：接 connect 的触发器属性，点击切换开合。 */
export function XhToolCallTrigger({ children, ...rest }: XhToolCallTriggerProps): ReactNode {
  const ctx = useToolCallContext()
  return <button {...mergeReactProps(ctx.api.getTriggerProps(), rest)}>{children}</button>
}

export interface XhToolCallIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 开合箭头：纯视觉部件，只接 connect 给的属性。 */
export function XhToolCallIndicator({ children, ...rest }: XhToolCallIndicatorProps): ReactNode {
  const ctx = useToolCallContext()
  return <span {...mergeReactProps(ctx.api.getIndicatorProps(), rest)}>{children}</span>
}

export interface XhToolCallLabelProps extends ComponentPropsWithRef<'span'> {}
/** 工具名：排在开关按钮里，计入它的可访问名。 */
export function XhToolCallLabel({ children, ...rest }: XhToolCallLabelProps): ReactNode {
  const ctx = useToolCallContext()
  return <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</span>
}

export interface XhToolCallSummaryProps extends ComponentPropsWithRef<'span'> {}
/** 一行参数摘要，收起时也能看到本次查询的内容。 */
export function XhToolCallSummary({ children, ...rest }: XhToolCallSummaryProps): ReactNode {
  const ctx = useToolCallContext()
  return <span {...mergeReactProps(ctx.api.getSummaryProps(), rest)}>{children}</span>
}

export interface XhToolCallStatusProps extends ComponentPropsWithRef<'span'> {}
/** 未提供内容时朗读阶段对应的文案。 */
export function XhToolCallStatus({ children, ...rest }: XhToolCallStatusProps): ReactNode {
  const ctx = useToolCallContext()
  return (
    <span {...mergeReactProps(ctx.api.getStatusProps(), rest)}>
      {children ?? ctx.api.statusText}
    </span>
  )
}

export interface XhToolCallDurationProps extends ComponentPropsWithRef<'span'> {}
/** 时长文案由作者现场代入：模板串中的秒数由宿主处理，连接层不做插值。 */
export function XhToolCallDuration({ children, ...rest }: XhToolCallDurationProps): ReactNode {
  const ctx = useToolCallContext()
  return <span {...mergeReactProps(ctx.api.getDurationProps(), rest)}>{children}</span>
}

export interface XhToolCallApprovalProps extends ComponentPropsWithRef<'div'> {}
/** 常驻在开关与详情之间：审批闸门不应被折叠隐藏。 */
export function XhToolCallApproval({ children, ...rest }: XhToolCallApprovalProps): ReactNode {
  const ctx = useToolCallContext()
  return <div {...mergeReactProps(ctx.api.getApprovalProps(), rest)}>{children}</div>
}

export interface XhToolCallContentProps extends ComponentPropsWithRef<'div'> {}
/** 详情区：收起跟着退场闸门走，退场播完才真正隐藏，并登记节点供闸门读取退场动画。 */
export function XhToolCallContent({ children, ...rest }: XhToolCallContentProps): ReactNode {
  const ctx = useToolCallContext()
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

export interface XhToolCallInputProps extends ComponentPropsWithRef<'div'> {}
/** 入参区。 */
export function XhToolCallInput({ children, ...rest }: XhToolCallInputProps): ReactNode {
  const ctx = useToolCallContext()
  return <div {...mergeReactProps(ctx.api.getInputProps(), rest)}>{children}</div>
}

export interface XhToolCallOutputProps extends ComponentPropsWithRef<'div'> {}
/** 结果区。 */
export function XhToolCallOutput({ children, ...rest }: XhToolCallOutputProps): ReactNode {
  const ctx = useToolCallContext()
  return <div {...mergeReactProps(ctx.api.getOutputProps(), rest)}>{children}</div>
}

export interface XhToolCallErrorProps extends ComponentPropsWithRef<'div'> {}
/** 流被中止时未获得结果的调用会被收尾为出错但没有原因，该格要容忍空内容。 */
export function XhToolCallError({ children, ...rest }: XhToolCallErrorProps): ReactNode {
  const ctx = useToolCallContext()
  return <div {...mergeReactProps(ctx.api.getErrorProps(), rest)}>{children}</div>
}
