/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { AlertSchema } from './alert.types'
import { expandIn, setup } from '@xihan-ui/core'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { trackPartPresence } from '../shared/dom/part-presence'
import { pressChannelActions } from '../shared/press'

const { createMachine } = setup<AlertSchema>()

// 受控（open 给定）时用户事件只发意图、不自改状态，由 watch 派发 CONTROLLED.* 回写。
export const alertMachine = createMachine({
  name: 'alert',
  // 提示是页面流里常驻的一块，没给任何显隐声明就是显示
  context: ({ cell, prop }) => ({
    // 按压通道：关闭按钮被 Space / Enter 或触屏按住
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    rendered: cell<boolean>(() => ({ defaultValue: prop('open') ?? prop('defaultOpen') ?? true })),
    exitBlockSize: cell<number | null>(() => ({ defaultValue: null })),
  }),
  initialState: ({ prop }) => ((prop('open') ?? prop('defaultOpen') ?? true) ? 'open' : 'closed'),
  effects: ['trackRootPresence'],
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 按住途中转成不可关闭：按钮随即 disabled 并收起、不会再来 keyup，按压面由机器自己收
    track([() => prop('closable') ?? true], () => action(['releaseWhenInert']))
  },
  // 按压通道的松开挂根级：收起后才到的 keyup / blur 也认，不留残留
  on: {
    'PRESS.END': { actions: ['endPress'] },
    'ROOT.RENDERED': { actions: ['setRendered'] },
  },
  states: {
    // 收起：起始就收着的情形也在这里；重新显示走 OPEN，受控时由 open 回写触发 CONTROLLED.OPEN
    closed: {
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen', 'revealIn'] },
        ],
        'CONTROLLED.OPEN': { target: 'open', actions: ['revealIn'] },
      },
    },
    open: {
      // 收起即松开：按住 Enter 关掉提示，关闭按钮随 root 一起藏起，不会再来 keyup 或 blur
      exit: ['endPress'],
      on: {
        // 按压只在显示时进；关闭按钮原生 disabled，程序化派发由 canPress 再守一次
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        // 关闭：受控时只发意图；非受控落到 closed，并先量下整块高度供退场收占位
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['measureExit', 'invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed', actions: ['measureExit'] },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<AlertSchema>(),
      canPress: ({ prop }) => prop('closable') ?? true,
    },
    actions: {
      ...controlledOpenActions<AlertSchema>(),
      ...pressChannelActions,
      // 按住途中提示变成不可关闭：替关闭按钮松开按压面
      releaseWhenInert: ({ context, prop }) => {
        // 现在不可关闭才松开
        if (!(prop('closable') ?? true))
          context.set('pressed', false)
      },
      /**
       * 收起前量下整块高度：退场收占位要从这个高度收到 0，而 auto 的高度过渡不出来。
       * 在状态翻转之前量，这一刻节点仍是显示时的样子；量不到（无 DOM）记 null，皮肤只淡出。
       */
      measureExit: ({ context, scope }) => {
        const node = scope.getById(scope.partId('alert', 'root'))
        // 展开还没播完就关：撤掉那一段，量到的是它此刻真实占着的高度，退场从这里接着收。
        // 宿主没有 Web Animations（jsdom、旧引擎）就没有在播的段可撤
        const playing = typeof node?.getAnimations === 'function' ? node.getAnimations() : []
        // 撤掉脚本起的展开动画，免得量到的高度失真；CSS 动画与过渡由皮肤管，不碰
        for (const animation of playing) {
          // CSS 动画与过渡带这两个属性，没有的就是脚本起的
          if (!('animationName' in animation) && !('transitionProperty' in animation))
            animation.cancel()
        }
        context.set('exitBlockSize', node ? node.getBoundingClientRect().height : null)
      },
      /**
       * 关掉之后再显示：宿主提交、节点露面之后按实测高度展开，下面的内容一路挪下去，与退场的收占位对称；
       * 挂载时就显示着的不走这里，直接呈现
       */
      revealIn: ({ scope, flush }) => {
        flush(() => {
          const node = scope.getById(scope.partId('alert', 'root'))
          // 节点此刻有盒子（真的显示着）才播展开；display 为 none 时量不出高度，直接露面
          if (node && node.getClientRects().length > 0)
            expandIn(node)
        })
      },
      // 记下根的退场是否播完，rendered 为假才允许把它藏起
      setRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ROOT.RENDERED')
          return
        context.set('rendered', e.rendered)
        // 退场收完：丢掉收起前量下的高度
        if (!e.rendered)
          context.set('exitBlockSize', null)
      },
    },
    effects: {
      /**
       * 根节点的进退场：收起时不当场写 hidden，等根上的退场动画（先淡出、再收起占位）播完才藏起，
       * 下面的内容跟着一路平移上来，而不是整块跳上来。重新显示时即刻露面。
       */
      trackRootPresence: ({ state, scope, send, track, flush }) => trackPartPresence({
        scope,
        id: scope.partId('alert', 'root'),
        open: () => state.matches('open'),
        track,
        flush,
        onRenderedChange: rendered => send({ type: 'ROOT.RENDERED', rendered }),
      }),
    },
  },
})
