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
      get open() {
        return props.open
      },
      get defaultOpen() {
        return props.defaultOpen
      },
      get autoDisclosure() {
        return props.autoDisclosure
      },
      get disabled() {
        return props.disabled
      },
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
    }
    const viewProps: ReasoningProps = {
      get streaming() {
        return props.streaming
      },
      get startTime() {
        return props.startTime
      },
      get endTime() {
        return props.endTime
      },
      get variant() {
        return configured.variant
      },
      get tone() {
        return configured.tone
      },
      get size() {
        return configured.size
      },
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
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('button', ctx.api.value.getTriggerProps(), slots.default?.())
  },
})

export const XhReasoningIcon = defineComponent({
  name: 'XhReasoningIcon',
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    // 状态图形位：跟着在不在想换色，对读屏隐藏
    return () => h('span', ctx.api.value.getIconProps(), slots.default?.())
  },
})

export const XhReasoningIndicator = defineComponent({
  name: 'XhReasoningIndicator',
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhReasoningLabel = defineComponent({
  name: 'XhReasoningLabel',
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
  setup(_, { slots }) {
    const ctx = useReasoningContext()
    return () => h('span', ctx.api.value.getDurationProps(), slots.default?.())
  },
})

export const XhReasoningContent = defineComponent({
  name: 'XhReasoningContent',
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
