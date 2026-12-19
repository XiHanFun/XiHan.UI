/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { EditableActivationMode, EditableApi, EditableSchema, EditableSubmitMode } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderSlot, slotPaints } from '../../runtime/slot-content'
import { useFormControlProps } from '../form/use-form-control'
import { EditableProvider, useEditableContext } from './context'
import { useEditable } from './use-editable'

type EditableProps = EditableSchema['props']

/** 函数式 children 的载荷：当前的值与预览文字、编辑态，以及写值、进入编辑、提交、撤销的命令。 */
export type EditableRootSlotProps = Pick<
  EditableApi,
  'value' | 'displayValue' | 'editing' | 'empty' | 'setValue' | 'edit' | 'submit' | 'cancel'
>

export interface XhEditableRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue'> {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  value?: string
  defaultValue?: string
  /** 受控编辑态。 */
  edit?: boolean
  defaultEdit?: boolean
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  /** 必填：根带 data-required、输入框带 aria-required；放进字段时从字段继承。 */
  required?: boolean
  invalid?: boolean
  maxLength?: number
  /** 表单字段名；提供后才参与提交。 */
  name?: string
  submitMode?: EditableSubmitMode
  activationMode?: EditableActivationMode
  selectOnFocus?: boolean
  autoSize?: boolean
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  onValueChange?: EditableProps['onValueChange']
  onValueCommit?: EditableProps['onValueCommit']
  onValueRevert?: EditableProps['onValueRevert']
  onEditChange?: EditableProps['onEditChange']
  children?: SlotChildren<EditableRootSlotProps>
}

/** 可编辑文本根：合并表单控件属性后建机器并提供上下文，渲染根节点，值与编辑状态经 children 渲染函数交出。 */
export function XhEditableRoot({
  ariaLabel,
  value,
  defaultValue,
  edit,
  defaultEdit,
  placeholder,
  disabled,
  readOnly,
  required,
  invalid,
  maxLength,
  name,
  submitMode,
  activationMode,
  selectOnFocus,
  autoSize,
  variant,
  tone,
  size,
  onValueChange,
  onValueCommit,
  onValueRevert,
  onEditChange,
  children,
  ...rest
}: XhEditableRootProps): ReactNode {
  const ctx = useEditable(useFormControlProps({
    ariaLabel,
    value,
    defaultValue,
    edit,
    defaultEdit,
    placeholder,
    disabled,
    readOnly,
    required,
    invalid,
    maxLength,
    name,
    submitMode,
    activationMode,
    selectOnFocus,
    autoSize,
    variant,
    tone,
    size,
    onValueChange,
    onValueCommit,
    onValueRevert,
    onEditChange,
  } as EditableProps))
  const api = ctx.api
  return (
    <EditableProvider value={ctx}>
      <div
        {...mergeReactProps(
          api.getRootProps(),
          rest,
          { ref: (el: HTMLDivElement | null) => { ctx.rootRef.current = el } },
        )}
      >
        {renderSlot(children, {
          value: api.value,
          displayValue: api.displayValue,
          editing: api.editing,
          empty: api.empty,
          setValue: api.setValue,
          edit: api.edit,
          submit: api.submit,
          cancel: api.cancel,
        })}
      </div>
    </EditableProvider>
  )
}

XhEditableRoot.xhEvents = ['value-change', 'value-commit', 'value-revert', 'edit-change'] as const

export interface XhEditableLabelProps extends ComponentPropsWithRef<'label'> {}
/** 标签：渲染出来时登记在场，输入框与预览才以它为名；点它在可激活时进入编辑态。 */
export function XhEditableLabel({ children, ...rest }: XhEditableLabelProps): ReactNode {
  const ctx = useEditableContext()
  // 渲出来了才登记：可聚焦部件的 aria-labelledby 只在这个节点真在场时才指过来
  usePartRegistration(ctx.registerLabel)
  return (
    <label {...mergeReactProps(ctx.api.getLabelProps(), rest)}>
      {children}
    </label>
  )
}

export interface XhEditableControlProps extends ComponentPropsWithRef<'div'> {}
/** 预览区、输入框与三个按钮的容器，只作排版落点。 */
export function XhEditableControl({ children, ...rest }: XhEditableControlProps): ReactNode {
  const ctx = useEditableContext()
  return (
    <div {...mergeReactProps(ctx.api.getControlProps(), rest)}>
      {children}
    </div>
  )
}

export interface XhEditablePreviewProps extends ComponentPropsWithRef<'span'> {}

/**
 * 预览区。有内容时使用内容，否则显示当前值、值为空时显示 placeholder。
 * connect 挂载的 onFocus 是不冒泡的 DOM focus，改装为原生监听器，与另外两个适配器同一条到达路径。
 */
export function XhEditablePreview({ children, ...rest }: XhEditablePreviewProps): ReactNode {
  const ctx = useEditableContext()
  const bind = useNativeEvents(ctx.api.getPreviewProps(), ['onFocus'])
  return (
    <span
      {...mergeReactProps(
        bind.attrs,
        { ref: bind.ref },
        rest,
        { ref: (el: HTMLSpanElement | null) => { ctx.previewRef.current = el } },
      )}
    >
      {slotPaints(children) ? children : ctx.api.displayValue}
    </span>
  )
}

export interface XhEditableInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'type'> {}
/** 编辑态的输入框：接 ref，供机器进出编辑态时搬焦点。 */
export function XhEditableInput({ ...rest }: XhEditableInputProps): ReactNode {
  const ctx = useEditableContext()
  return (
    <input
      {...mergeReactProps(
        ctx.api.getInputProps(),
        rest,
        { ref: (el: HTMLInputElement | null) => { ctx.inputRef.current = el } },
      )}
    />
  )
}

export interface XhEditableEditTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 编辑钮：点了进入编辑态。 */
export function XhEditableEditTrigger({ children, ...rest }: XhEditableEditTriggerProps): ReactNode {
  const ctx = useEditableContext()
  return (
    <button {...mergeReactProps(ctx.api.getEditTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhEditableSubmitTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 提交钮：点了提交当前值并回到预览。 */
export function XhEditableSubmitTrigger({ children, ...rest }: XhEditableSubmitTriggerProps): ReactNode {
  const ctx = useEditableContext()
  return (
    <button {...mergeReactProps(ctx.api.getSubmitTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhEditableCancelTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 撤销钮：点了丢弃修改，回到上次提交的值。 */
export function XhEditableCancelTrigger({ children, ...rest }: XhEditableCancelTriggerProps): ReactNode {
  const ctx = useEditableContext()
  return (
    <button {...mergeReactProps(ctx.api.getCancelTriggerProps(), rest)}>
      {children}
    </button>
  )
}
