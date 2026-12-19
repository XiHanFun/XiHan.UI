/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Tone } from '@xihan-ui/core'
import type { LoadingBarApi, LoadingBarSchema, LoadingBarTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideLoadingBar, useLoadingBarContext } from './context'
import { useLoadingBar } from './use-loading-bar'

type LoadingBarProps = LoadingBarSchema['props']

/** 默认插槽的载荷：进度条的阶段、进度值、是否显示与是否不确定进度。 */
export type LoadingBarRootSlotProps = Pick<LoadingBarApi, 'phase' | 'value' | 'visible' | 'indeterminate'>

export const XhLoadingBarRoot = defineComponent({
  name: 'XhLoadingBarRoot',
  // 缺省值由机器与 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    value: { type: Number },
    defaultValue: { type: Number },
    loading: { type: Boolean, default: undefined },
    height: { type: [String, Number] as PropType<string | number> },
    tone: { type: String as PropType<Tone> },
    trickle: { type: Boolean, default: undefined },
    trickleSpeed: { type: Number },
    startValue: { type: Number },
    fadeDuration: { type: Number },
    translations: { type: Object as PropType<Partial<LoadingBarTranslations>> },
  },
  // value-change 携带 { value }，update:value 携带裸数值
  emits: {
    'value-change': (_details: PayloadOf<LoadingBarProps, 'onValueChange'>) => true,
    'update:value': (_value: PayloadOf<LoadingBarProps, 'onValueChange'>['value']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: LoadingBarRootSlotProps) => VNode[]
  }>,
  // 依次：把进度变化转成两种事件、合并全局配置、建状态机并连接、提供上下文，渲染根 div 并把状态交给默认插槽
  setup(props, { slots, emit }) {
    const notify: LoadingBarProps['onValueChange'] = (details) => {
      emit('value-change', details)
      emit('update:value', details.value)
    }
    const ctx = useLoadingBar(withXhConfig('loading-bar', props) as LoadingBarProps, notify)
    provideLoadingBar(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      phase: ctx.api.value.phase,
      value: ctx.api.value.value,
      visible: ctx.api.value.visible,
      indeterminate: ctx.api.value.indeterminate,
    }))
  },
})

export const XhLoadingBarTrack = defineComponent({
  name: 'XhLoadingBarTrack',
  // 取加载条上下文，渲染轨道
  setup(_, { slots }) {
    const ctx = useLoadingBarContext()
    return () => h('div', ctx.api.value.getTrackProps(), slots.default?.())
  },
})

export const XhLoadingBarRange = defineComponent({
  name: 'XhLoadingBarRange',
  // 取加载条上下文，渲染进度条
  setup(_, { slots }) {
    const ctx = useLoadingBarContext()
    // 宽度由 connect 写进内联样式
    return () => h('div', ctx.api.value.getRangeProps(), slots.default?.())
  },
})

export const XhLoadingBarPeg = defineComponent({
  name: 'XhLoadingBarPeg',
  // 取加载条上下文，渲染末端光斑
  setup(_, { slots }) {
    const ctx = useLoadingBarContext()
    return () => h('div', ctx.api.value.getPegProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhLoadingBarPegProps = PropsOf<typeof XhLoadingBarPeg>
export type XhLoadingBarRangeProps = PropsOf<typeof XhLoadingBarRange>
export type XhLoadingBarRootProps = PropsOf<typeof XhLoadingBarRoot>
export type XhLoadingBarTrackProps = PropsOf<typeof XhLoadingBarTrack>
