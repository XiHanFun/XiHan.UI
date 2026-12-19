/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type { RatingApi, RatingItemState, RatingSchema, RatingTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { hasNamingContent, ratingStructure } from '@xihan-ui/headless'
import { useEffect, useMemo, useRef, useState } from 'react'
import { withXhConfig } from '../../config/config'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef } from '../../runtime/use-machine'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { RatingProvider, useRatingContext } from './context'
import { useRating } from './use-rating'

type RatingProps = RatingSchema['props']

/** 空函数：给只读的影子输入占一个变更出口。 */
function noop(): void {}

/** 函数式 children 的载荷：评分与预览值、星星序号表，以及取单颗星状态与改写评分的句柄。 */
export type RatingRootSlotProps = Pick<
  RatingApi,
  | 'value'
  | 'hoveredValue'
  | 'highlightedValue'
  | 'count'
  | 'empty'
  | 'items'
  | 'getItemState'
  | 'setValue'
>

/** 条目函数式 children 的载荷：该颗星的选中、点亮与半亮状态。 */
export type RatingItemSlotProps = RatingItemState

/** 根上自有的取值；dir 与原生的同名属性含义不同，由这里接管。 */
type RootElementProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'dir' | 'children' | 'onChange'>

export interface XhRatingRootProps extends RootElementProps {
  /** 标题。不给 children 时铺 label 部件。 */
  label?: ReactNode
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 受控评分；给定即受控。 */
  value?: number
  /** 非受控初值。 */
  defaultValue?: number
  /** 星星颗数，默认 5。 */
  count?: number
  /** 允许半颗星：档位从 1 变为 0.5。 */
  allowHalf?: boolean
  /** 再次点击当前档位即清零，默认开启。 */
  clearable?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  /** 校验失败标注。 */
  invalid?: boolean
  /** 表单字段名；提供后表单影子才带 name 并参与提交。 */
  name?: string
  /** 文字方向，默认 ltr。 */
  dir?: Direction
  tone?: Tone
  size?: Size
  translations?: Partial<RatingTranslations>
  onValueChange?: RatingProps['onValueChange']
  /** 悬停预览变化；指针离开时带 null。它不代表值已变化。 */
  onHoverChange?: RatingProps['onHoverChange']
  children?: SlotChildren<RatingRootSlotProps>
}

/** 根：建立评分机器，接入表单重置与 fieldset 禁用；有 children 交给函数，否则铺缺省结构。 */
export function XhRatingRoot({
  label,
  ariaLabel,
  value,
  defaultValue,
  count,
  allowHalf,
  clearable,
  disabled,
  readOnly,
  required,
  invalid,
  name,
  dir,
  tone,
  size,
  translations,
  onValueChange,
  onHoverChange,
  children,
  ...rest
}: XhRatingRootProps): ReactNode {
  const ctx = useRating(withXhConfig('rating', useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    count,
    allowHalf,
    clearable,
    disabled,
    readOnly,
    required,
    invalid,
    name,
    dir,
    tone,
    size,
    translations,
    onValueChange,
    onHoverChange,
  })) as RatingProps)
  const api = ctx.api

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生。
  // 锚点取组件渲出来的最外层节点，也就是这个根 div
  const rootRef = useRef<HTMLElement | null>(null)
  useFormReset(ctx.service, rootRef)

  return (
    <RatingProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: rootRef },
          // 交节点给机器，认作者写的禁用原生 <fieldset>
          { ref: machineHostRef(ctx.service) },
        )}
      >
        {children != null
          ? renderSlot(children, {
              value: api.value,
              hoveredValue: api.hoveredValue,
              highlightedValue: api.highlightedValue,
              count: api.count,
              empty: api.empty,
              items: api.items,
              getItemState: api.getItemState,
              setValue: api.setValue,
            })
          : renderDefaultStructure(api, label, name !== undefined)}
      </div>
    </RatingProvider>
  )
}

XhRatingRoot.xhEvents = ['value-change'] as const

export interface XhRatingLabelProps extends ComponentPropsWithRef<'span'> {}

/** 标题：渲出来时登记它在场，可聚焦部件的 aria-labelledby 才会指过来。 */
export function XhRatingLabel({ children, ...rest }: XhRatingLabelProps): ReactNode {
  const ctx = useRatingContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return (
    <span {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </span>
  )
}

export interface XhRatingControlProps extends ComponentPropsWithRef<'div'> {}

/** role=radiogroup 的星星带，键盘与悬停预览都收在这一层。 */
export function XhRatingControl({ children, ...rest }: XhRatingControlProps): ReactNode {
  const ctx = useRatingContext()
  // 容器的 onFocus 是不冒泡的 DOM focus（只在容器自己得焦时接管），pointerleave 也不冒泡，
  // React 的同名合成事件一个挂的是 focusin、一个由 pointerout 推导，两下都对不上——
  // 装成原生监听器，到达路径才与另外两家一致。onFocusout 归到的 onBlur 本就是冒泡的 focusout，不动它
  // 放进表单字段时，字段的标题与说明接到星组上：读屏进组时念组名与说明
  const fieldWiring = useFieldGroupWiring()
  const fieldLabel = useFieldLabelWiring()
  const bind = useNativeEvents(
    fieldLabel({ ...fieldWiring, ...ctx.api.getControlProps() }),
    ['onFocus', 'onPointerLeave'],
  )
  return (
    <div {...mergeReactProps(bind.attrs, { ref: bind.ref }, rest)}>
      {children}
    </div>
  )
}

export interface XhRatingValueTextProps extends ComponentPropsWithRef<'span'> {}

/** 分值文本：写在 root 中、control 的兄弟；未提供内容时填入当前应点亮到的数值。 */
export function XhRatingValueText({ children, ...rest }: XhRatingValueTextProps): ReactNode {
  const ctx = useRatingContext()
  return (
    <span {...mergeReactProps(ctx.api.getValueTextProps(), rest)}>
      {children ?? ctx.api.valueText}
    </span>
  )
}

export interface XhRatingItemProps extends Omit<ComponentPropsWithRef<'span'>, 'value' | 'children'> {
  /** 星序号，兼收字符串；向下传递前统一归为数字。 */
  value: number | string
  children?: SlotChildren<RatingItemSlotProps>
}

/** 一颗星：盯住焦点锚点随序号变化，读出作者有没有自己的命名内容，并接上原生事件。 */
export function XhRatingItem({ value, children, ...rest }: XhRatingItemProps): ReactNode {
  const ctx = useRatingContext()
  const item = useMemo(() => ({ value: Number(value) }), [value])
  const itemEl = useRef<HTMLElement | null>(null)
  const previous = useRef(item.value)

  // 本节点持有焦点时，序号变更重报焦点条目
  useEffect(() => {
    const prev = previous.current
    previous.current = item.value
    // 序号没变：不用重报
    if (prev === item.value)
      return
    const svc = ctx.service
    // 机器还没启动或已停止：不送事件
    if (svc.getStatus() !== 'Started')
      return
    // 这颗星当下持有焦点：把焦点锚点跟到新的序号上
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'ITEM.FOCUS', index: item.value })
  }, [ctx.service, item.value])

  // 卸载时上报评分带失焦：按「本节点当下正持有焦点」判定，不按序号比对
  useIsomorphicLayoutEffect(() => () => {
    const svc = ctx.service
    // 机器已停止：不送事件
    if (svc.getStatus() !== 'Started')
      return
    // 卸载的星正持有焦点：上报评分带失焦，锚点才不会停在已消失的星上
    if (itemEl.current && svc.scope.getActiveElement() === itemEl.current)
      svc.send({ type: 'CONTROL.BLUR' })
  }, [ctx.service])

  // 作者在星里放了自己的内容（文字或带名字的节点）就以内容为名，connect 不写缺省名；按渲染出的节点判断
  const [authored, setAuthored] = useState(false)
  useIsomorphicLayoutEffect(() => {
    // 星节点已挂上：读它里面有没有作者自己的命名内容
    if (itemEl.current)
      setAuthored(hasNamingContent(itemEl.current))
  })

  // 星星上这三个处理器都要拿到原生事件：onFocus 是不冒泡的 DOM focus；
  // onClick 与 onPointerMove 要读 offsetX 判断指针落在这颗星的哪半边，
  // 而 React 的合成鼠标事件不带 offsetX，半档会被一律算成整颗
  const bind = useNativeEvents(
    ctx.api.getItemProps({ ...item, authored }),
    ['onFocus', 'onClick', 'onPointerMove'],
  )

  return (
    <span
      {...mergeReactProps(
        bind.attrs,
        { ref: bind.ref },
        rest,
        { ref: (el: HTMLSpanElement | null) => { itemEl.current = el } },
      )}
    >
      {renderSlot(children, ctx.api.getItemState(item))}
    </span>
  )
}

export interface XhRatingHiddenInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}

/** 表单出口：评分随该原生输入提交，对键盘与读屏不可见。 */
export function XhRatingHiddenInput({ ...rest }: XhRatingHiddenInputProps): ReactNode {
  const ctx = useRatingContext()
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
const RATING_PARTS = {
  'label': XhRatingLabel,
  'control': XhRatingControl,
  'item': XhRatingItem,
  'hidden-input': XhRatingHiddenInput,
}

/**
 * 未写 children 时铺开的整套结构：照 headless 的 ratingStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。文字以外的标题内容交给 label 部件。
 */
function renderDefaultStructure(api: RatingApi, label: ReactNode, hiddenInput: boolean): ReactNode[] {
  const slotted = label != null && typeof label !== 'string'
  const nodes = ratingStructure(api, { label: typeof label === 'string' ? label : undefined, hiddenInput, slotted: name => name === 'label' && slotted })
  return renderStructure(nodes, RATING_PARTS, node => (node.slot ? label : undefined))
}
