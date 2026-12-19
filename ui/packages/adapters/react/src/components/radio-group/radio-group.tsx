/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { RadioGroupApi, RadioGroupNode, RadioGroupNodeMeta, RadioGroupSchema, RadioGroupValueChangeDetails, RadioGroupVariant, SelectionValueKey, StructureChild } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { radioGroupStructure, valueKeyOf } from '@xihan-ui/headless'
import { useEffect, useMemo, useRef } from 'react'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { RadioGroupItemProvider, RadioGroupProvider, useRadioGroupContext, useRadioGroupItemContext } from './context'
import { useRadioGroup } from './use-radio-group'

type RadioGroupProps = RadioGroupSchema['props']

/** 根上自有的取值；defaultValue 与 dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'dir'>

/**
 * V 是选中值的类型，按 value / defaultValue / collection 推断，缺省 string：数字、对象都行，
 * 对象值给 valueKey。onValueChange 与 renderItem 拿到的都是 V。
 */
export interface XhRadioGroupRootProps<V = string> extends RootElementProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  collection?: RadioGroupNode<V>[]
  /** 对象值怎样取键：字段名或取值函数；同一个选项每次都是新对象时给它，不给按对象身份认。 */
  valueKey?: SelectionValueKey<V>
  /** 标题文字。提供后不必再写 label 部件。 */
  label?: ReactNode
  value?: V | null
  defaultValue?: V | null
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  orientation?: Orientation
  dir?: Direction
  name?: string
  /** 方向键到达末尾是否回绕，默认开启。 */
  loop?: boolean
  /** 撑满行宽，各段等分剩余空间；只在 segmented 形态下生效。 */
  fullWidth?: boolean
  tone?: Tone
  size?: Size
  /** 结构形态，默认 list；card 把每个条目画成一张可点的卡，segmented 画成轨道里的一排段。 */
  variant?: RadioGroupVariant
  onValueChange?: (details: RadioGroupValueChangeDetails<V>) => void
  /** 每个条目的自定义内容；未提供时使用 collection 中的 label。 */
  renderItem?: (node: RadioGroupNodeMeta<V>) => ReactNode
  children?: ReactNode
}

/** 根：建立单选组机器并接入表单字段与重置；不写 children 时按 collection 铺缺省结构。 */
export function XhRadioGroupRoot<V = string>({
  ariaLabel,
  collection,
  valueKey,
  label,
  value,
  defaultValue,
  disabled,
  readOnly,
  invalid,
  required,
  orientation,
  dir,
  name,
  loop,
  fullWidth,
  tone,
  size,
  variant,
  onValueChange,
  renderItem,
  children,
  ...rest
}: XhRadioGroupRootProps<V>): ReactNode {
  const ctx = useRadioGroup(useFormControlProps({
    ariaLabel,
    collection,
    valueKey,
    value,
    defaultValue,
    disabled,
    readOnly,
    invalid,
    required,
    orientation,
    dir,
    name,
    loop,
    fullWidth,
    tone,
    size,
    variant,
    onValueChange,
  } as RadioGroupProps))
  const api = ctx.api

  // 容器的 onFocus 是 DOM 的 focus（不冒泡，只在容器自己得焦时接管）。React 的同名合成事件
  // 挂的是冒泡的 focusin，条目得焦也会把它叫起来，那一下会把焦点从条目抢回锚点上——
  // 装成原生监听器，到达路径才与另外两家一致。onFocusOut 归到的 onBlur 本就是冒泡的 focusout，不动它
  // 放进表单字段时，字段的标题与说明接到组上：读屏进组时念组名与说明
  const fieldWiring = useFieldGroupWiring()
  const fieldLabel = useFieldLabelWiring()
  const bind = useNativeEvents(fieldLabel({ ...fieldWiring, ...api.getRootProps() }), ['onFocus'])

  // 标题文字不论手写选项还是数据驱动都由根铺出：手写选项时不必再写 label 部件
  const body = children != null
    ? (
        <>
          {label != null ? <XhRadioGroupLabel>{label}</XhRadioGroupLabel> : null}
          {children}
        </>
      )
    : renderDefaultStructure(api, label, renderItem)

  return (
    <RadioGroupProvider value={ctx}>
      <div
        {...mergeReactProps(
          bind.attrs,
          rest,
          { ref: bind.ref },
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {body}
      </div>
    </RadioGroupProvider>
  )
}

XhRadioGroupRoot.xhEvents = ['value-change'] as const

export interface XhRadioGroupLabelProps extends ComponentPropsWithRef<'span'> {}
/** 标题：渲出来时登记它在场，根的 aria-labelledby 才会指过来。 */
export function XhRadioGroupLabel({ children, ...rest }: XhRadioGroupLabelProps): ReactNode {
  const ctx = useRadioGroupContext()
  // 渲出来了才登记：根的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>{children}</span>
}

export interface XhRadioGroupThumbProps extends ComponentPropsWithRef<'span'> {}
/** segmented 形态里滑动的选中标记，位置由状态机测量后写入内联样式的私有槽；没有落点时收起。须写在条目之前。 */
export function XhRadioGroupThumb({ children, ...rest }: XhRadioGroupThumbProps): ReactNode {
  const ctx = useRadioGroupContext()
  return <span {...mergeReactProps(ctx.api.getThumbProps(), rest)}>{children}</span>
}

export interface XhRadioGroupItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  /** 条目代表的值，与根上的值同类型：字符串、数字或对象。 */
  value: unknown
  /** 默认交给 connect 查询 collection，写死 false 会覆盖数据中的禁用。 */
  disabled?: boolean
}
/** 隐藏输入与 indicator 由条目自行装配，不暴露为独立部件。 */
export function XhRadioGroupItem({ value, disabled, children, ...rest }: XhRadioGroupItemProps): ReactNode {
  const ctx = useRadioGroupContext()
  const item = useMemo(() => ({ value, disabled }), [value, disabled])
  const itemEl = useRef<HTMLElement | null>(null)
  const previous = useRef(value)

  // 本条目持有焦点时，value 变更重报焦点条目
  useEffect(() => {
    const prev = previous.current
    previous.current = value
    // 值没变：不用重报
    if (prev === value)
      return
    const svc = ctx.service
    // 机器还没启动或已停止：不送事件
    if (svc.getStatus() !== 'Started')
      return
    // 本条目当下持有焦点：把焦点锚点跟到新的值上
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      // 机器只认键
      svc.send({ type: 'ITEM.FOCUS', value: valueKeyOf(svc.scope, value) })
  }, [ctx.service, value])

  // 卸载时上报整组失焦：按「本节点当下正持有焦点」判定，不按 value 比对
  useIsomorphicLayoutEffect(() => () => {
    const svc = ctx.service
    // 机器已停止：不送事件
    if (svc.getStatus() !== 'Started')
      return
    // 卸载的条目正持有焦点：上报整组失焦，锚点才不会停在已消失的条目上
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'GROUP.BLUR' })
  }, [ctx.service])

  return (
    <RadioGroupItemProvider value={item}>
      <div
        {...mergeReactProps(
          ctx.api.getItemProps(item),
          rest,
          { ref: (el: HTMLDivElement | null) => { itemEl.current = el } },
        )}
      >
        <input
          {...ctx.api.getHiddenInputProps(item)}
          // 选中态由机器持有，这份影子输入没有自己的变更出口。React 要求带 checked 的输入
          // 交出一个出口，否则在开发构建里逐帧告警；节点是 inert，这个出口不会被调用
          onChange={noop}
        />
        <span {...ctx.api.getIndicatorProps(item)} />
        {children}
      </div>
    </RadioGroupItemProvider>
  )
}

export interface XhRadioGroupItemIconProps extends ComponentPropsWithRef<'span'> {}
/** 条目文字前的图标位：纯装饰，对读屏隐藏。 */
export function XhRadioGroupItemIcon({ children, ...rest }: XhRadioGroupItemIconProps): ReactNode {
  const ctx = useRadioGroupContext()
  const item = useRadioGroupItemContext()
  return <span {...mergeReactProps(ctx.api.getItemIconProps(item), rest)}>{children}</span>
}

export interface XhRadioGroupItemTextProps extends ComponentPropsWithRef<'span'> {}
/** 条目文字：文案本体，可及名来自它。 */
export function XhRadioGroupItemText({ children, ...rest }: XhRadioGroupItemTextProps): ReactNode {
  const ctx = useRadioGroupContext()
  const item = useRadioGroupItemContext()
  return <span {...mergeReactProps(ctx.api.getItemTextProps(item), rest)}>{children}</span>
}

export interface XhRadioGroupItemDescriptionProps extends ComponentPropsWithRef<'span'> {}
/** 条目文案下方的说明行，常用在 card 形态里。 */
export function XhRadioGroupItemDescription({ children, ...rest }: XhRadioGroupItemDescriptionProps): ReactNode {
  const ctx = useRadioGroupContext()
  const item = useRadioGroupItemContext()
  return <span {...mergeReactProps(ctx.api.getItemDescriptionProps(item), rest)}>{children}</span>
}

/** 空函数：给只读的影子输入占一个变更出口。 */
function noop(): void {}

/** 标准结构里各部件对应的组件；条目里的表单影子与圆圈由 XhRadioGroupItem 自行装配，铺结构时去掉这两格。 */
const RADIO_GROUP_PARTS = {
  'label': XhRadioGroupLabel,
  'thumb': XhRadioGroupThumb,
  'item': XhRadioGroupItem,
  'item-icon': XhRadioGroupItemIcon,
  'item-text': XhRadioGroupItemText,
  'item-description': XhRadioGroupItemDescription,
}

const SELF_ASSEMBLED = new Set(['hidden-input', 'indicator'])

/** 去掉结构里由条目自行装配的部件（表单影子与圆圈），递归处理子节点。 */
function withoutSelfAssembled(nodes: readonly StructureChild[]): StructureChild[] {
  return nodes.flatMap((node): StructureChild[] => {
    // 不是部件节点（如纯文本）：原样保留
    if (!('part' in node))
      return [node]
    // 条目自行装配的部件：丢掉
    if (SELF_ASSEMBLED.has(node.part))
      return []
    return [node.children ? { ...node, children: withoutSelfAssembled(node.children) } : node]
  })
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 radioGroupStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容交给 label 部件，条目文字交给 renderItem。
 */
function renderDefaultStructure<V>(api: RadioGroupApi<PropTypes, unknown>, label: ReactNode, renderItem?: (node: RadioGroupNodeMeta<V>) => ReactNode): ReactNode[] {
  const slotted: Readonly<Record<string, boolean>> = {
    label: label != null && typeof label !== 'string',
    item: renderItem != null,
  }
  const nodes = radioGroupStructure(api, { label: typeof label === 'string' ? label : undefined, slotted: name => slotted[name] === true })
  return renderStructure(withoutSelfAssembled(nodes), RADIO_GROUP_PARTS, (node) => {
    // 按插槽名取内容：标题用 label，条目文字用 renderItem（没给就用数据里的 label），其余用结构自带的
    switch (node.slot?.name) {
      case 'label':
        return label
      case 'item':
        return renderItem?.(node.data as RadioGroupNodeMeta<V>) ?? (node.data as RadioGroupNodeMeta<V>).label
      default:
        return undefined
    }
  })
}
