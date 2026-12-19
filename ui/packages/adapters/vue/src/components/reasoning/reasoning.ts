/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ReasoningApi, ReasoningProps, ReasoningTranslations, ToolCallSchema } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideReasoning, useReasoningContext } from './context'
import { useReasoning } from './use-reasoning'

type MachineProps = ToolCallSchema['props']

/** 默认插槽的载荷：开合、是否仍在思考、思考时长，以及当前应显示的状态文案。 */
export type ReasoningRootSlotProps = Pick<ReasoningApi, 'open' | 'streaming' | 'disabled' | 'durationMs' | 'statusText' | 'setOpen'>

export const XhReasoningRoot = defineComponent({
  name: 'XhReasoningRoot',
  props: {
    streaming: Boolean,
    startTime: { type: Number },
    endTime: { type: Number },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: undefined },
    // 用 undefined 而非裸 Boolean，缺省值由机器给出
    autoDisclosure: { type: Boolean, default: undefined },
    disabled: Boolean,
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<ReasoningTranslations>> },
  },
  emits: {
    'open-change': (_details: PayloadOf<MachineProps, 'onOpenChange'>) => true,
    'update:open': (_open: boolean) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ReasoningRootSlotProps) => VNode[]
  }>,
  // 按序：同步 fieldset 禁用 → 并入全局配置 → 拼机器属性与视图属性（getter，保持响应式）→ 建上下文并下发 → 返回渲染函数
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const configured = withXhConfig('reasoning', props)
    const machineProps: MachineProps = {
      // 思考中每秒走一次表，已用时据此跟着走
      clock: true,
      // 还在写就是还在跑，自动开合据此走
      get running() {
        return props.streaming
      },
      // 受控的开合状态；不传则由机器自己管
      get open() {
        return props.open
      },
      // 非受控时的初始开合
      get defaultOpen() {
        return props.defaultOpen
      },
      // 想完后是否自动收起、思考时自动展开；未给由机器定缺省
      get autoDisclosure() {
        return props.autoDisclosure
      },
      // 禁用后开关不响应，内容区仍可读
      get disabled() {
        return props.disabled
      },
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
    }
    const viewProps: ReasoningProps = {
      // 是否还在输出：决定状态文案与图标的动效
      get streaming() {
        return props.streaming
      },
      // 开始思考的时刻（毫秒时间戳），用来算已用时
      get startTime() {
        return props.startTime
      },
      // 结束思考的时刻；缺席时算不出总用时
      get endTime() {
        return props.endTime
      },
      // 外观三项取并入全局配置后的值
      get variant() {
        return configured.variant
      },
      // 展示用属性同样用 getter，随 props 与全局配置变化
      get tone() {
        return configured.tone
      },
      // 想完与否由 streaming 决定，用时靠两个时刻相减
      get size() {
        return configured.size
      },
      // 文案取并入全局配置后的值
      get translations() {
        return configured.translations
      },
    }
    const ctx = useReasoning(machineProps, viewProps)
    provideReasoning(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      open: ctx.api.value.open,
      streaming: ctx.api.value.streaming,
      disabled: ctx.api.value.disabled,
      durationMs: ctx.api.value.durationMs,
      statusText: ctx.api.value.statusText,
      setOpen: ctx.api.value.setOpen,
    }))
  },
})

export const XhReasoningTrigger = defineComponent({
  name: 'XhReasoningTrigger',
  // 渲染开关按钮
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('button', ctx.api.value.getTriggerProps(), slots.default?.())
  },
})

export const XhReasoningIcon = defineComponent({
  name: 'XhReasoningIcon',
  // 渲染状态图形位
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    // 状态图形位：跟着在不在想换色，对读屏隐藏
    return () => h('span', ctx.api.value.getIconProps(), slots.default?.())
  },
})

export const XhReasoningIndicator = defineComponent({
  name: 'XhReasoningIndicator',
  // 渲染开合箭头
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhReasoningLabel = defineComponent({
  name: 'XhReasoningLabel',
  // 渲染状态文案
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    // 不给内容时显示当前状态那一句
    return () => h(
      'span',
      ctx.api.value.getLabelProps(),
      slots.default?.() ?? ctx.api.value.statusText,
    )
  },
})

export const XhReasoningDuration = defineComponent({
  name: 'XhReasoningDuration',
  // 渲染用时文字
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('span', ctx.api.value.getDurationProps(), slots.default?.())
  },
})

export const XhReasoningContent = defineComponent({
  name: 'XhReasoningContent',
  // 渲染折叠内容区，收起交给退场闸门
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
      // [hidden]{display:none!important}（Tailwind preflight）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
      hidden: !ctx.visible.value || undefined,
      style: ctx.visible.value ? undefined : { display: 'none' },
      ref: (el: unknown) => { ctx.contentRef.value = el as HTMLElement },
    }, slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhReasoningContentProps = PropsOf<typeof XhReasoningContent>
export type XhReasoningDurationProps = PropsOf<typeof XhReasoningDuration>
export type XhReasoningIconProps = PropsOf<typeof XhReasoningIcon>
export type XhReasoningIndicatorProps = PropsOf<typeof XhReasoningIndicator>
export type XhReasoningLabelProps = PropsOf<typeof XhReasoningLabel>
export type XhReasoningRootProps = PropsOf<typeof XhReasoningRoot>
export type XhReasoningTriggerProps = PropsOf<typeof XhReasoningTrigger>
