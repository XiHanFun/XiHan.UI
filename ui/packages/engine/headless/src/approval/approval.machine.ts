/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ApprovalPressedKey, ApprovalSchema } from './approval.types'
import { setTimeoutEffect, setup } from '@xihan-ui/core'
import { toggleItemValue } from '../checkbox-group'
import { sameArray } from '../shared/collection/array'
import { trackPartPresence } from '../shared/dom/part-presence'
import { canApproveScopes } from './approval.types'

const { createMachine, guards } = setup<ApprovalSchema>()

/** 判定载荷里的备注那一格：空串时不带。 */
function noteOf(note: string): { note?: string } {
  return note === '' ? {} : { note }
}

/**
 * 超时一律按拒绝收口，这条由机器结构保证，不靠调用方守规矩：
 *
 * 1. 判定的取值域只有批准与拒绝，`invokeExpire` 里写死拒绝；`expired` 只是显示态。
 * 2. 通往 `approved` 的转移全机只有一条，且必过 `canApprove`。
 * 3. `after.timeout` 只声明在 `pending` 上，三个终态不声明它——迟到的定时事件落地即静默丢弃。
 * 4. 时长非有限或非正数时一个计时器都不起，停在待决：既不当 0ms 立刻到期，
 *    也绝不当成无限期放行。
 * 5. 根级 `exit` 在机器停止时若仍待决就按拒绝派一次（须显式开启）。
 * 6. 机器这一层的拒绝永远走得通：DENY 不吃挂起中、不吃必选项、不吃任何闸门，
 *    超时、卸载兜底与宿主的 deny() 都要能落地。人手按的那两条路（拒绝按钮与 Escape）
 *    另有一道挂起闸门，写在连接层，为的是判定在途时按不出第二条。
 */
export const approvalMachine = createMachine({
  name: 'approval',
  context: ({ prop, cell }) => ({
    grantedScopes: cell<string[]>(() => ({
      value: prop('grantedScopes') as string[] | undefined,
      defaultValue: (prop('defaultGrantedScopes') as string[] | undefined) ?? [],
      // 数组要逐项比：不给的话受控父组件写回一份等价数组就会多派一次回调
      isEqual: sameArray,
      onChange: value => prop('onGrantedScopesChange')?.({ value }),
    })),
    note: cell<string>(() => ({
      value: prop('note') as string | undefined,
      defaultValue: (prop('defaultNote') as string | undefined) ?? '',
      onChange: value => prop('onNoteChange')?.({ value }),
    })),
    // 按压通道：正被按住的那一个（两颗判定钮各一把键、授权项按 value 记），与勾选、判定无关
    pressed: cell<ApprovalPressedKey | null>(() => ({ defaultValue: null })),
    reasonPrompted: cell<boolean>(() => ({ defaultValue: false })),
    pendingRendered: cell<boolean>(() => ({ defaultValue: (prop('status') ?? prop('defaultStatus') ?? 'pending') === 'pending' })),
  }),
  initialState: ({ prop }) => prop('status') ?? prop('defaultStatus') ?? 'pending',
  effects: ['trackPendingPresence'],
  // 三个 prop 变化各触发一个动作：受控状态回写、换请求重入待决、转入在途时松开按压
  watch: ({ track, prop, action }) => {
    track([() => prop('status')], () => action(['syncStatus']))
    // 换了一轮请求就重入待决：reenter 把计时效应拆掉重挂，新一轮按新时长起跑
    track([() => prop('requestId')], () => action(['resetRequest']))
    // 按住途中判定转入在途：三种部件一起锁住（aria-disabled），按压面由机器自己收
    track([() => prop('loading')], () => action(['releaseWhenInert']))
  },
  on: {
    'PENDING.RENDERED': { actions: ['setPendingRendered'] },
    // 受控回写，只跳转不通知
    'CONTROLLED.PENDING': { target: 'pending' },
    'CONTROLLED.APPROVE': { target: 'approved' },
    'CONTROLLED.DENY': { target: 'denied' },
    'CONTROLLED.EXPIRE': { target: 'expired' },
    'REQUEST.RESET': { target: 'pending', reenter: true, actions: ['resetScopes', 'resetNote', 'resetReasonPrompt'] },
    // 程序化写入不挂可编辑守卫：那是给宿主用的入口
    'SCOPE.SET': { actions: ['setScopes'] },
    'NOTE.SET': { actions: ['setNote'] },
    // 抬起在任何状态都要认：落定那一帧之后迟来的 keyup 落地即无事可做
    'PRESS.END': { actions: ['endPress'] },
  },
  // 机器停止时若仍待决，按拒绝派一次（须 denyOnUnmount 显式开启）
  exit: ['denyIfPending'],
  states: {
    // 待决：唯一能产生判定的状态，批准、拒绝、超时只在这里处理，判定后转到对应终态
    pending: {
      effects: ['trackTimeout'],
      // 判定落定（含超时、受控回写与换一轮请求的重入）：按住 Enter 判掉的那颗钮随即原生 disabled、不会再来 keyup，
      // 按压面在离开待决时由机器收
      exit: ['releasePress'],
      on: {
        // 按压通道只在待决态接：三个终态里两颗钮原生 disabled、授权项 aria-disabled
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        // 批准：受控时只发意图，非受控转 approved；两条都必过 canApprove（必选项勾满且不在途）
        'APPROVE': [
          { guard: 'canApproveControlled', actions: ['invokeApprove'] },
          { guard: 'canApprove', target: 'approved', actions: ['invokeApprove'] },
        ],
        // 拒绝：受控时只通知，非受控转 denied；不经任何闸门
        'DENY': [
          { guard: 'isStatusControlled', actions: ['invokeDeny'] },
          { target: 'denied', actions: ['invokeDeny'] },
        ],
        // 到期按拒绝收口：受控时只通知，非受控转 expired
        'after.timeout': [
          { guard: 'isStatusControlled', actions: ['invokeExpire'] },
          { target: 'expired', actions: ['invokeExpire'] },
        ],
        'SCOPE.TOGGLE': [{ guard: 'isEditable', actions: ['toggleScope'] }],
        'REASON.PROMPT': { actions: ['promptReason'] },
      },
    },
    // 三个终态：不再接判定事件，迟到的定时事件落地即丢弃
    approved: {},
    denied: {},
    expired: {},
  },
  implementations: {
    guards: {
      isStatusControlled: ({ prop }) => prop('status') !== undefined,
      canApprove: ({ prop, context }) =>
        prop('loading') !== true && canApproveScopes(prop('scopes'), context.get('grantedScopes')),
      isEditable: ({ prop }) => prop('loading') !== true,
      // 受控且能批：只发意图，不自改状态
      canApproveControlled: guards.and('isStatusControlled', 'canApprove'),
      // 判定在途三种部件都不进；批准钮还要必选项勾满（没勾满那档投 data-disabled，家族给置灰面）；
      // 授权项自身的禁用只有 connect 知道，随事件带入
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        // 非按下事件、判定在途或该授权项自身禁用：不进按压态
        if (e.type !== 'PRESS.START' || prop('loading') === true || e.disabled)
          return false
        return e.key !== 'approve' || canApproveScopes(prop('scopes'), context.get('grantedScopes'))
      },
    },
    actions: {
      // 记下待决圆点的退场是否播完
      setPendingRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PENDING.RENDERED')
          context.set('pendingRendered', e.rendered)
      },
      // 记下正被按住的是哪一个部件
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.key)
      },
      // 只收自己那一下：另一颗钮或另一条授权项的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的正是按着的那一个才清掉
        if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
          context.set('pressed', null)
      },
      releasePress: ({ context }) => context.set('pressed', null),
      // 判定转入在途时，把还按着的部件松开
      releaseWhenInert: ({ context, prop }) => {
        // 在途：清掉按压面
        if (prop('loading') === true)
          context.set('pressed', null)
      },
      invokeApprove: ({ prop, context }) => {
        prop('onDecision')?.({
          requestId: prop('requestId'),
          decision: 'approved',
          source: 'user',
          scopes: [...context.get('grantedScopes')],
          ...noteOf(context.get('note')),
        })
      },
      invokeDeny: ({ prop, context, event }) => {
        const e = event.current()
        prop('onDecision')?.({
          requestId: prop('requestId'),
          decision: 'denied',
          source: e.type === 'DENY' ? e.source : 'user',
          scopes: [...context.get('grantedScopes')],
          ...noteOf(context.get('note')),
        })
      },
      // 超时写死成拒绝：类型层与这一行一起把「超时放行」这条路封死
      invokeExpire: ({ prop, context }) => {
        prop('onDecision')?.({
          requestId: prop('requestId'),
          decision: 'denied',
          source: 'timeout',
          scopes: [...context.get('grantedScopes')],
          ...noteOf(context.get('note')),
        })
      },
      // 翻转一条授权的勾选
      toggleScope: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'SCOPE.TOGGLE')
          context.set('grantedScopes', toggleItemValue(context.get('grantedScopes'), e.value))
      },
      // 程序化整组写入勾选
      setScopes: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'SCOPE.SET')
          context.set('grantedScopes', [...e.value])
      },
      resetScopes: ({ context, prop }) => {
        context.set('grantedScopes', [...(prop('defaultGrantedScopes') ?? [])])
      },
      // 写入备注文字
      setNote: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'NOTE.SET')
          context.set('note', e.value)
      },
      resetNote: ({ context, prop }) => {
        context.set('note', prop('defaultNote') ?? '')
      },
      promptReason: ({ context }) => context.set('reasonPrompted', true),
      resetReasonPrompt: ({ context }) => context.set('reasonPrompted', false),
      // 机器停止时若仍待决，按拒绝通知一次，来源记为 unmount
      denyIfPending: ({ prop, context, state }) => {
        // 没开 denyOnUnmount 或已经落定：不通知
        if (prop('denyOnUnmount') !== true || state.get() !== 'pending')
          return
        prop('onDecision')?.({
          requestId: prop('requestId'),
          decision: 'denied',
          source: 'unmount',
          scopes: [...context.get('grantedScopes')],
          ...noteOf(context.get('note')),
        })
      },
      // 换了一轮请求：旧结果由宿主自己作废，这里不替旧一轮补一次拒绝
      resetRequest: ({ send }) => send({ type: 'REQUEST.RESET' }),
      // 只在受控（status 有值）时回写
      syncStatus: ({ prop, send }) => {
        const status = prop('status')
        // 非受控：不回写
        if (status === undefined)
          return
        // 受控 status 变了：按新值发对应的回写事件，只跳转不通知
        if (status === 'pending')
          send({ type: 'CONTROLLED.PENDING' })
        else if (status === 'approved')
          send({ type: 'CONTROLLED.APPROVE' })
        else if (status === 'denied')
          send({ type: 'CONTROLLED.DENY' })
        else
          send({ type: 'CONTROLLED.EXPIRE' })
      },
    },
    effects: {
      /** 待决圆点的进退场：判过之后不当场写 hidden，等它淡出播完才藏起；又回到待决时即刻露面。 */
      trackPendingPresence: ({ state, scope, send, track, flush }) => trackPartPresence({
        scope,
        id: scope.partId('approval', 'pending-indicator'),
        open: () => state.matches('pending'),
        track,
        flush,
        onRenderedChange: rendered => send({ type: 'PENDING.RENDERED', rendered }),
      }),
      /** 时长非有限或非正数时一个计时器都不起，停在待决。 */
      trackTimeout: ({ prop, send }) => {
        const ms = prop('timeout')
        // 时长没给、非有限数或非正数：不起计时器，停在待决
        if (ms === undefined || !Number.isFinite(ms) || ms <= 0)
          return undefined
        return setTimeoutEffect(() => send({ type: 'after.timeout' }), ms)
      },
    },
  },
})
