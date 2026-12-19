/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { PinInputApi, PinInputSchema, PinInputTranslations, PinInputType } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { pinInputStructure } from '@xihan-ui/headless'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { PinInputProvider, usePinInputContext } from './context'
import { usePinInput } from './use-pin-input'

type PinInputProps = PinInputSchema['props']

/** 空函数：给带 value 的受控输入补一个必须有的 onChange 出口，不做任何事。 */
function noop(): void {}

/** 函数式 children 的载荷：逐格的值与拼接后的串、是否填满、格数与焦点所在格，以及修改值、清空的命令。 */
export type PinInputRootSlotProps = Pick<
  PinInputApi,
  'value' | 'valueAsString' | 'complete' | 'length' | 'focusedIndex' | 'setValue' | 'clear'
>

/** 根上自有的取值；defaultValue 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue'>

export interface XhPinInputRootProps extends RootElementProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  value?: string[]
  defaultValue?: string[]
  length?: number
  type?: PinInputType
  pattern?: string
  /** 遮蔽使用原生 password，读屏与密码管理器才能识别。 */
  mask?: boolean
  /** 一次性验证码：把 autocomplete 写为 one-time-code，系统短信才能填入。 */
  otp?: boolean
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  /** 填满即移走焦点。 */
  blurOnComplete?: boolean
  /** 表单字段名；提供后隐藏输入才带 name 并参与提交。 */
  name?: string
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<PinInputTranslations>
  onValueChange?: PinInputProps['onValueChange']
  onValueComplete?: PinInputProps['onValueComplete']
  children?: SlotChildren<PinInputRootSlotProps>
}

/** 分格输入的根：属性并入表单字段与全局配置后交给机器，接上字段的标题与说明；作者给了 children 就由作者排布，没给则铺标准结构。 */
export function XhPinInputRoot({
  ariaLabel,
  label,
  value,
  defaultValue,
  length,
  type,
  pattern,
  mask,
  otp,
  placeholder,
  disabled,
  readOnly,
  required,
  invalid,
  blurOnComplete,
  name,
  variant,
  tone,
  size,
  translations,
  onValueChange,
  onValueComplete,
  children,
  ...rest
}: XhPinInputRootProps): ReactNode {
  const machineProps = {
    ariaLabel,
    value,
    defaultValue,
    length,
    type,
    pattern,
    mask,
    otp,
    placeholder,
    disabled,
    readOnly,
    required,
    invalid,
    blurOnComplete,
    name,
    variant,
    tone,
    size,
    translations,
    onValueChange,
    onValueComplete,
  }
  // 属性先并入所在表单字段的禁用、只读等状态，再并入全局配置缺省，最后交给机器建服务
  const ctx = usePinInput(withXhConfig('pin-input', useFormControlProps(machineProps)) as PinInputProps)
  const api = ctx.api
  // 放进表单字段时，字段的标题与说明接到整组上：读屏进组时念组名与说明，每格的名字仍是「第几格」
  const fieldWiring = useFieldGroupWiring()
  const fieldLabel = useFieldLabelWiring()
  return (
    <PinInputProvider value={ctx}>
      <div
        {...mergeReactProps(
          fieldLabel({ ...fieldWiring, ...api.getRootProps() }),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {children != null
          ? renderSlot(children, {
              value: api.value,
              valueAsString: api.valueAsString,
              complete: api.complete,
              length: api.length,
              focusedIndex: api.focusedIndex,
              setValue: api.setValue,
              clear: api.clear,
            })
          : renderDefaultStructure(api, label, name !== undefined)}
      </div>
    </PinInputProvider>
  )
}

XhPinInputRoot.xhEvents = ['value-change', 'value-complete'] as const

export interface XhPinInputLabelProps extends ComponentPropsWithRef<'label'> {}
/** 必须是原生 label，getLabelProps 的 for 恒指向首格。 */
export function XhPinInputLabel({ children, ...rest }: XhPinInputLabelProps): ReactNode {
  const ctx = usePinInputContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return (
    <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </label>
  )
}

export interface XhPinInputGroupProps extends ComponentPropsWithRef<'div'> {}
/** 分段：相邻的几格圈为一段（123-456 这种分段写法）。 */
export function XhPinInputGroup({ children, ...rest }: XhPinInputGroupProps): ReactNode {
  const ctx = usePinInputContext()
  return (
    <div {...mergeReactProps(ctx.api.getGroupProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhPinInputSeparatorProps extends ComponentPropsWithRef<'span'> {}
/** 段与段之间的分隔；对读屏隐藏。 */
export function XhPinInputSeparator({ children, ...rest }: XhPinInputSeparatorProps): ReactNode {
  const ctx = usePinInputContext()
  return (
    <span {...mergeReactProps(ctx.api.getSeparatorProps(), rest)}>
      {children}
    </span>
  )
}

export interface XhPinInputInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {
  /** 下标由作者声明；兼收字符串，与另外两个适配器读取的是同一份声明。 */
  index: number | string
}

/**
 * 一格。connect 挂载的 onFocus 是不冒泡的 DOM focus，改装为原生监听器，
 * 与另外两个适配器同一条到达路径。
 */
export function XhPinInputInput({ index, ...rest }: XhPinInputInputProps): ReactNode {
  const ctx = usePinInputContext()
  const bind = useNativeEvents(
    ctx.api.getInputProps({ index: Math.trunc(Number(index)) }),
    ['onFocus'],
  )
  return <input {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)} />
}

export interface XhPinInputHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 整份验证码的表单出口。 */
export function XhPinInputHiddenInput({ ...rest }: XhPinInputHiddenInputProps): ReactNode {
  const ctx = usePinInputContext()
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

/** 标准结构里各部件对应的组件。 */
const PIN_INPUT_PARTS = {
  'label': XhPinInputLabel,
  'group': XhPinInputGroup,
  'input': XhPinInputInput,
  'hidden-input': XhPinInputHiddenInput,
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 pinInputStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容交给 label 部件。
 */
function renderDefaultStructure(api: PinInputApi, label: ReactNode, hiddenInput: boolean): ReactNode[] {
  const slotted = label != null && typeof label !== 'string'
  const nodes = pinInputStructure(api, { label: typeof label === 'string' ? label : undefined, hiddenInput, slotted: name => name === 'label' && slotted })
  return renderStructure(nodes, PIN_INPUT_PARTS, node => (node.slot ? label : undefined))
}
