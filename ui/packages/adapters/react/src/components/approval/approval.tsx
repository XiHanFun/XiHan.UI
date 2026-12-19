/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Size, Tone } from '@xihan-ui/core'
import type { ApprovalApi, ApprovalSchema, ApprovalScope, ApprovalStatus, ApprovalTranslations } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { useMemo } from 'react'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderSlot } from '../../runtime/slot-content'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { ApprovalProvider, useApprovalContext } from './context'
import { useApproval } from './use-approval'

type Props = ApprovalSchema['props']

/** 函数式 children 的载荷：判定状态、是否可批准，以及三个动作入口。 */
export type ApprovalRootSlotProps = Pick<
  ApprovalApi,
  'status' | 'settled' | 'loading' | 'grantedScopes' | 'note' | 'canApprove' | 'announcement' | 'approve' | 'deny' | 'setGrantedScopes' | 'setNote'
>

/** 逐项 children 的载荷。 */
export interface ApprovalScopeSlotProps {
  scope: ApprovalScope
  granted: boolean
}

export interface XhApprovalRootProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 本轮请求的身份。变化即重新进入待决，并按新时长重新计时。 */
  requestId?: string
  /** 给定即受控。 */
  status?: ApprovalStatus
  defaultStatus?: ApprovalStatus
  /** 多长时间无人应答即按拒绝收口；默认不提供默认值。 */
  timeout?: number
  scopes?: readonly ApprovalScope[]
  grantedScopes?: readonly string[]
  defaultGrantedScopes?: readonly string[]
  /** 附在判定上的一句自由文本，给定即受控。 */
  note?: string
  defaultNote?: string
  /** 判定在途：只阻止重复批准，不阻止拒绝。 */
  loading?: boolean
  /** Escape 判为拒绝，默认开启。 */
  denyOnEscape?: boolean
  /** 卸载时若仍待决则按拒绝派发一次，默认关闭。 */
  denyOnUnmount?: boolean
  /** 用户拒绝时必须写明理由：备注空着时按拒绝或 Escape 只把焦点带到备注框。超时、卸载与 deny() 不受限。 */
  requireReason?: boolean
  /** 播报档位，默认 polite。 */
  live?: 'polite' | 'assertive'
  /** 形态：outline 描边、subtle 底色分区、ghost 无壳内联。 */
  variant?: ControlVariant
  tone?: Tone
  size?: Size
  translations?: Partial<ApprovalTranslations>
  onDecision?: Props['onDecision']
  onGrantedScopesChange?: Props['onGrantedScopesChange']
  onNoteChange?: Props['onNoteChange']
  children?: SlotChildren<ApprovalRootSlotProps>
}

/** 审批根：合并全局配置后起机器，把根属性合到根节点；children 可写成函数，拿到状态、勾选、备注与 approve / deny 等操作。 */
export function XhApprovalRoot({
  requestId,
  status,
  defaultStatus,
  timeout,
  scopes,
  grantedScopes,
  defaultGrantedScopes,
  note,
  defaultNote,
  loading,
  denyOnEscape,
  denyOnUnmount,
  requireReason,
  live,
  variant,
  tone,
  size,
  translations,
  onDecision,
  onGrantedScopesChange,
  onNoteChange,
  children,
  ...rest
}: XhApprovalRootProps): ReactNode {
  const ctx = useApproval(withXhConfig('approval', {
    requestId,
    status,
    defaultStatus,
    timeout,
    scopes,
    grantedScopes,
    defaultGrantedScopes,
    note,
    defaultNote,
    loading,
    denyOnEscape,
    denyOnUnmount,
    requireReason,
    live,
    variant,
    tone,
    size,
    translations,
    onDecision,
    onGrantedScopesChange,
    onNoteChange,
  }) as Props)
  const { api } = ctx
  return (
    <ApprovalProvider value={ctx}>
      <div {...mergeReactProps(api.getRootProps(), rest)}>
        {renderSlot(children, {
          status: api.status,
          settled: api.settled,
          loading: api.loading,
          grantedScopes: api.grantedScopes,
          note: api.note,
          canApprove: api.canApprove,
          announcement: api.announcement,
          approve: api.approve,
          deny: api.deny,
          setGrantedScopes: api.setGrantedScopes,
          setNote: api.setNote,
        })}
      </div>
    </ApprovalProvider>
  )
}

XhApprovalRoot.xhEvents = ['decision', 'granted-scopes-change', 'note-change'] as const

export interface XhApprovalTitleProps extends ComponentPropsWithRef<'h3'> {}
/** 标题：挂载时向根登记在场，根的 aria-labelledby 才会引用它。 */
export function XhApprovalTitle({ children, ...rest }: XhApprovalTitleProps): ReactNode {
  const ctx = useApprovalContext()
  useTitleDescriptionPart(ctx.presence, 'title')
  return <h3 {...mergeReactProps(ctx.api.getTitleProps(), rest)}>{children}</h3>
}

export interface XhApprovalDescriptionProps extends ComponentPropsWithRef<'p'> {}
/** 说明：读得出文字才向根登记在场，根的 aria-describedby 才会引用它。 */
export function XhApprovalDescription({ children, ...rest }: XhApprovalDescriptionProps): ReactNode {
  const ctx = useApprovalContext()
  // 读不出一句话的说明不进描述链
  const el = useDescriptionPart(ctx.presence)
  return <p {...mergeReactProps({ ...ctx.api.getDescriptionProps() as Record<string, unknown>, ref: el }, rest as Record<string, unknown>)}>{children}</p>
}

export interface XhApprovalLiveRegionProps extends ComponentPropsWithRef<'div'> {}
/** 未提供内容时朗读状态对应的文案。 */
export function XhApprovalLiveRegion({ children, ...rest }: XhApprovalLiveRegionProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <div {...mergeReactProps(ctx.api.getLiveRegionProps(), rest)}>
      {children ?? ctx.api.announcement}
    </div>
  )
}

export interface XhApprovalGroupProps extends ComponentPropsWithRef<'div'> {}
/** 授权项分组容器，带 role=group 与分组名。 */
export function XhApprovalGroup({ children, ...rest }: XhApprovalGroupProps): ReactNode {
  const ctx = useApprovalContext()
  return <div {...mergeReactProps(ctx.api.getGroupProps(), rest)}>{children}</div>
}

export interface XhApprovalItemProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** 该项授权范围的取值。 */
  scopeValue: string
  scopeLabel?: string
  /** 必选项：未全部勾选时无法批准。 */
  scopeRequired?: boolean
  scopeDisabled?: boolean
  children?: SlotChildren<ApprovalScopeSlotProps>
}
/** 授权项：以 scope 数据为身份，渲染成可勾选的整行；子节点可拿到 scope 与是否已授权。 */
export function XhApprovalItem({
  scopeValue,
  scopeLabel,
  scopeRequired,
  scopeDisabled,
  children,
  ...rest
}: XhApprovalItemProps): ReactNode {
  const ctx = useApprovalContext()
  const scope = useMemo<ApprovalScope>(
    () => ({ value: scopeValue, label: scopeLabel, required: scopeRequired, disabled: scopeDisabled }),
    [scopeValue, scopeLabel, scopeRequired, scopeDisabled],
  )
  return (
    <div {...mergeReactProps(ctx.api.getItemProps(scope), rest)}>
      {renderSlot(children, { scope, granted: ctx.api.isScopeGranted(scopeValue) })}
    </div>
  )
}

export interface XhApprovalItemIndicatorProps extends ComponentPropsWithRef<'span'> {
  scopeValue: string
}
/** 授权项的勾选图标：按 scopeValue 取已勾 / 未勾状态，对读屏隐藏。 */
export function XhApprovalItemIndicator({ scopeValue, children, ...rest }: XhApprovalItemIndicatorProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <span
      {...mergeReactProps(
        ctx.api.getItemIndicatorProps({ value: scopeValue }),
        rest,
      )}
    >
      {children}
    </span>
  )
}

export interface XhApprovalItemTextProps extends ComponentPropsWithRef<'span'> {
  scopeValue: string
}
/** 排在勾选项之内，文本自然构成它的可及名。 */
export function XhApprovalItemText({ scopeValue, children, ...rest }: XhApprovalItemTextProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <span
      {...mergeReactProps(
        ctx.api.getItemTextProps({ value: scopeValue }),
        rest,
      )}
    >
      {children}
    </span>
  )
}

export interface XhApprovalNoteProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue' | 'children'> {}
/** 自闭合的输入格，内容由 value 给出，不接收内容。 */
export function XhApprovalNote({ ...rest }: XhApprovalNoteProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <input
      {...mergeReactProps(
        ctx.api.getNoteProps(),
        // 备注攥在机器里，写回走连接层的 onInput。React 要求带 value 的输入交出一个 onChange，
        // 否则在开发构建里逐帧告警；真正的写回不经它
        { onChange: noop },
        rest,
      )}
    />
  )
}

export interface XhApprovalPendingIndicatorProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {}
/** 待决时的呼吸点：放在标题旁，判过即收。 */
export function XhApprovalPendingIndicator(props: XhApprovalPendingIndicatorProps): ReactNode {
  const ctx = useApprovalContext()
  return <span {...mergeReactProps(ctx.api.getPendingIndicatorProps(), props)} />
}

export interface XhApprovalTimerProps extends ComponentPropsWithRef<'div'> {}
/** 对读屏隐藏：逐秒变化的数字进入活区会不断打断朗读。 */
export function XhApprovalTimer({ children, ...rest }: XhApprovalTimerProps): ReactNode {
  const ctx = useApprovalContext()
  return <div {...mergeReactProps(ctx.api.getTimerProps(), rest)}>{children}</div>
}

export interface XhApprovalResultProps extends ComponentPropsWithRef<'div'> {}
/** 判定落定后才显示；文字由播报区朗读，该格对读屏隐藏。 */
export function XhApprovalResult({ children, ...rest }: XhApprovalResultProps): ReactNode {
  const ctx = useApprovalContext()
  return <div {...mergeReactProps(ctx.api.getResultProps(), rest)}>{children}</div>
}

export interface XhApprovalFooterProps extends ComponentPropsWithRef<'div'> {}
/** 底栏：排布批准与拒绝两颗按钮，并承载判定在途的环。 */
export function XhApprovalFooter({ children, ...rest }: XhApprovalFooterProps): ReactNode {
  const ctx = useApprovalContext()
  return <div {...mergeReactProps(ctx.api.getFooterProps(), rest)}>{children}</div>
}

export interface XhApprovalApproveTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 批准按钮：必选项没勾满或判定在途时 aria-disabled，已落定后原生 disabled。 */
export function XhApprovalApproveTrigger({ children, ...rest }: XhApprovalApproveTriggerProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <button {...mergeReactProps(ctx.api.getApproveTriggerProps(), rest)}>
      {children}
    </button>
  )
}

export interface XhApprovalDenyTriggerProps extends ComponentPropsWithRef<'button'> {}
/** 拒绝按钮：判定在途时 aria-disabled，已落定后原生 disabled；缺理由时点击会先把焦点带到备注框。 */
export function XhApprovalDenyTrigger({ children, ...rest }: XhApprovalDenyTriggerProps): ReactNode {
  const ctx = useApprovalContext()
  return (
    <button {...mergeReactProps(ctx.api.getDenyTriggerProps(), rest)}>
      {children}
    </button>
  )
}

/** 占位的 onChange：React 要求带 value 的输入必须有它，真正的写回走 connect 的 onInput。 */
function noop(): void {}
