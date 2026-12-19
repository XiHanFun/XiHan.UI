/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, Service } from '@xihan-ui/core'
import type { ColorChannel, ColorHsva } from '../shared/color'
import type { SliderSchema } from '../slider'
import type { ColorSliderSchema } from './color-slider.types'
import { resetDeclaredValue, setup } from '@xihan-ui/core'
import {
  COLOR_FALLBACK,
  colorChannelRange,
  colorChannelValue,
  colorCss,
  colorHsvaToRgba,
  colorHueCss,
  colorParse,
  colorResolveFormat,
  colorResolveHsva,
  colorRgbaToHsva,
  colorToChannel,
  colorToString,
  colorWithChannel,
} from '../shared/color'

const { createMachine } = setup<ColorSliderSchema>()

type MachineParams = Params<ColorSliderSchema>

/** 透明度那一路默认带透明度，其余通道默认不带；显式给了 alpha 以它为准。 */
export function colorSliderAlpha(props: Pick<ColorSliderSchema['props'], 'alpha' | 'channel'>): boolean {
  return props.alpha ?? colorToChannel(props.channel) === 'alpha'
}

/** 当前工作色：宿主受控给了就用它，否则值串加上锚。灰度处的色相由锚保住，详见 colorResolveHsva。 */
function currentHsva(params: MachineParams): ColorHsva {
  return params.prop('hsva') ?? colorResolveHsva(params.context.get('value'), params.context.get('anchor'))
}

/**
 * 落一个新的工作色。锚与值一起写。
 *
 * 受控时 context.set('value') 只发回调不落内部值，锚与当前值对不上，connect 退回按当前值反解。
 * 格式写错时不落值：静默换成 hex 会让宿主收到一种它没要过的写法。
 */
function applyHsva(params: MachineParams, next: ColorHsva): void {
  const { context, prop } = params
  const format = colorResolveFormat(prop('format') as string | undefined)
  // 格式写错不落值
  if (!format)
    return
  const alpha = colorSliderAlpha({ alpha: prop('alpha'), channel: prop('channel') })
  const hsva: ColorHsva = alpha ? next : { ...next, a: 1 }
  const value = colorToString(colorHsvaToRgba(hsva), format, alpha)
  context.set('anchor', { value, hsva })
  // 串没变（灰度处推色相、全透明处推分量）cell 不会通知，但工作色变了，宿主要靠回调里的 hsva 才跟得上
  if (value === context.get('value')) {
    prop('onValueChange')?.({ value, hsva })
    return
  }
  context.set('value', value)
}

/**
 * 轨道上从 min 到 max 该画成什么：按当前颜色算，其余分量保持不动，只让本通道从头走到尾。
 * 方向由调用方给（水平按文字方向，竖直恒向上）。透明度那一路从全透明走到实色，棋盘格由皮肤垫在底下。
 */
export function colorSliderTrackGradient(hsva: ColorHsva, channel: ColorChannel, direction: 'right' | 'left' | 'top'): string {
  const stops = colorSliderTrackStops(hsva, channel)
  return `linear-gradient(to ${direction}, ${stops.join(', ')})`
}

/** 渐变的色标：色相走满七段等分角度，其余通道两端各一色。 */
export function colorSliderTrackStops(hsva: ColorHsva, channel: ColorChannel): string[] {
  // 色相走满一圈，取七个色标
  if (channel === 'hue')
    return [0, 60, 120, 180, 240, 300, 360].map(colorHueCss)
  const range = colorChannelRange(channel)
  const at = (value: number): string => {
    const rgba = colorHsvaToRgba(colorWithChannel(hsva, channel, value))
    // 透明度以外的通道把 alpha 归 1：轨道画的是这一路的走向，不该跟着当前透明度一起淡
    return colorCss(channel === 'alpha' ? rgba : { ...rgba, a: 1 })
  }
  return [at(range.min), at(range.max)]
}

/**
 * 喂给内嵌滑杆的 props：区间、步长与当下的值都受控于颜色滑块，推动经回调送回来。
 * 只读只是改不动，Tab 位照留；禁用整条不可用。
 */
export function colorSliderSliderProps(service: Service<ColorSliderSchema>): SliderSchema['props'] {
  const { prop, context, send } = service
  const channel = colorToChannel(prop('channel'))
  const range = colorChannelRange(channel)
  const hsva = prop('hsva') ?? colorResolveHsva(context.get('value'), context.get('anchor'))
  return {
    value: [Math.round(colorChannelValue(hsva, channel))],
    min: range.min,
    max: range.max,
    step: range.step,
    largeStep: range.largeStep,
    orientation: prop('orientation') ?? 'horizontal',
    dir: prop('dir'),
    disabled: !!prop('disabled'),
    readOnly: !!prop('readOnly'),
    invalid: !!prop('invalid'),
    size: prop('size'),
    // 滑杆推来新值：是有限数字才转成通道设值
    onValueChange: ({ value }) => {
      const next = value[0]
      // 不是有限数字：忽略
      if (Number.isFinite(next))
        send({ type: 'CHANNEL.SET', value: next! })
    },
    onValueChangeEnd: () => send({ type: 'CHANGE.END' }),
  }
}

// 值走 cell 原生受控（value 给定即受控）；拖动、键盘与几何都住在内嵌滑杆里，
// 这台机器只管「颜色串 ↔ 本通道数值」这一件事。
export const colorSliderMachine = createMachine({
  name: 'color-slider',
  context: ({ prop, cell }) => {
    // 锚先建：值变化的回调要带上这一下产出的工作色，锚在 applyHsva 里先于值写入
    const anchor = cell<ColorSliderSchema['context']['anchor']>(() => ({ defaultValue: null }))
    return {
      value: cell<string>(() => ({
        value: prop('value'),
        defaultValue: prop('defaultValue') ?? COLOR_FALLBACK,
        onChange: value => prop('onValueChange')?.({ value, hsva: colorResolveHsva(value, anchor.get()) }),
      })),
      anchor,
    }
  },
  refs: () => ({}),
  initialState: () => 'idle',
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { guard: 'canInteract', actions: ['setValue'] },
    'CHANNEL.SET': { guard: 'canInteract', actions: ['setChannel'] },
    'CHANGE.END': { actions: ['invokeChangeEnd'] },
  },
  states: {
    idle: {},
  },
  implementations: {
    guards: {
      canInteract: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    actions: {
      /** 表单重置：值回到默认，非受控时锚一并重置。 */
      resetToDefault: (params) => {
        // 非受控才重置锚；受控时锚由外部给的值反解
        if (params.prop('value') === undefined)
          params.context.reset('anchor')
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
      },

      // 解析不出的串原地不动：滑块没有错误通道，串的合法性由喂它的一方负责
      setValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.SET')
          return
        const rgba = colorParse(e.value)
        // 解析不出：原地不动
        if (!rgba)
          return
        applyHsva(params, colorRgbaToHsva(rgba, currentHsva(params).h))
      },

      /** 按通道设值：把工作色的本通道改成目标数值。 */
      setChannel: (params) => {
        const e = params.event.current()
        if (e.type !== 'CHANNEL.SET')
          return
        const channel = colorToChannel(params.prop('channel'))
        applyHsva(params, colorWithChannel(currentHsva(params), channel, e.value))
      },

      invokeChangeEnd: (params) => {
        params.prop('onValueChangeEnd')?.({ value: params.context.get('value'), hsva: currentHsva(params) })
      },
    },
  },
})
