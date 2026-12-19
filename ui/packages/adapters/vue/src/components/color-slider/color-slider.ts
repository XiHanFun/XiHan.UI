/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Size } from '@xihan-ui/core'
import type { ColorFormat } from '@xihan-ui/core/color'
import type { ColorChannel, ColorSliderApi, ColorSliderSchema, ColorSliderTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { useFormControlProps } from '../form/use-form-control'
import { provideColorSlider, useColorSliderContext } from './context'
import { useColorSlider } from './use-color-slider'

type ColorSliderProps = ColorSliderSchema['props']

export type ColorSliderRootSlotProps = Pick<
  ColorSliderApi,
  'value' | 'channel' | 'channelValue' | 'percent' | 'dragging' | 'setValue' | 'setChannelValue'
>

export const XhColorSliderRoot = defineComponent({
  name: 'XhColorSliderRoot',
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    /** 颜色值串；缺席即非受控。 */
    value: { type: String },
    defaultValue: { type: String },
    /** 调节的通道：hue / saturation / brightness / alpha / red / green / blue，默认 hue。 */
    channel: { type: String as PropType<ColorChannel> },
    /** 值串的写法：hex / rgba / hsla / oklch，默认 hex。 */
    format: { type: String as PropType<ColorFormat> },
    /** 值串是否带透明度；默认时调节透明度通道带、其余不带。 */
    alpha: { type: Boolean, default: undefined },
    orientation: { type: String as PropType<Orientation> },
    dir: { type: String as PropType<Direction> },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    size: { type: String as PropType<Size> },
    name: { type: String },
    translations: { type: Object as PropType<Partial<ColorSliderTranslations>> },
  },
  // value-change 携带 { value }，update:value 携带裸串；value-change-end 只在操作收尾时发一次
  emits: {
    'value-change': (_details: PayloadOf<ColorSliderProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<ColorSliderProps, 'onValueChange'>['value']) => true,
    'value-change-end': (_details: PayloadOf<ColorSliderProps, 'onValueChangeEnd'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ColorSliderRootSlotProps) => VNode[]
  }>,
  // 把机器回调转成 emit，建好颜色滑块并下发上下文；渲染时把当前颜色与通道数值交给默认插槽
  setup(props, { slots, emit }) {
    const notify: ColorSliderProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const notifyEnd: ColorSliderProps['onValueChangeEnd'] = (details) => {
      emit('value-change-end', details)
    }
    // withXhConfig 只能在 setup 期调，机器在运行期读这份代理
    useFieldsetDisabled()
    const configured = withXhConfig('color-slider', useFormControlProps(props) as ColorSliderProps)
    const ctx = useColorSlider(configured, { onValueChange: notify, onValueChangeEnd: notifyEnd })
    provideColorSlider(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      value: ctx.api.value.value,
      channel: ctx.api.value.channel,
      channelValue: ctx.api.value.channelValue,
      percent: ctx.api.value.percent,
      dragging: ctx.api.value.dragging,
      setValue: ctx.api.value.setValue,
      setChannelValue: ctx.api.value.setChannelValue,
    }))
  },
})

export const XhColorSliderLabel = defineComponent({
  name: 'XhColorSliderLabel',
  // 标题：渲出来才登记，可聚焦部件的 aria-labelledby 才会指向它
  setup(_, { slots }) {
    const ctx = useColorSliderContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhColorSliderControl = defineComponent({
  name: 'XhColorSliderControl',
  // 滑块的整条控件，指针按下由它接手
  setup(_, { slots }) {
    const ctx = useColorSliderContext()
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

export const XhColorSliderTrack = defineComponent({
  name: 'XhColorSliderTrack',
  // 轨道：节点交给内嵌滑杆
  setup(_, { slots }) {
    const ctx = useColorSliderContext()
    // 轨道节点交给内嵌滑杆，矩形在指针事件里现量
    return () => h('div', {
      ...ctx.api.value.getTrackProps(),
      ref: ctx.trackRef,
    }, slots.default?.())
  },
})

export const XhColorSliderThumb = defineComponent({
  name: 'XhColorSliderThumb',
  // 拇指：键盘与聚焦记账由内嵌滑杆给
  setup(_, { slots }) {
    const ctx = useColorSliderContext()
    return () => h('div', ctx.api.value.getThumbProps(), slots.default?.())
  },
})

export const XhColorSliderValueText = defineComponent({
  name: 'XhColorSliderValueText',
  // 值气泡
  setup(_, { slots }) {
    const ctx = useColorSliderContext()
    // 值气泡：没给内容就填本通道的当前数值
    return () => h(
      'span',
      ctx.api.value.getValueTextProps(),
      slots.default?.() ?? String(ctx.api.value.channelValue),
    )
  },
})

export const XhColorSliderHiddenInput = defineComponent({
  name: 'XhColorSliderHiddenInput',
  // 表单影子输入：颜色串随它提交
  setup() {
    const ctx = useColorSliderContext()
    return () => h('input', ctx.api.value.getHiddenInputProps())
  },
})

// 各组件接受的 props，与 React 同名
export type XhColorSliderControlProps = PropsOf<typeof XhColorSliderControl>
export type XhColorSliderHiddenInputProps = PropsOf<typeof XhColorSliderHiddenInput>
export type XhColorSliderLabelProps = PropsOf<typeof XhColorSliderLabel>
export type XhColorSliderRootProps = PropsOf<typeof XhColorSliderRoot>
export type XhColorSliderThumbProps = PropsOf<typeof XhColorSliderThumb>
export type XhColorSliderTrackProps = PropsOf<typeof XhColorSliderTrack>
export type XhColorSliderValueTextProps = PropsOf<typeof XhColorSliderValueText>
