/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ClipboardApi, ClipboardSchema, ClipboardTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { usePartRegistration } from '../../runtime/part-presence'
import { provideClipboard, useClipboardContext } from './context'
import { useClipboard } from './use-clipboard'

type ClipboardProps = ClipboardSchema['props']

/** 默认插槽的载荷：复制状态、当前要复制的文本，以及执行一次复制的句柄。 */
export type ClipboardRootSlotProps = Pick<ClipboardApi, 'status' | 'copied' | 'value' | 'copy'>

export const XhClipboardRoot = defineComponent({
  name: 'XhClipboardRoot',
  props: {
    // 属性缺席即没给要复制的文本，落回空串
    value: { type: String },
    timeout: { type: Number },
    disabled: { type: Boolean, default: undefined },
    variant: { type: String as PropType<ActionVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<ClipboardTranslations>> },
  },
  // status-change 携带 { status }；copy-error 携带 { error, value }
  emits: {
    'status-change': (_details: PayloadOf<ClipboardProps, 'onStatusChange'>) => true,
    'copy-error': (_details: PayloadOf<ClipboardProps, 'onCopyError'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ClipboardRootSlotProps) => VNode[]
  }>,
  // setup：先接上 fieldset 禁用，建机器并把状态与失败两路通知转成 emit，向后代提供上下文，最后返回渲染根容器的函数
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const ctx = useClipboard(withXhConfig('clipboard', props) as ClipboardProps, {
      onStatusChange: details => emit('status-change', details),
      onCopyError: details => emit('copy-error', details),
    })
    provideClipboard(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      status: ctx.api.value.status,
      copied: ctx.api.value.copied,
      value: ctx.api.value.value,
      copy: ctx.api.value.copy,
    }))
  },
})

export const XhClipboardLabel = defineComponent({
  name: 'XhClipboardLabel',
  // 标题：渲出时向根登记，输入与按钮的 aria-labelledby 才会指过来
  setup(_, { slots }) {
    const ctx = useClipboardContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 必须是原生 <label>，connect 把 for 写向 input
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhClipboardControl = defineComponent({
  name: 'XhClipboardControl',
  // 输入与按钮的外框
  setup(_, { slots }) {
    const ctx = useClipboardContext()
    return () => h('div', ctx.api.value.getControlProps(), slots.default?.())
  },
})

export const XhClipboardInput = defineComponent({
  name: 'XhClipboardInput',
  // 只读输入框
  setup() {
    const ctx = useClipboardContext()
    // 自己渲染 <input>，label 的 for 指向这个节点
    return () => h('input', ctx.api.value.getInputProps())
  },
})

export const XhClipboardCopyTrigger = defineComponent({
  name: 'XhClipboardCopyTrigger',
  // 复制钮
  setup(_, { slots }) {
    const ctx = useClipboardContext()
    // 原生 <button>，激活行为交给平台
    return () => h('button', ctx.api.value.getCopyTriggerProps(), slots.default?.())
  },
})

/** 复制成功的播报区：读屏可朗读，屏幕上不占位。未提供内容时朗读 announcement。 */
export const XhClipboardStatus = defineComponent({
  name: 'XhClipboardStatus',
  // 复制成功的播报区：未提供内容时朗读 announcement
  setup(_, { slots }) {
    const ctx = useClipboardContext()
    return () => h(
      'span',
      ctx.api.value.getStatusProps(),
      slots.default?.() ?? ctx.api.value.announcement,
    )
  },
})

export const XhClipboardIndicator = defineComponent({
  name: 'XhClipboardIndicator',
  props: {
    /** 该标记属于哪一侧：true = 复制成功后的对勾，false（默认）= 平时的复制图标。 */
    copied: Boolean,
  },
  // 复制 / 成功两侧的状态图标
  setup(props, { slots }) {
    const ctx = useClipboardContext()
    // 节点常挂并叠在同一格，切换时保持按钮宽度
    return () => h(
      'span',
      ctx.api.value.getIndicatorProps({ copied: props.copied }),
      slots.default?.(),
    )
  },
})

// 各组件接受的 props，与 React 同名
export type XhClipboardControlProps = PropsOf<typeof XhClipboardControl>
export type XhClipboardCopyTriggerProps = PropsOf<typeof XhClipboardCopyTrigger>
export type XhClipboardIndicatorProps = PropsOf<typeof XhClipboardIndicator>
export type XhClipboardInputProps = PropsOf<typeof XhClipboardInput>
export type XhClipboardLabelProps = PropsOf<typeof XhClipboardLabel>
export type XhClipboardRootProps = PropsOf<typeof XhClipboardRoot>
export type XhClipboardStatusProps = PropsOf<typeof XhClipboardStatus>
