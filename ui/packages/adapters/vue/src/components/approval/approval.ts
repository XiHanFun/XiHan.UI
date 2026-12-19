/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ApprovalApi, ApprovalSchema, ApprovalScope, ApprovalStatus, ApprovalTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { provideApproval, useApprovalContext } from './context'
import { useApproval } from './use-approval'

type Props = ApprovalSchema['props']

/** 默认插槽的载荷：判定状态、是否可批准，以及三个动作入口。 */
export type ApprovalRootSlotProps = Pick<
  ApprovalApi,
  'status' | 'settled' | 'loading' | 'grantedScopes' | 'note' | 'canApprove' | 'announcement' | 'approve' | 'deny' | 'setGrantedScopes' | 'setNote'
>

/** 逐项插槽的载荷。 */
export interface ApprovalScopeSlotProps {
  scope: ApprovalScope
  granted: boolean
}

export const XhApprovalRoot = defineComponent({
  name: 'XhApprovalRoot',
  props: {
    requestId: { type: String },
    status: { type: String as PropType<ApprovalStatus> },
    defaultStatus: { type: String as PropType<ApprovalStatus> },
    timeout: { type: Number },
    scopes: { type: Array as PropType<readonly ApprovalScope[]> },
    grantedScopes: { type: Array as PropType<readonly string[]> },
    defaultGrantedScopes: { type: Array as PropType<readonly string[]> },
    note: { type: String },
    defaultNote: { type: String },
    loading: Boolean,
    // 用 undefined 而非裸 Boolean，缺省值由机器与 connect 给出
    denyOnEscape: { type: Boolean, default: undefined },
    denyOnUnmount: { type: Boolean, default: undefined },
    requireReason: Boolean,
    live: { type: String as PropType<'polite' | 'assertive'> },
    variant: { type: String as PropType<ControlVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<ApprovalTranslations>> },
  },
  emits: {
    'decision': (_details: PayloadOf<Props, 'onDecision'>) => true,
    'granted-scopes-change': (_details: PayloadOf<Props, 'onGrantedScopesChange'>) => true,
    'update:grantedScopes': (_value: string[]) => true,
    'note-change': (_details: PayloadOf<Props, 'onNoteChange'>) => true,
    'update:note': (_value: string) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: ApprovalRootSlotProps) => VNode[]
  }>,
  // 把三类通知接到 emit（勾选与备注各多发一条 update:*）；合并全局配置后起机器并提供上下文；
  // 默认插槽拿到状态、勾选、备注与 approve / deny 等操作
  setup(props, { slots, emit }) {
    const ctx = useApproval(withXhConfig('approval', props) as Props, {
      onDecision: details => emit('decision', details),
      onGrantedScopesChange: (details) => {
        emit('granted-scopes-change', details)
        emit('update:grantedScopes', details.value)
      },
      onNoteChange: (details) => {
        emit('note-change', details)
        emit('update:note', details.value)
      },
    })
    provideApproval(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      status: ctx.api.value.status,
      settled: ctx.api.value.settled,
      loading: ctx.api.value.loading,
      grantedScopes: ctx.api.value.grantedScopes,
      note: ctx.api.value.note,
      canApprove: ctx.api.value.canApprove,
      announcement: ctx.api.value.announcement,
      approve: ctx.api.value.approve,
      deny: ctx.api.value.deny,
      setGrantedScopes: ctx.api.value.setGrantedScopes,
      setNote: ctx.api.value.setNote,
    }))
  },
})

/** 待决时的呼吸点：放在标题旁，判过即收。 */
export const XhApprovalPendingIndicator = defineComponent({
  name: 'XhApprovalPendingIndicator',
  // 待决呼吸点
  setup() {
    const ctx = useApprovalContext()
    return () => h('span', ctx.api.value.getPendingIndicatorProps())
  },
})

export const XhApprovalTitle = defineComponent({
  name: 'XhApprovalTitle',
  // 标题：挂载时向根登记在场
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    return () => h('h3', ctx.api.value.getTitleProps(), slots.default?.())
  },
})

export const XhApprovalDescription = defineComponent({
  name: 'XhApprovalDescription',
  // 说明：读得出文字才向根登记在场
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    // 读不出一句话的说明不进描述链
    const el = useDescriptionPart(ctx.presence)
    return () => h('p', { ...ctx.api.value.getDescriptionProps(), ref: el }, slots.default?.())
  },
})

export const XhApprovalLiveRegion = defineComponent({
  name: 'XhApprovalLiveRegion',
  // 判定结果的读屏播报区
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    // 不给内容时念状态对应的那一句
    return () => h(
      'div',
      ctx.api.value.getLiveRegionProps(),
      slots.default?.() ?? ctx.api.value.announcement,
    )
  },
})

export const XhApprovalGroup = defineComponent({
  name: 'XhApprovalGroup',
  // 授权项分组容器
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    return () => h('div', ctx.api.value.getGroupProps(), slots.default?.())
  },
})

export const XhApprovalItem = defineComponent({
  name: 'XhApprovalItem',
  props: {
    scopeValue: { type: String, required: true },
    scopeLabel: { type: String },
    scopeRequired: { type: Boolean, default: undefined },
    scopeDisabled: { type: Boolean, default: undefined },
  },
  slots: Object as SlotsType<{
    default?: (props: ApprovalScopeSlotProps) => VNode[]
  }>,
  // 授权项：以 scopeValue 等属性组成 scope，作为整行属性与插槽载荷
  setup(props, { slots }) {
    const ctx = useApprovalContext()
    const scope = (): ApprovalScope => ({
      value: props.scopeValue,
      label: props.scopeLabel,
      required: props.scopeRequired,
      disabled: props.scopeDisabled,
    })
    return () => h(
      'div',
      ctx.api.value.getItemProps(scope()),
      slots.default?.({ scope: scope(), granted: ctx.api.value.isScopeGranted(props.scopeValue) }),
    )
  },
})

export const XhApprovalItemIndicator = defineComponent({
  name: 'XhApprovalItemIndicator',
  props: {
    scopeValue: { type: String, required: true },
  },
  // 授权项的勾选图标：按 scopeValue 取状态
  setup(props, { slots }) {
    const ctx = useApprovalContext()
    return () => h(
      'span',
      ctx.api.value.getItemIndicatorProps({ value: props.scopeValue }),
      slots.default?.(),
    )
  },
})

export const XhApprovalItemText = defineComponent({
  name: 'XhApprovalItemText',
  props: {
    scopeValue: { type: String, required: true },
  },
  // 授权项的文字
  setup(props, { slots }) {
    const ctx = useApprovalContext()
    // 排在勾选项之内，文本自然构成它的可及名
    return () => h(
      'span',
      ctx.api.value.getItemTextProps({ value: props.scopeValue }),
      slots.default?.(),
    )
  },
})

export const XhApprovalNote = defineComponent({
  name: 'XhApprovalNote',
  // 备注输入格
  setup() {
    const ctx = useApprovalContext()
    // 自闭合的输入格，内容由 value 给，不收插槽
    return () => h('input', ctx.api.value.getNoteProps())
  },
})

export const XhApprovalTimer = defineComponent({
  name: 'XhApprovalTimer',
  // 倒计时显示格
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    // 对读屏隐藏：逐秒变化的数字进活区会不停打断
    return () => h('div', ctx.api.value.getTimerProps(), slots.default?.())
  },
})

export const XhApprovalResult = defineComponent({
  name: 'XhApprovalResult',
  // 判定结果格
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    // 判定落定后才露出；文字由播报区念，这一格对读屏隐藏
    return () => h('div', ctx.api.value.getResultProps(), slots.default?.())
  },
})

export const XhApprovalFooter = defineComponent({
  name: 'XhApprovalFooter',
  // 底栏：排布批准与拒绝两颗按钮
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    return () => h('div', ctx.api.value.getFooterProps(), slots.default?.())
  },
})

export const XhApprovalApproveTrigger = defineComponent({
  name: 'XhApprovalApproveTrigger',
  // 批准按钮
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    return () => h('button', ctx.api.value.getApproveTriggerProps(), slots.default?.())
  },
})

export const XhApprovalDenyTrigger = defineComponent({
  name: 'XhApprovalDenyTrigger',
  // 拒绝按钮
  setup(_, { slots }) {
    const ctx = useApprovalContext()
    return () => h('button', ctx.api.value.getDenyTriggerProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhApprovalApproveTriggerProps = PropsOf<typeof XhApprovalApproveTrigger>
export type XhApprovalDenyTriggerProps = PropsOf<typeof XhApprovalDenyTrigger>
export type XhApprovalDescriptionProps = PropsOf<typeof XhApprovalDescription>
export type XhApprovalFooterProps = PropsOf<typeof XhApprovalFooter>
export type XhApprovalGroupProps = PropsOf<typeof XhApprovalGroup>
export type XhApprovalItemProps = PropsOf<typeof XhApprovalItem>
export type XhApprovalItemIndicatorProps = PropsOf<typeof XhApprovalItemIndicator>
export type XhApprovalItemTextProps = PropsOf<typeof XhApprovalItemText>
export type XhApprovalLiveRegionProps = PropsOf<typeof XhApprovalLiveRegion>
export type XhApprovalNoteProps = PropsOf<typeof XhApprovalNote>
export type XhApprovalPendingIndicatorProps = PropsOf<typeof XhApprovalPendingIndicator>
export type XhApprovalResultProps = PropsOf<typeof XhApprovalResult>
export type XhApprovalRootProps = PropsOf<typeof XhApprovalRoot>
export type XhApprovalTimerProps = PropsOf<typeof XhApprovalTimer>
export type XhApprovalTitleProps = PropsOf<typeof XhApprovalTitle>
