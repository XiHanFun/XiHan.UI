/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CollapsibleSchema } from './collapsible.types'
import { isSSR, setup } from '@xihan-ui/core'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { retainDisclosureHandoff } from '../shared/disclosure/disclosure-handoff'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { openAtMount } from '../shared/overlay/opened-at-mount'
import { pressChannelActions } from '../shared/press'

const { createMachine } = setup<CollapsibleSchema>()

// 受控（open 给定）时用户事件只发意图、不自改状态，由 watch 派发 CONTROLLED.* 回写。
export const collapsibleMachine = createMachine({
  name: 'collapsible',
  context: ({ cell, prop }) => ({
    // 按压通道：trigger 被 Space / Enter 或触屏按住，与开合互相独立（Enter 在 keydown 即翻面，按压面不能随之丢）
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    moved: cell<boolean>(() => ({ defaultValue: false })),
    // 首帧即展开也算展开过：lazyMount 下它的内容照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
  }),
  effects: ['trackDisclosureHandoff'],
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 按住途中转禁用：trigger 随即原生 disabled、不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
  },
  // 按压通道挂根级：trigger 在两个状态下都在场；原生 disabled，程序化派发由 canPress 再守一次
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // closed：收起
    closed: {
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          // 受控：只通知宿主，等宿主把 open 写成 true 再转状态
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          // 非受控：转到 open，标记已开合过，并通知
          { target: 'open', actions: ['markMoved', 'markOpened', 'invokeOnOpen'] },
        ],
        'TOGGLE': [
          // 受控：只通知宿主
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          // 非受控：转到 open
          { target: 'open', actions: ['markMoved', 'markOpened', 'invokeOnOpen'] },
        ],
        // 宿主把 open 写成 true：跟过去，不再通知
        'CONTROLLED.OPEN': { target: 'open', actions: ['markMoved', 'markOpened'] },
      },
    },
    // open：展开
    open: {
      on: {
        'CLOSE': [
          // 受控：只通知宿主，等宿主把 open 写成 false 再转状态
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          // 非受控：转到 closed，并通知
          { target: 'closed', actions: ['markMoved', 'invokeOnClose'] },
        ],
        'TOGGLE': [
          // 受控：只通知宿主
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          // 非受控：转到 closed
          { target: 'closed', actions: ['markMoved', 'invokeOnClose'] },
        ],
        // 宿主把 open 写成 false：跟过去，不再通知
        'CONTROLLED.CLOSE': { target: 'closed', actions: ['markMoved'] },
      },
    },
  },
  implementations: {
    effects: {
      /** 展开到一半点收起（或反过来）时，新一段关键帧从此刻的开合程度接着走。没有 DOM 的宿主不接。 */
      trackDisclosureHandoff: ({ scope, flush }) => {
        // 没有 DOM（服务端渲染）：不接
        if (isSSR())
          return undefined
        let release: (() => void) | undefined
        let disposed = false
        flush(() => {
          // 已被拆卸：不再登记
          if (!disposed)
            release = retainDisclosureHandoff(scope.getDoc())
        })
        return () => {
          disposed = true
          release?.()
        }
      },
    },
    guards: {
      ...controlledOpenGuards<CollapsibleSchema>(),
      canPress: ({ prop }) => !prop('disabled'),
    },
    actions: {
      ...controlledOpenActions<CollapsibleSchema>(),
      // 第一次开合（用户操作或受控改写）起，内容与箭头按动效走
      markMoved: ({ context }) => context.set('moved', true),
      markOpened,
      ...pressChannelActions,
      // 按住途中转为禁用：松开按压面
      releaseWhenInert: ({ context, prop }) => {
        // 仍可用：保持
        if (prop('disabled'))
          context.set('pressed', false)
      },
    },
  },
})
