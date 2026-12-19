/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ClipboardApi, ClipboardSchema, ClipboardTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { machineHostRef } from '../../runtime/use-machine'
import { ClipboardProvider, useClipboardContext } from './context'
import { useClipboard } from './use-clipboard'

type ClipboardProps = ClipboardSchema['props']

/** 函数式 children 的载荷：复制状态、当前要复制的文本，以及执行一次复制的句柄。 */
export interface ClipboardRootSlotProps extends Pick<ClipboardApi, 'status' | 'copied' | 'value' | 'copy'> {}

export interface XhClipboardRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 属性缺席即未提供要复制的文本，回落为空串。 */
  value?: string
  timeout?: number
  disabled?: boolean
  variant?: ActionVariant
  tone?: Tone
  size?: Size
  translations?: Partial<ClipboardTranslations>
  onStatusChange?: ClipboardProps['onStatusChange']
  onCopyError?: ClipboardProps['onCopyError']
  children?: SlotChildren<ClipboardRootSlotProps>
}

/** 剪贴板根：并入全局配置的缺省后建机器，向后代提供上下文，把复制状态与 copy 方法交给 children。 */
export function XhClipboardRoot({
  value,
  timeout,
  disabled,
  variant,
  tone,
  size,
  translations,
  onStatusChange,
  onCopyError,
  children,
  ...rest
}: XhClipboardRootProps): ReactNode {
  const ctx = useClipboard(withXhConfig('clipboard', {
    value,
    timeout,
    disabled,
    variant,
    tone,
    size,
    translations,
    onStatusChange,
    onCopyError,
  }) as ClipboardProps)
  return (
    <ClipboardProvider value={ctx}>
      <div {...mergeReactProps(ctx.api.getRootProps(), rest, { ref: machineHostRef(ctx.service) })}>
        {renderSlot(children, {
          status: ctx.api.status,
          copied: ctx.api.copied,
          value: ctx.api.value,
          copy: ctx.api.copy,
        })}
      </div>
    </ClipboardProvider>
  )
}

XhClipboardRoot.xhEvents = ['status-change', 'copy-error'] as const

export interface XhClipboardLabelProps extends ComponentPropsWithRef<'label'> {}
/** 标题：渲出时向根登记，输入与按钮的 aria-labelledby 才会指过来。 */
export function XhClipboardLabel({ children, ...rest }: XhClipboardLabelProps): ReactNode {
  const ctx = useClipboardContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  // 必须是原生 <label>，connect 把 for 写向 input
  return (
    <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </label>
  )
}

export interface XhClipboardControlProps extends ComponentPropsWithRef<'div'> {}
/** 输入与按钮的外框。 */
export function XhClipboardControl({ children, ...rest }: XhClipboardControlProps): ReactNode {
  const ctx = useClipboardContext()
  return (
    <div {...mergeReactProps(ctx.api.getControlProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhClipboardInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'children'> {}
/** 自闭合的输入格，内容由 value 给出，不接收内容。 */
export function XhClipboardInput({ ...rest }: XhClipboardInputProps): ReactNode {
  const ctx = useClipboardContext()
  // 聚焦即全选挂的是 focus，它不冒泡：留在 React 的合成事件上收到的是冒泡的 focusin，
  // 直接派到框上的 focus 到不了处理器
  const bind = useNativeEvents(ctx.api.getInputProps(), ['onFocus'])
  return (
    <input
      {...mergeReactProps(
        bind.attrs,
        // 文本攥在机器里。React 要求带 value 的输入交出一个 onChange，否则在开发构建里逐帧告警
        { onChange: noop, ref: bind.ref },
        rest,
      )}
    />
  )
}

export interface XhClipboardCopyTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 复制钮。 */
export function XhClipboardCopyTrigger({ children, ...rest }: XhClipboardCopyTriggerProps): ReactNode {
  const ctx = useClipboardContext()
  // 原生 <button>，激活行为交给平台
  return (
    <button {...mergeReactProps(ctx.api.getCopyTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhClipboardStatusProps extends ComponentPropsWithRef<'span'> {}
/** 复制成功的播报区：读屏可朗读，屏幕上不占位。未提供内容时朗读 announcement。 */
export function XhClipboardStatus({ children, ...rest }: XhClipboardStatusProps): ReactNode {
  const ctx = useClipboardContext()
  return (
    <span {...mergeReactProps(ctx.api.getStatusProps(), rest)}>
      {children ?? ctx.api.announcement}
    </span>
  )
}

export interface XhClipboardIndicatorProps extends ComponentPropsWithRef<'span'> {
  /** 该标记属于哪一侧：true = 复制成功后的对勾，false（默认）= 平时的复制图标。 */
  copied?: boolean
}
/** 节点常驻并叠在同一格，切换时保持按钮宽度。 */
export function XhClipboardIndicator({ copied = false, children, ...rest }: XhClipboardIndicatorProps): ReactNode {
  const ctx = useClipboardContext()
  return (
    <span
      {...mergeReactProps(
        ctx.api.getIndicatorProps({ copied }),
        rest,
      )}
    >
      {children}
    </span>
  )
}

/** 空函数：给只读输入的 onChange 占位，文本由机器持有。 */
function noop(): void {}
