/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { EditableActivationMode, EditableApi, EditableSchema, EditableSubmitMode } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { usePartRegistration } from '../../runtime/part-presence'
import { useFormControlProps } from '../form/use-form-control'
import { provideEditable, useEditableContext } from './context'
import { useEditable } from './use-editable'

type EditableProps = EditableSchema['props']

/** 默认插槽的载荷：当前的值与预览文字、编辑态，以及写值、进入编辑、提交、撤销的命令。 */
export type EditableRootSlotProps = Pick<
  EditableApi,
  'value' | 'displayValue' | 'editing' | 'empty' | 'setValue' | 'edit' | 'submit' | 'cancel'
>

export const XhEditableRoot = defineComponent({
  name: 'XhEditableRoot',
  // 缺省值由 connect 与机器给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    value: { type: String },
    defaultValue: { type: String },
    edit: { type: Boolean, default: undefined },
    defaultEdit: Boolean,
    placeholder: { type: String },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    /** 必填：根带 data-required、输入框带 aria-required；放进字段时从字段继承。 */
    required: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    maxLength: { type: Number },
    name: { type: String },
    submitMode: { type: String as PropType<EditableSubmitMode> },
    activationMode: { type: String as PropType<EditableActivationMode> },
    selectOnFocus: { type: Boolean, default: undefined },
    autoSize: Boolean,
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
  },
  // value-change / edit-change 携带 details，update:* 携带裸值；提交与撤销只有语义事件
  emits: {
    'value-change': (_details: PayloadOf<EditableProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<EditableProps, 'onValueChange'>['value']) => true,
    'value-commit': (_details: PayloadOf<EditableProps, 'onValueCommit'>) => true,
    'value-revert': (_details: PayloadOf<EditableProps, 'onValueRevert'>) => true,
    'edit-change': (_details: PayloadOf<EditableProps, 'onEditChange'>) => true,
    'update:edit': (_edit: PayloadOf<EditableProps, 'onEditChange'>['edit']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: EditableRootSlotProps) => VNode[]
  }>,
  // 把值与编辑状态的变化转成事件，建好后注入上下文，经默认插槽交出当前状态与操作
  setup(props, { slots, emit }) {
    const ctx = useEditable(useFormControlProps(props) as EditableProps, {
      onValueChange: (details) => {
        emit('value-change', details)
        emit('update:value', details.value)
      },
      onValueCommit: details => emit('value-commit', details),
      onValueRevert: details => emit('value-revert', details),
      onEditChange: (details) => {
        emit('edit-change', details)
        emit('update:edit', details.edit)
      },
    })
    provideEditable(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      value: ctx.api.value.value,
      displayValue: ctx.api.value.displayValue,
      editing: ctx.api.value.editing,
      empty: ctx.api.value.empty,
      setValue: ctx.api.value.setValue,
      edit: ctx.api.value.edit,
      submit: ctx.api.value.submit,
      cancel: ctx.api.value.cancel,
    }))
  },
})

export const XhEditableLabel = defineComponent({
  name: 'XhEditableLabel',
  // 渲染标签节点
  setup(_, { slots }) {
    const ctx = useEditableContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhEditablePreview = defineComponent({
  name: 'XhEditablePreview',
  // 渲染预览区并接 ref，供机器退出编辑态时把焦点还回来
  setup(_, { slots }) {
    const ctx = useEditableContext()
    // 有插槽用插槽，否则显示当前值，值为空时显示 placeholder
    return () => h(
      'span',
      { ...ctx.api.value.getPreviewProps(), ref: ctx.previewRef },
      slots.default?.() ?? ctx.api.value.displayValue,
    )
  },
})

export const XhEditableInput = defineComponent({
  name: 'XhEditableInput',
  // 渲染输入框并接 ref，供机器进入编辑态时聚焦
  setup() {
    const ctx = useEditableContext()
    return () => h('input', { ...ctx.api.value.getInputProps(), ref: ctx.inputRef })
  },
})

export const XhEditableEditTrigger = defineComponent({
  name: 'XhEditableEditTrigger',
  // 渲染编辑钮
  setup(_, { slots }) {
    const ctx = useEditableContext()
    return () => h('button', ctx.api.value.getEditTriggerProps(), slots.default?.())
  },
})

export const XhEditableSubmitTrigger = defineComponent({
  name: 'XhEditableSubmitTrigger',
  // 渲染提交钮
  setup(_, { slots }) {
    const ctx = useEditableContext()
    return () => h('button', ctx.api.value.getSubmitTriggerProps(), slots.default?.())
  },
})

export const XhEditableCancelTrigger = defineComponent({
  name: 'XhEditableCancelTrigger',
  // 渲染撤销钮
  setup(_, { slots }) {
    const ctx = useEditableContext()
    return () => h('button', ctx.api.value.getCancelTriggerProps(), slots.default?.())
  },
})

export const XhEditableControl = defineComponent({
  name: 'XhEditableControl',
  // 渲染视觉盒：描边、底色与聚焦换色由它承担
  setup(_, { slots }) {
    const ctx = useEditableContext()
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhEditableCancelTriggerProps = PropsOf<typeof XhEditableCancelTrigger>
export type XhEditableControlProps = PropsOf<typeof XhEditableControl>
export type XhEditableEditTriggerProps = PropsOf<typeof XhEditableEditTrigger>
export type XhEditableInputProps = PropsOf<typeof XhEditableInput>
export type XhEditableLabelProps = PropsOf<typeof XhEditableLabel>
export type XhEditablePreviewProps = PropsOf<typeof XhEditablePreview>
export type XhEditableRootProps = PropsOf<typeof XhEditableRoot>
export type XhEditableSubmitTriggerProps = PropsOf<typeof XhEditableSubmitTrigger>
