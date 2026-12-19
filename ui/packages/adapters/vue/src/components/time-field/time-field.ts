/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { TimeFieldApi, TimeFieldSchema, TimeGranularity, TimeHourCycle, TimeSegmentType } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { withHandlers } from '../../runtime/with-handlers'
import { useFormControlProps } from '../form/use-form-control'
import { provideTimeField, useTimeFieldContext } from './context'
import { useTimeField } from './use-time-field'

type TimeFieldProps = TimeFieldSchema['props']

/** 默认插槽的载荷：当前值、值状态标志、参与显示的段与写值方法。 */
export type TimeFieldRootSlotProps = Pick<
  TimeFieldApi,
  'value' | 'empty' | 'outOfRange' | 'canClear' | 'segments' | 'focusedSegment' | 'hourCycle' | 'granularity' | 'setValue' | 'clear'
>

export const XhTimeFieldRoot = defineComponent({
  name: 'XhTimeFieldRoot',
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    // 缺席值 undefined 表示非受控
    value: { type: String },
    defaultValue: { type: String },
    min: { type: String },
    max: { type: String },
    locale: { type: String },
    // 缺省值由 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
    hourCycle: { type: Number as PropType<TimeHourCycle> },
    granularity: { type: String as PropType<TimeGranularity> },
    disabled: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<TimeFieldProps['translations']> },
    readOnly: { type: Boolean, default: undefined },
    /** 清空能力，缺省开启；写 false 时不铺清空按钮，api.clear() 也不生效。 */
    clearable: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    name: { type: String },
    placeholder: { type: String },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
  },
  // value-change 携带 { value }，update:value 携带裸串
  emits: {
    'clear': () => true,
    'value-change': (_details: PayloadOf<TimeFieldProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<TimeFieldProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TimeFieldRootSlotProps) => VNode[]
  }>,
  // 先把 value-change 同步成 update:value，再并入表单控件与全局配置建出机器；渲染时把当前状态交给默认插槽
  setup(props, { slots, emit }) {
    const onValueChange: TimeFieldProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    useFieldsetDisabled()
    const ctx = useTimeField(withHandlers(withXhConfig('time-field', useFormControlProps(props)), { onClear: () => emit('clear') }) as TimeFieldProps, { onValueChange })
    provideTimeField(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      value: ctx.api.value.value,
      empty: ctx.api.value.empty,
      outOfRange: ctx.api.value.outOfRange,
      canClear: ctx.api.value.canClear,
      segments: ctx.api.value.segments,
      focusedSegment: ctx.api.value.focusedSegment,
      hourCycle: ctx.api.value.hourCycle,
      granularity: ctx.api.value.granularity,
      setValue: ctx.api.value.setValue,
      clear: ctx.api.value.clear,
    }))
  },
})

export const XhTimeFieldLabel = defineComponent({
  name: 'XhTimeFieldLabel',
  // 标题部件：渲出来就登记，让各段的 aria-labelledby 指向它
  setup(_, { slots }) {
    const ctx = useTimeFieldContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 仍用原生 label 保持表单语义，点标题聚焦第一段由连接层的 click 接管
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhTimeFieldControl = defineComponent({
  name: 'XhTimeFieldControl',
  // 视觉盒部件：段组与清空钮的容器
  setup(_, { slots }) {
    const ctx = useTimeFieldContext()
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

export const XhTimeFieldSegmentGroup = defineComponent({
  name: 'XhTimeFieldSegmentGroup',
  // 段组部件：放时、分、秒等段与段间分隔符
  setup(_, { slots }) {
    const ctx = useTimeFieldContext()
    return () => h('div', ctx.api.value.getSegmentGroupProps(), slots.default?.())
  },
})

export const XhTimeFieldSegment = defineComponent({
  name: 'XhTimeFieldSegment',
  props: {
    // 段的身份由作者声明
    segment: { type: String as PropType<TimeSegmentType>, required: true },
  },
  // 段部件：身份由 segment 属性声明，没有插槽就显示该段的文字
  setup(props, { slots }) {
    const ctx = useTimeFieldContext()
    // 有插槽用插槽，否则显示该段的文字，空段为占位串
    return () => h(
      'span',
      ctx.api.value.getSegmentProps({ segment: props.segment }),
      slots.default?.() ?? ctx.api.value.getSegmentText({ segment: props.segment }),
    )
  },
})

export const XhTimeFieldClearTrigger = defineComponent({
  name: 'XhTimeFieldClearTrigger',
  // 清空按钮部件：点击清值并通知 clear
  setup(_, { slots }) {
    const ctx = useTimeFieldContext()
    // 没写内容时由皮肤画兜底字形
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

export const XhTimeFieldHiddenInput = defineComponent({
  name: 'XhTimeFieldHiddenInput',
  // 表单影子输入：值只在机器里，这份隐藏输入只为原生表单提交服务
  setup() {
    const ctx = useTimeFieldContext()
    return () => h('input', ctx.api.value.getHiddenInputProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhTimeFieldClearTriggerProps = PropsOf<typeof XhTimeFieldClearTrigger>
export type XhTimeFieldControlProps = PropsOf<typeof XhTimeFieldControl>
export type XhTimeFieldHiddenInputProps = PropsOf<typeof XhTimeFieldHiddenInput>
export type XhTimeFieldLabelProps = PropsOf<typeof XhTimeFieldLabel>
export type XhTimeFieldRootProps = PropsOf<typeof XhTimeFieldRoot>
export type XhTimeFieldSegmentProps = PropsOf<typeof XhTimeFieldSegment>
export type XhTimeFieldSegmentGroupProps = PropsOf<typeof XhTimeFieldSegmentGroup>
