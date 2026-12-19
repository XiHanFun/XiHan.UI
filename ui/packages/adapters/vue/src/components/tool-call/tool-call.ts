/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ToolCallApi, ToolCallPhase, ToolCallProps, ToolCallSchema, ToolCallTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { isToolCallRunning } from '@xihan-ui/headless'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideToolCall, useToolCallContext } from './context'
import { useToolCall } from './use-tool-call'

type MachineProps = ToolCallSchema['props']

/** 默认插槽的载荷：开合、阶段与是否运行中，一句可播报的状态文本，以及运行时长。 */
export type ToolCallRootSlotProps = Pick<ToolCallApi, 'open' | 'phase' | 'running' | 'disabled' | 'statusText' | 'durationMs' | 'setOpen'>

/** 工具调用根：把 props 分成机器属性与视图属性，建机器与连接并下发给后代，渲染根节点并经默认插槽交出状态与命令。 */
export const XhToolCallRoot = defineComponent({
  name: 'XhToolCallRoot',
  props: {
    phase: { type: String as PropType<ToolCallPhase> },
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
    translations: { type: Object as PropType<Partial<ToolCallTranslations>> },
  },
  emits: {
    'open-change': (_details: PayloadOf<MachineProps, 'onOpenChange'>) => true,
    'update:open': (_open: boolean) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ToolCallRootSlotProps) => VNode[]
  }>,
  // 依次：接字段集禁用 → 合并全局配置 → 组机器属性与视图属性 → 建上下文并下发 → 渲染根节点
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const configured = withXhConfig('tool-call', props)
    // 作者只写 phase，跑不跑由纯函数折出来交给机器
    // 机器属性用 getter 现读 props，宿主改了 props，机器下一次读取就拿到新值
    const machineProps: MachineProps = {
      // 阶段折算出的「是否在跑」
      get running() {
        return isToolCallRunning(props.phase ?? 'input-available')
      },
      // 受控的开合值
      get open() {
        return props.open
      },
      // 非受控的初始开合
      get defaultOpen() {
        return props.defaultOpen
      },
      // 是否允许随阶段自动展开 / 收起
      get autoDisclosure() {
        return props.autoDisclosure
      },
      // 整体禁用
      get disabled() {
        return props.disabled
      },
      onOpenChange: (details) => {
        emit('open-change', details)
        emit('update:open', details.open)
      },
    }
    // 视图属性同样用 getter 现读
    const viewProps: ToolCallProps = {
      // 当前阶段
      get phase() {
        return props.phase
      },
      // 开始时刻，由宿主给
      get startTime() {
        return props.startTime
      },
      // 结束时刻，由宿主给
      get endTime() {
        return props.endTime
      },
      // 外观形态（含全局配置的缺省）
      get variant() {
        return configured.variant
      },
      // 语气
      get tone() {
        return configured.tone
      },
      // 尺寸档
      get size() {
        return configured.size
      },
      // 文案覆盖
      get translations() {
        return configured.translations
      },
    }
    const ctx = useToolCall(machineProps, viewProps)
    provideToolCall(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      open: ctx.api.value.open,
      phase: ctx.api.value.phase,
      running: ctx.api.value.running,
      disabled: ctx.api.value.disabled,
      statusText: ctx.api.value.statusText,
      durationMs: ctx.api.value.durationMs,
      setOpen: ctx.api.value.setOpen,
    }))
  },
})

export const XhToolCallTrigger = defineComponent({
  name: 'XhToolCallTrigger',
  // 开关按钮，点击与按压由 connect 的处理器接管
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    return () => h('button', ctx.api.value.getTriggerProps(), slots.default?.())
  },
})

export const XhToolCallIndicator = defineComponent({
  name: 'XhToolCallIndicator',
  // 开合箭头，纯视觉
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    return () => h('span', ctx.api.value.getIndicatorProps(), slots.default?.())
  },
})

export const XhToolCallLabel = defineComponent({
  name: 'XhToolCallLabel',
  // 工具名
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    return () => h('span', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhToolCallSummary = defineComponent({
  name: 'XhToolCallSummary',
  // 参数摘要
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    // 一行参数摘要，收起时也看得见这次查的是什么
    return () => h('span', ctx.api.value.getSummaryProps(), slots.default?.())
  },
})

export const XhToolCallStatus = defineComponent({
  name: 'XhToolCallStatus',
  // 状态 chip
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    // 不给内容时念阶段对应的那一句
    return () => h(
      'span',
      ctx.api.value.getStatusProps(),
      slots.default?.() ?? ctx.api.value.statusText,
    )
  },
})

export const XhToolCallDuration = defineComponent({
  name: 'XhToolCallDuration',
  // 时长
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    // 时长文案由作者现场代入：模板串里的秒数是宿主的事，连接层不做插值
    return () => h('span', ctx.api.value.getDurationProps(), slots.default?.())
  },
})

export const XhToolCallApproval = defineComponent({
  name: 'XhToolCallApproval',
  // 审批区
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    // 常驻在开关与详情之间：审批闸门不该被折叠藏起来
    return () => h('div', ctx.api.value.getApprovalProps(), slots.default?.())
  },
})

export const XhToolCallContent = defineComponent({
  name: 'XhToolCallContent',
  // 详情区：收起跟着退场闸门走，并登记节点供闸门读取退场动画
  setup(_, { slots }) {
    const ctx = useToolCallContext()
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

export const XhToolCallInput = defineComponent({
  name: 'XhToolCallInput',
  // 入参区
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    return () => h('div', ctx.api.value.getInputProps(), slots.default?.())
  },
})

export const XhToolCallOutput = defineComponent({
  name: 'XhToolCallOutput',
  // 结果区
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    return () => h('div', ctx.api.value.getOutputProps(), slots.default?.())
  },
})

export const XhToolCallError = defineComponent({
  name: 'XhToolCallError',
  // 错误区
  setup(_, { slots }) {
    const ctx = useToolCallContext()
    // 流被中止时未拿到结果的调用会被收尾成出错但拿不到原因，这一格要容忍空内容
    return () => h('div', ctx.api.value.getErrorProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhToolCallApprovalProps = PropsOf<typeof XhToolCallApproval>
export type XhToolCallContentProps = PropsOf<typeof XhToolCallContent>
export type XhToolCallDurationProps = PropsOf<typeof XhToolCallDuration>
export type XhToolCallErrorProps = PropsOf<typeof XhToolCallError>
export type XhToolCallIndicatorProps = PropsOf<typeof XhToolCallIndicator>
export type XhToolCallInputProps = PropsOf<typeof XhToolCallInput>
export type XhToolCallLabelProps = PropsOf<typeof XhToolCallLabel>
export type XhToolCallOutputProps = PropsOf<typeof XhToolCallOutput>
export type XhToolCallRootProps = PropsOf<typeof XhToolCallRoot>
export type XhToolCallStatusProps = PropsOf<typeof XhToolCallStatus>
export type XhToolCallSummaryProps = PropsOf<typeof XhToolCallSummary>
export type XhToolCallTriggerProps = PropsOf<typeof XhToolCallTrigger>
