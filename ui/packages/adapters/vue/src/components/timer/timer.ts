/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { TimerApi, TimerLive, TimerSchema, TimerTranslations, TimerUnit } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { slotPaints } from '../../runtime/slot-content'
import { provideTimer, useTimerContext } from './context'
import { useTimer } from './use-timer'

type TimerProps = TimerSchema['props']

/** 默认插槽的载荷：当前状态与显示值、拆开的每一段，以及起停归零四个动作。 */
export type TimerRootSlotProps = Pick<
  TimerApi,
  'phase' | 'value' | 'text' | 'elapsed' | 'running' | 'paused' | 'completed' | 'countdown' | 'controlled'
  | 'segments' | 'segmentText' | 'controlAction' | 'controlLabel'
  | 'start' | 'pause' | 'resume' | 'reset'
>

/** 未写默认插槽时铺设的段：时、分、秒。需要天或毫秒时自行写部件。 */
const DEFAULT_UNITS: readonly TimerUnit[] = ['hours', 'minutes', 'seconds']

export const XhTimerRoot = defineComponent({
  name: 'XhTimerRoot',
  // 缺省值由机器与 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    startValue: { type: Number },
    targetValue: { type: Number },
    countdown: { type: Boolean, default: undefined },
    value: { type: Number },
    active: { type: Boolean, default: undefined },
    autoStart: { type: Boolean, default: undefined },
    interval: { type: Number },
    format: { type: String },
    precision: { type: Number },
    live: { type: String as PropType<TimerLive> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<TimerTranslations>> },
  },
  // tick 携带 { value, elapsed }；complete 同形，只在到点那一刻发一次
  emits: {
    tick: (_details: PayloadOf<TimerProps, 'onTick'>) => true,
    complete: (_details: PayloadOf<TimerProps, 'onComplete'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: TimerRootSlotProps) => VNode[]
  }>,
  // 建出机器并下发上下文；每次渲染把运行状态交给默认插槽，插槽为空时退回默认的时分秒
  setup(props, { slots, emit }) {
    const ctx = useTimer(withXhConfig('timer', props) as TimerProps, {
      onTick: details => emit('tick', details),
      onComplete: details => emit('complete', details),
    })
    provideTimer(ctx)

    return () => {
      const api = ctx.api.value
      const content = slots.default?.({
        phase: api.phase,
        value: api.value,
        text: api.text,
        controlled: api.controlled,
        elapsed: api.elapsed,
        running: api.running,
        paused: api.paused,
        completed: api.completed,
        countdown: api.countdown,
        segments: api.segments,
        segmentText: api.segmentText,
        controlAction: api.controlAction,
        controlLabel: api.controlLabel,
        start: api.start,
        pause: api.pause,
        resume: api.resume,
        reset: api.reset,
      })
      return h(
        'div',
        api.getRootProps(),
        // 插槽为空（含 v-if 落空只剩注释节点）时退回组件自己铺的时分秒
        slotPaints(content) ? content : [renderDefaultTree()],
      )
    }
  },
})

export const XhTimerDisplay = defineComponent({
  name: 'XhTimerDisplay',
  // 时间区：role=timer，包住各段数字
  setup(_, { slots }) {
    const ctx = useTimerContext()
    return () => h('div', ctx.api.value.getDisplayProps(), slots.default?.())
  },
})

export const XhTimerItem = defineComponent({
  name: 'XhTimerItem',
  props: {
    unit: { type: String as PropType<TimerUnit>, required: true },
  },
  // 一段数字：单位由 unit 声明，数字由组件写
  setup(props) {
    const ctx = useTimerContext()
    return () => {
      const api = ctx.api.value
      // 这一段的数字恒由组件写，作者只声明它是哪一段：写在条目里的内容留不住，
      // 下一拍就会被新的数字盖掉，Web Components 侧也是元素接管这段文本
      return h(
        'span',
        api.getItemProps({ unit: props.unit }),
        api.segmentText(props.unit),
      )
    }
  },
})

export const XhTimerSeparator = defineComponent({
  name: 'XhTimerSeparator',
  // 段与段之间的分隔记号
  setup(_, { slots }) {
    const ctx = useTimerContext()
    return () => {
      const content = slots.default?.()
      // 缺省是冒号，换成别的记号写进插槽即可
      return h(
        'span',
        ctx.api.value.getSeparatorProps(),
        slotPaints(content) ? content : ':',
      )
    }
  },
})

export const XhTimerControl = defineComponent({
  name: 'XhTimerControl',
  // 起停钮：点击由 connect 按当前状态派对应事件
  setup(_, { slots }) {
    const ctx = useTimerContext()
    return () => {
      const api = ctx.api.value
      const content = slots.default?.()
      // 用原生 button，激活交给平台；没写内容时把当前动作的名字写上去
      return h(
        'button',
        api.getControlProps(),
        slotPaints(content) ? content : api.controlLabel,
      )
    }
  },
})

/**
 * 未写默认插槽时铺设的整套结构：一个时间区，其中是时、分、秒三段与两个冒号。
 * 与手写部件产出的 DOM 完全一致，需要修改结构时写默认插槽，行为不变。
 */
function renderDefaultTree(): VNode {
  const children: VNode[] = []
  // 按时、分、秒的次序铺出各段
  for (const [index, unit] of DEFAULT_UNITS.entries()) {
    // 第一个单位前面不加分隔符，其余的前面各补一个
    if (index > 0)
      children.push(h(XhTimerSeparator, { key: `separator-${unit}` }))
    children.push(h(XhTimerItem, { key: unit, unit }))
  }
  return h(XhTimerDisplay, null, () => children)
}

// 各组件接受的 props，与 React 同名
export type XhTimerControlProps = PropsOf<typeof XhTimerControl>
export type XhTimerDisplayProps = PropsOf<typeof XhTimerDisplay>
export type XhTimerItemProps = PropsOf<typeof XhTimerItem>
export type XhTimerRootProps = PropsOf<typeof XhTimerRoot>
export type XhTimerSeparatorProps = PropsOf<typeof XhTimerSeparator>
