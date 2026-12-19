/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { TimeFieldApi, TimeFieldSchema, TimeGranularity, TimeHourCycle, TimeSegmentType } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { useFormControlProps } from '../form/use-form-control'
import { TimeFieldProvider, useTimeFieldContext } from './context'
import { useTimeField } from './use-time-field'

type TimeFieldProps = TimeFieldSchema['props']

/** 空函数：给隐藏输入的 onChange 占个出口。 */
function noop(): void {}

/** 函数式 children 的载荷：当前值、值状态标志、参与显示的段与写值方法。 */
export type TimeFieldRootSlotProps = Pick<
  TimeFieldApi,
  'value' | 'empty' | 'outOfRange' | 'canClear' | 'segments' | 'focusedSegment' | 'hourCycle' | 'granularity' | 'setValue' | 'clear'
>

export interface XhTimeFieldRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  value?: string
  defaultValue?: string
  min?: string
  max?: string
  locale?: string
  hourCycle?: TimeHourCycle
  granularity?: TimeGranularity
  disabled?: boolean
  translations?: TimeFieldProps['translations']
  readOnly?: boolean
  /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
  clearable?: boolean
  invalid?: boolean
  required?: boolean
  name?: string
  placeholder?: string
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  onValueChange?: TimeFieldProps['onValueChange']
  /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
  onClear?: () => void
  children?: SlotChildren<TimeFieldRootSlotProps>
}

/** 时间输入根：把表单控件属性并入全局配置后建出机器，经上下文下发给各部件；children 交给作者铺，没写则不铺默认内容。 */
export function XhTimeFieldRoot({
  ariaLabel,
  value,
  defaultValue,
  min,
  max,
  locale,
  hourCycle,
  granularity,
  disabled,
  translations,
  readOnly,
  clearable,
  invalid,
  required,
  name,
  placeholder,
  variant,
  tone,
  size,
  onValueChange,
  onClear,
  children,
  ...rest
}: XhTimeFieldRootProps): ReactNode {
  const ctx = useTimeField(withXhConfig('time-field', useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    min,
    max,
    locale,
    hourCycle,
    granularity,
    disabled,
    translations,
    readOnly,
    clearable,
    invalid,
    required,
    name,
    placeholder,
    variant,
    tone,
    size,
    onValueChange,
    onClear,
  })) as TimeFieldProps)
  const api = ctx.api
  return (
    <TimeFieldProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children == null
          ? null
          : renderSlot(children, {
              value: api.value,
              empty: api.empty,
              outOfRange: api.outOfRange,
              canClear: api.canClear,
              segments: api.segments,
              focusedSegment: api.focusedSegment,
              hourCycle: api.hourCycle,
              granularity: api.granularity,
              setValue: api.setValue,
              clear: api.clear,
            })}
      </div>
    </TimeFieldProvider>
  )
}

XhTimeFieldRoot.xhEvents = ['clear', 'value-change'] as const

export interface XhTimeFieldLabelProps extends ComponentPropsWithRef<'label'> {}
/** 仍使用原生 label 保持表单语义，点击标题聚焦第一段由连接层的 click 接管。 */
export function XhTimeFieldLabel({ children, ...rest }: XhTimeFieldLabelProps): ReactNode {
  const ctx = useTimeFieldContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</label>
}

export interface XhTimeFieldControlProps extends ComponentPropsWithRef<'div'> {}
/** 视觉盒部件：段组与清空钮的容器，描边、底色、聚焦环画在它身上。 */
export function XhTimeFieldControl({ children, ...rest }: XhTimeFieldControlProps): ReactNode {
  const ctx = useTimeFieldContext()
  return <div {...mergeReactProps(ctx.api.getControlProps(), rest)}>{children}</div>
}

export interface XhTimeFieldSegmentGroupProps extends ComponentPropsWithRef<'div'> {}
/** 段组部件：放时、分、秒等段与段间分隔符。 */
export function XhTimeFieldSegmentGroup({ children, ...rest }: XhTimeFieldSegmentGroupProps): ReactNode {
  const ctx = useTimeFieldContext()
  return <div {...mergeReactProps(ctx.api.getSegmentGroupProps(), rest)}>{children}</div>
}

export interface XhTimeFieldSegmentProps extends ComponentPropsWithRef<'span'> {
  /** 段的身份由作者声明。 */
  segment: TimeSegmentType
}
/** 有内容时使用内容，否则显示该段的文字，空段为占位串。 */
export function XhTimeFieldSegment({ segment, children, ...rest }: XhTimeFieldSegmentProps): ReactNode {
  const ctx = useTimeFieldContext()
  const api = ctx.api
  // 段位的聚焦上报不冒泡，改装成原生监听器
  const bind = useNativeEvents(api.getSegmentProps({ segment }), ['onFocus'])
  return (
    <span {...mergeReactProps(bind.attrs, rest, { ref: bind.ref })}>
      {children ?? api.getSegmentText({ segment })}
    </span>
  )
}

export interface XhTimeFieldClearTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 未写内容时由皮肤绘制兜底字形。 */
export function XhTimeFieldClearTrigger({ children, ...rest }: XhTimeFieldClearTriggerProps): ReactNode {
  const ctx = useTimeFieldContext()
  return <button {...mergeReactProps(ctx.api.getClearTriggerProps(), rest)}>{children}</button>
}

export interface XhTimeFieldHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 表单影子输入：值只在机器里，这份隐藏输入只为原生表单提交与重置服务。 */
export function XhTimeFieldHiddenInput({ ...rest }: XhTimeFieldHiddenInputProps): ReactNode {
  const ctx = useTimeFieldContext()
  return (
    <input
      {...mergeReactProps(
        ctx.api.getHiddenInputProps(),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；节点是 hidden，这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  )
}
