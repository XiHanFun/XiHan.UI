/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { NumberFieldApi, NumberFieldSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { numberFieldStructure } from '@xihan-ui/headless'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { NumberFieldProvider, useNumberFieldContext } from './context'
import { useNumberField } from './use-number-field'

type NumberFieldProps = NumberFieldSchema['props']

/** 函数式 children 的载荷：原始输入串与其数值、此刻显示的文字、增减是否仍可进行，以及写值、增减的命令。 */
export type NumberFieldRootSlotProps = Pick<
  NumberFieldApi,
  'value' | 'valueAsNumber' | 'empty' | 'displayValue' | 'canIncrement' | 'canDecrement' | 'outOfRange' | 'setValue' | 'increment' | 'decrement'
>

/** 根上自有的取值；defaultValue 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue'>

export interface XhNumberFieldRootProps extends RootElementProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  /** 值是原始输入串。 */
  value?: string
  defaultValue?: string
  min?: number
  max?: number
  step?: number
  largeStep?: number
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  /** 表单字段名；提供后才参与提交。 */
  name?: string
  /** 值为空时输入框显示的提示文字。 */
  placeholder?: string
  changeDelay?: number
  changeInterval?: number
  /** 按住加速后连发的最短间隔，默认 10ms；与 changeInterval 相同即关掉加速。 */
  minChangeInterval?: number
  /** 失焦时把越界的值夹回区间，默认开启。 */
  clampValueOnBlur?: boolean
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  parse?: NumberFieldProps['parse']
  format?: NumberFieldProps['format']
  /** 提交时保留几位小数：步进、取端点与失焦写回的值四舍五入并补齐到这么多位。 */
  precision?: number
  /** 交给 Intl.NumberFormat 的选项：失焦时按格式显示，编辑时换回原值；值与提交始终是原值。 */
  formatOptions?: Intl.NumberFormatOptions
  /** BCP 47 语言标记，只决定 formatOptions 的显示写法；未提供时取全局配置，再没有按宿主语言。 */
  locale?: string
  onValueChange?: NumberFieldProps['onValueChange']
  children?: SlotChildren<NumberFieldRootSlotProps>
}

/** 根部件：把 props 交给 useNumberField 建机器，经 Provider 分发给子部件；写了 children 时按渲染插槽摆放，没写时铺标准结构。 */
export function XhNumberFieldRoot({
  ariaLabel,
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  largeStep,
  disabled,
  readOnly,
  required,
  invalid,
  name,
  placeholder,
  changeDelay,
  changeInterval,
  minChangeInterval,
  clampValueOnBlur,
  variant,
  tone,
  size,
  parse,
  format,
  precision,
  formatOptions,
  locale,
  onValueChange,
  children,
  ...rest
}: XhNumberFieldRootProps): ReactNode {
  const ctx = useNumberField(useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    min,
    max,
    step,
    largeStep,
    disabled,
    readOnly,
    required,
    invalid,
    name,
    placeholder,
    changeDelay,
    changeInterval,
    minChangeInterval,
    clampValueOnBlur,
    variant,
    tone,
    size,
    parse,
    format,
    precision,
    formatOptions,
    locale,
    onValueChange,
  } as NumberFieldProps))
  const api = ctx.api
  return (
    <NumberFieldProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children != null
          ? renderSlot(children, {
              value: api.value,
              valueAsNumber: api.valueAsNumber,
              empty: api.empty,
              displayValue: api.displayValue,
              canIncrement: api.canIncrement,
              canDecrement: api.canDecrement,
              outOfRange: api.outOfRange,
              setValue: api.setValue,
              increment: api.increment,
              decrement: api.decrement,
            })
          : renderDefaultStructure(label, formatOptions != null && name != null)}
      </div>
    </NumberFieldProvider>
  )
}

XhNumberFieldRoot.xhEvents = ['value-change'] as const

export interface XhNumberFieldLabelProps extends ComponentPropsWithRef<'label'> {}
/** 标题部件：渲出来就登记，输入框的 aria-labelledby 才会指向它。 */
export function XhNumberFieldLabel({ children, ...rest }: XhNumberFieldLabelProps): ReactNode {
  const ctx = useNumberFieldContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return (
    <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </label>
  )
}

export interface XhNumberFieldControlProps extends ComponentPropsWithRef<'div'> {}
/** 视觉盒：输入框与加减按钮都放入其中，皮肤把描边、底色、聚焦环绘制在它上面。 */
export function XhNumberFieldControl({ children, ...rest }: XhNumberFieldControlProps): ReactNode {
  const ctx = useNumberFieldContext()
  return (
    <div {...mergeReactProps(ctx.api.getControlProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhNumberFieldPrefixProps extends ComponentPropsWithRef<'span'> {}
/** 前缀装饰段（货币符、图标等），只投影属性，不进名字链。 */
export function XhNumberFieldPrefix({ children, ...rest }: XhNumberFieldPrefixProps): ReactNode {
  const ctx = useNumberFieldContext()
  return (
    <span {...mergeReactProps(ctx.api.getPrefixProps(), rest)}>
      {children}
    </span>
  )
}

export interface XhNumberFieldSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 后缀装饰段（单位等），只投影属性，不进名字链。 */
export function XhNumberFieldSuffix({ children, ...rest }: XhNumberFieldSuffixProps): ReactNode {
  const ctx = useNumberFieldContext()
  return (
    <span {...mergeReactProps(ctx.api.getSuffixProps(), rest)}>
      {children}
    </span>
  )
}

export interface XhNumberFieldInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 输入框部件：并入字段的说明与标签接线，再挂上 connect 给的属性；focus 走原生监听。 */
export function XhNumberFieldInput({ ...rest }: XhNumberFieldInputProps): ReactNode {
  // 字段的说明与校验状态要落在真控件上，不能停在封装根的 div 上
  const fieldWiring = useFieldStateWiring()
  // 字段的标签也得并进名字链：控件自带的那条指的是它自己那个没渲染的 label 部件
  const fieldLabel = useFieldLabelWiring()
  const ctx = useNumberFieldContext()
  // 得焦切换显示挂的是 focus，它不冒泡：留在 React 的合成事件上收到的是冒泡的 focusin，
  // 直接派到框上的 focus 到不了处理器
  const bind = useNativeEvents(fieldLabel({
    ...fieldWiring,
    ...ctx.api.getInputProps(),
  }), ['onFocus'])
  return (
    <input
      {...mergeReactProps(
        bind.attrs,
        { ref: bind.ref },
        rest,
      )}
    />
  )
}

export interface XhNumberFieldIncrementTriggerProps extends ComponentPropsWithRef<'button'> {}

/**
 * 加号。pointerleave 是按住连发的三条收尾出口之一，React 的合成 onPointerLeave 由
 * pointerout 模拟得出、无法收到直接派发到节点上的 pointerleave，改装为原生监听器才与另外两个适配器
 * 同一条到达路径。
 */
export function XhNumberFieldIncrementTrigger({ children, ...rest }: XhNumberFieldIncrementTriggerProps): ReactNode {
  const ctx = useNumberFieldContext()
  const bind = useNativeEvents(ctx.api.getIncrementTriggerProps(), ['onPointerLeave'])
  return (
    <button {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)}>
      {children}
    </button>
  )
}

export interface XhNumberFieldDecrementTriggerProps extends ComponentPropsWithRef<'button'> {}

/** 减号；pointerleave 的处理同加号。 */
export function XhNumberFieldDecrementTrigger({ children, ...rest }: XhNumberFieldDecrementTriggerProps): ReactNode {
  const ctx = useNumberFieldContext()
  const bind = useNativeEvents(ctx.api.getDecrementTriggerProps(), ['onPointerLeave'])
  return (
    <button {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)}>
      {children}
    </button>
  )
}

export interface XhNumberFieldHiddenInputProps extends ComponentPropsWithRef<'input'> {}
/** 表单出口：给了 formatOptions 时提交原值，name 从输入框挪到这里。 */
export function XhNumberFieldHiddenInput({ ...rest }: XhNumberFieldHiddenInputProps): ReactNode {
  const ctx = useNumberFieldContext()
  return (
    <input
      {...mergeReactProps(
        ctx.api.getHiddenInputProps(),
        // 值攥在机器里，这份影子输入没有自己的变更出口。React 要求带 value 的输入
        // 交出一个出口，否则在开发构建里逐帧告警；这个出口不会被调用
        { onChange: noop },
        rest,
      )}
    />
  )
}

/** 空函数，给标准结构里用不到的回调占位。 */
function noop(): void {}

/** 标准结构里各部件对应的组件。 */
const NUMBER_FIELD_PARTS = {
  'label': XhNumberFieldLabel,
  'control': XhNumberFieldControl,
  'decrement-trigger': XhNumberFieldDecrementTrigger,
  'input': XhNumberFieldInput,
  'increment-trigger': XhNumberFieldIncrementTrigger,
  'hidden-input': XhNumberFieldHiddenInput,
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 numberFieldStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容交给 label 部件。
 */
function renderDefaultStructure(label: ReactNode, hiddenInput: boolean): ReactNode[] {
  const slotted = label != null && typeof label !== 'string'
  const nodes = numberFieldStructure({ label: typeof label === 'string' ? label : undefined, hiddenInput, slotted: name => name === 'label' && slotted })
  return renderStructure(nodes, NUMBER_FIELD_PARTS, node => (node.slot ? label : undefined))
}
