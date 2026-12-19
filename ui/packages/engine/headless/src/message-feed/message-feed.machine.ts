/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { StickToBottomHandle } from '@xihan-ui/core'
import type { MessageFeedSchema } from './message-feed.types'
import { createStickToBottom, setup, trackArrivals } from '@xihan-ui/core'
import { trackPartPresence } from '../shared/dom/part-presence'
import { trackLiquidPart } from '../shared/liquid'
import { pressChannelActions } from '../shared/press'

const { createMachine } = setup<MessageFeedSchema>()

const ITEM_SELECTOR = '[data-scope="message-feed"][data-part="item"]'

// 一个状态，逻辑全在 context 与 actions 里：粘底两个布尔由句柄写，锚点由条目的 onFocus 写。
// 四个 cell 都是内部瞬态，没有受控入口，也就没有 CONTROLLED.* 那一套。
// 另承载按压通道：Space / Enter 与触屏按住期间的 context.pressed（scroll-to-end-trigger 投影 data-pressed），
// 让键盘与触屏看见和指针 :active 同一副按压面。按钮只在离底时在场：在底时它带 hidden，不进按压面；
// 按住途中回到底部（Enter 在 keydown 即 click 滚回去）按钮随之收起，不会再来 keyup / blur，按压面随贴底回报一并收。
export const messageFeedMachine = createMachine({
  name: 'message-feed',
  context: ({ cell, prop }) => ({
    // 初值为在底且粘附，真实几何由句柄的第一次回报补上
    atBottom: cell<boolean>(() => ({ defaultValue: true })),
    sticking: cell<boolean>(() => ({ defaultValue: true })),
    focusedId: cell<string | null>(() => ({ defaultValue: null })),
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    arrivalsTracked: cell<boolean>(() => ({ defaultValue: false })),
    // 与 atBottom 的初值对上：起步在底，按钮收着
    triggerRendered: cell<boolean>(() => ({ defaultValue: false })),
    unread: cell<number>(() => ({ defaultValue: 0 })),
    lastCount: cell<number | null>(() => ({ defaultValue: prop('count') ?? null })),
  }),
  refs: () => ({
    config: null,
    getRootEl: () => null,
    getViewportEl: () => null,
    getContentEl: () => null,
    stick: null,
  }),
  initialState: () => 'idle',
  // 宿主声明的总数变了：离底期间的增量记成未读
  watch: ({ track, prop, action }) => track([() => prop('count')], () => action(['countUnread'])),
  // 粘底、条目到达与回到底部按钮的进退场三路副作用全程挂载
  effects: ['trackStickToBottom', 'trackArrivals', 'trackTriggerPresence', 'trackLiquid'],
  states: {
    // 唯一的常驻状态：下面的事件只改 context、不转移状态
    idle: {
      on: {
        'STICK.CHANGE': { actions: ['setStickState'] },
        'SCROLL_TO_BOTTOM': { actions: ['invokeScrollToBottom'] },
        'ITEM.FOCUS': { actions: ['setFocusedId'] },
        'FEED.BLUR': { actions: ['clearFocusedId'] },
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
        'ARRIVALS.TRACKED': { actions: ['markArrivalsTracked'] },
        'TRIGGER.RENDERED': { actions: ['setTriggerRendered'] },
      },
    },
  },
  implementations: {
    guards: {
      // 在底时按钮带 hidden、本就不可按；程序化派发再守一次
      canPress: ({ context }) => !context.get('atBottom'),
    },
    actions: {
      // 粘底句柄回报几何：记下在底与粘附两个布尔，并通知宿主
      setStickState: ({ event, context, prop }) => {
        const e = event.current()
        if (e.type !== 'STICK.CHANGE')
          return
        context.set('atBottom', e.atBottom)
        context.set('sticking', e.sticking)
        // 回到底部即收起按钮：被按住的那一下不会再来 keyup，按压面在这里一并收；未读一并清零
        if (e.atBottom) {
          context.set('pressed', false)
          context.set('unread', 0)
        }
        // 句柄只在值变化时回报，此处直接转发
        prop('onStickChange')?.({ atBottom: e.atBottom, sticking: e.sticking })
      },
      markArrivalsTracked: ({ context }) => context.set('arrivalsTracked', true),
      /** count 增长且此刻不在底：增量记成未读；减少（截断历史、换会话）不动未读，只更新基准。 */
      countUnread: ({ context, prop }) => {
        const next = prop('count') ?? null
        const prev = context.get('lastCount') ?? null
        context.set('lastCount', next)
        // 宿主没声明过总数、数量没增加、或此刻就在底：不记未读
        if (next === null || prev === null || next <= prev || context.get('atBottom'))
          return
        context.set('unread', context.get('unread') + (next - prev))
      },
      // 同步回到底部按钮是否仍在文档里（含退场动画期间）
      setTriggerRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.RENDERED')
          context.set('triggerRendered', e.rendered)
      },
      ...pressChannelActions,

      // 句柄缺席时不做任何事
      invokeScrollToBottom: ({ refs }) => {
        refs.get('stick')?.scrollToBottom()
      },

      // 条目得焦：记为锚点并通知宿主
      setFocusedId: ({ context, event, prop }) => {
        const e = event.current()
        if (e.type !== 'ITEM.FOCUS')
          return
        context.set('focusedId', e.id)
        prop('onItemFocus')?.({ id: e.id })
      },

      // 焦点离场即清锚点，root 据此重新认领 Tab 位
      clearFocusedId: ({ context, prop }) => {
        context.set('focusedId', null)
        prop('onItemFocus')?.({ id: null })
      },
    },
    effects: {
      /** 回到底部是浮在内容之上的导航层部件：材质轴为 liquid 时按下层换色调、亮边随指针 */
      trackLiquid: ({ scope, flush }) => trackLiquidPart(scope, flush, 'message-feed', 'scroll-to-end-trigger'),

      /** 在 flush 时创建粘底句柄并存入 refs，卸载时释放；config 缺席则不创建。 */
      trackStickToBottom: ({ refs, prop, send, flush }) => {
        let disposed = false
        let handle: StickToBottomHandle | undefined

        flush(() => {
          // 已卸载：不再创建句柄
          if (disposed)
            return
          const config = refs.get('config')
          // 没有运行时配置（无 DOM 环境）：不创建粘底句柄
          if (!config)
            return
          handle = createStickToBottom({
            config,
            scrollEl: refs.get('getViewportEl'),
            contentEl: refs.get('getContentEl'),
            threshold: prop('threshold'),
            onChange: s => send({ type: 'STICK.CHANGE', atBottom: s.atBottom, sticking: s.sticking }),
          })
          refs.set('stick', handle)
        })

        return () => {
          disposed = true
          handle?.dispose()
          // 句柄已释放，同时清掉 ref
          refs.set('stick', null)
        }
      },

      /** 回到底部按钮离底时冒出来、回底时播完退场再藏起。 */
      trackTriggerPresence: ({ context, scope, send, track, flush }) => trackPartPresence({
        scope,
        id: scope.partId('message-feed', 'scroll-to-end-trigger'),
        open: () => !context.get('atBottom'),
        track,
        flush,
        onRenderedChange: rendered => send({ type: 'TRIGGER.RENDERED', rendered }),
      }),

      /**
       * 条目到达：接上时已在的条目是历史消息，打上 data-instant 直接呈现；之后同一批新到的消息
       * 按到达顺序错开进场。React 的祖先 ref 在子组件 layout effect 之后才附着，延到提交后的微任务再取，
       * 仍在首帧绘制之前。
       */
      trackArrivals: ({ refs, scope, send, flush }) => {
        let disposed = false
        let stop: (() => void) | undefined
        flush(() => {
          scope.getWin().queueMicrotask(() => {
            // 已卸载：不再接入到达追踪
            if (disposed)
              return
            const list = refs.get('getContentEl')()
            // 内容节点还没渲出来：不接入到达追踪
            if (!list)
              return
            stop = trackArrivals(list, { item: ITEM_SELECTOR })
            send({ type: 'ARRIVALS.TRACKED' })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
    },
  },
})
