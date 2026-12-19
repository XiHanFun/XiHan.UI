/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ToolCallSchema } from './tool-call.types'
import { isSSR, setIntervalEffect, setup } from '@xihan-ui/core'
import { controlledOpenGuards, controlledOpenSync } from '../shared/disclosure/controlled-open'
import { retainDisclosureHandoff } from '../shared/disclosure/disclosure-handoff'
import { attachDisclosureMotion } from '../shared/disclosure/disclosure-motion'
import { pressChannelActions } from '../shared/press'

const { createMachine, guards } = setup<ToolCallSchema>()

/** 走表的间隔：已用时按整秒显示，一秒走一次就够。 */
const CLOCK_TICK = 1000

/**
 * 自动开合的「锁存」靠转移的放置位置，不靠一个布尔位。
 *
 * `PHASE.ACTIVE` / `PHASE.SETTLE` 只声明在 `auto` 这个复合态上，根级不声明。
 * 转移查找从叶子沿祖先链往外找第一个声明者，所以一旦进了 `held`，
 * 阶段变化在结构上就够不着任何转移——自动开合从此永久失效，不需要额外的守卫。
 *
 * `OPEN` / `CLOSE` 与 `CONTROLLED.*` 逐分支声明在两个复合态上、target 写相对路径：
 * 写在根级的话 source 是 undefined，相对路径解不出来，只能写死一支，
 * 转非受控之后自动开合会莫名其妙失效。
 */
export const toolCallMachine = createMachine({
  name: 'tool-call',
  context: ({ cell }) => ({
    // 按压通道：trigger 被 Space / Enter 或触屏按住，与开合、阶段互相独立（Enter 在 keydown 即翻面，按压面不能随之丢）
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    moved: cell<boolean>(() => ({ defaultValue: false })),
    phaseMoved: cell<boolean>(() => ({ defaultValue: false })),
    now: cell<number | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({ entered: false, stopClock: null }),
  effects: ['trackDisclosureHandoff', 'trackApprovalDisclosure'],
  // 走表只在运行时：启动时已经在跑就起表，机器停下时拆掉
  entry: ['syncClock'],
  exit: ['stopClock'],
  // 初态：作者显式给了开合就照办；否则看是否在跑，在跑就展开
  initialState: ({ prop }) => {
    const explicit = prop('open') ?? prop('defaultOpen')
    if (explicit !== undefined)
      return explicit ? 'auto.expanded' : 'auto.collapsed'
    // 电平而不是边沿：工具块被建出来时往往已经在跑了，等「翻真」等不到
    return prop('running') ? 'auto.expanded' : 'auto.collapsed'
  },
  // 属性联动：受控开合回写、在跑 / 落定的电平同步、走表开关、禁用时松开按压面
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    track([() => prop('running')], () => action(['syncRunning', 'syncClock']))
    track([() => prop('clock')], () => action(['syncClock']))
    // 按住途中转禁用：trigger 随即原生 disabled、不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
  },
  // 按压通道挂根级：没有 target，不受「根级相对路径解不出」的限制；trigger 在四个叶态都在场。
  // 原生 disabled，程序化派发由 canPress 再守一次；运行中 trigger 照常可点、家族照给 :active 面，按压面同样照有
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // auto：自动开合分支，跟着阶段走——开始在跑就展开，落定就收起；用户一动手就转入 held，从此不再自动
    auto: {
      initial: 'collapsed',
      on: {
        // 只在 auto 分支上声明：进了 held 就够不着
        // 阶段电平变化：未受控且允许自动开合时才响应，通知来源记为 auto
        'PHASE.ACTIVE': [{ guard: 'isAutoEnabled', target: 'auto.expanded', actions: ['invokeOnAutoOpen'] }],
        'PHASE.SETTLE': [{ guard: 'isAutoEnabled', target: 'auto.collapsed', actions: ['invokeOnAutoClose'] }],
        // 程序化入口只在本分支内翻面，不锁存
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnApiOpen'] },
          { target: '.expanded', actions: ['invokeOnApiOpen'] },
        ],
        // 程序化收起：受控只发意图通知，非受控落到 collapsed
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnApiClose'] },
          { target: '.collapsed', actions: ['invokeOnApiClose'] },
        ],
        // 受控值写回：无条件落到对应叶态
        'CONTROLLED.OPEN': { target: '.expanded' },
        'CONTROLLED.CLOSE': { target: '.collapsed' },
      },
      // 四个叶态的 entry 记开合变动：同态转移不重入，进入叶态就是开合真的变了（启动那一次除外）
      states: {
        // auto 下的收起叶态；用户点开关展开时转入 held.expanded（锁存），受控则只发意图
        collapsed: {
          entry: ['markMoved'],
          on: {
            // 用户动手即锁存：这一次开合同时把自动开合永久停用
            TOGGLE: [
              { guard: 'isOpenControlled', actions: ['invokeOnUserOpen'] },
              { target: 'held.expanded', actions: ['invokeOnUserOpen'] },
            ],
          },
        },
        // auto 下的展开叶态；用户点开关收起时转入 held.collapsed（锁存）
        expanded: {
          entry: ['markMoved'],
          on: {
            // 用户点开关：受控只发意图，非受控收起并锁存
            TOGGLE: [
              { guard: 'isOpenControlled', actions: ['invokeOnUserClose'] },
              { target: 'held.collapsed', actions: ['invokeOnUserClose'] },
            ],
          },
        },
      },
    },
    // held：用户动过开关后的锁存分支，阶段变化够不着这里，只剩程序化与用户的开合
    held: {
      initial: 'collapsed',
      on: {
        // 程序化展开，只在 held 内翻面
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnApiOpen'] },
          { target: '.expanded', actions: ['invokeOnApiOpen'] },
        ],
        // 程序化收起，只在 held 内翻面
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnApiClose'] },
          { target: '.collapsed', actions: ['invokeOnApiClose'] },
        ],
        'CONTROLLED.OPEN': { target: '.expanded' },
        'CONTROLLED.CLOSE': { target: '.collapsed' },
      },
      states: {
        // held 下的收起叶态
        collapsed: {
          entry: ['markMoved'],
          on: {
            // 用户点开关：受控只发意图，非受控展开（仍在 held）
            TOGGLE: [
              { guard: 'isOpenControlled', actions: ['invokeOnUserOpen'] },
              { target: 'held.expanded', actions: ['invokeOnUserOpen'] },
            ],
          },
        },
        // held 下的展开叶态
        expanded: {
          entry: ['markMoved'],
          on: {
            // 用户点开关：受控只发意图，非受控收起（仍在 held）
            TOGGLE: [
              { guard: 'isOpenControlled', actions: ['invokeOnUserClose'] },
              { target: 'held.collapsed', actions: ['invokeOnUserClose'] },
            ],
          },
        },
      },
    },
  },
  implementations: {
    effects: {
      /**
       * 审批面的露面与收起：进入待审批时按实测高度展开，批过（或拒绝）之后由替身缩回去、同帧淡出，
       * 下面的结果区随之挪过去，不整块跳上来。没有 DOM 的宿主不接
       */
      trackApprovalDisclosure: ({ scope, flush }) => {
        // 服务端渲染没有 DOM，不接
        if (isSSR())
          return undefined
        return attachDisclosureMotion(scope, flush, scope.partId('tool-call', 'root'), () => ({
          content: `[data-scope='tool-call'][data-part='approval']`,
        })).stop
      },
      /** 展开到一半点收起（或反过来）时，新一段关键帧从此刻的开合程度接着走。没有 DOM 的宿主不接。 */
      trackDisclosureHandoff: ({ scope, flush }) => {
        // 服务端渲染没有 DOM，不接
        if (isSSR())
          return undefined
        let release: (() => void) | undefined
        let disposed = false
        flush(() => {
          // 等 DOM 落定后再取；若期间已被清理就别再占用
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
      ...controlledOpenGuards<ToolCallSchema>(),
      isAutoAllowed: ({ prop }) => prop('autoDisclosure') !== false,
      // 走组合子而不是裸内联函数：createMachine 的自检会把裸函数直接拦下
      isAutoEnabled: guards.and(guards.not('isOpenControlled'), 'isAutoAllowed'),
      canPress: ({ prop }) => !prop('disabled'),
    },
    actions: {
      ...controlledOpenSync<ToolCallSchema>(),
      ...pressChannelActions,
      // 启动时进入初态那一次不算；之后每进一次叶态，内容与箭头就按动效走
      markMoved: ({ context, refs }) => {
        // 启动时进入初态那一次只登记；之后每进一次叶态才算开合过
        if (refs.get('entered'))
          context.set('moved', true)
        else refs.set('entered', true)
      },
      // 按住途中被禁用：把按压面松开
      releaseWhenInert: ({ context, prop }) => {
        if (prop('disabled'))
          context.set('pressed', false)
      },
      invokeOnUserOpen: ({ prop }) => prop('onOpenChange')?.({ open: true, source: 'user' }),
      invokeOnUserClose: ({ prop }) => prop('onOpenChange')?.({ open: false, source: 'user' }),
      invokeOnAutoOpen: ({ prop }) => prop('onOpenChange')?.({ open: true, source: 'auto' }),
      invokeOnAutoClose: ({ prop }) => prop('onOpenChange')?.({ open: false, source: 'auto' }),
      invokeOnApiOpen: ({ prop }) => prop('onOpenChange')?.({ open: true, source: 'api' }),
      invokeOnApiClose: ({ prop }) => prop('onOpenChange')?.({ open: false, source: 'api' }),
      // 电平同步：每次 running 变化都按当前值发一条，不看方向
      // watch 只在挂载后 running 真的翻了才触发
      syncRunning: ({ context, prop, send }) => {
        context.set('phaseMoved', true)
        send(prop('running') ? { type: 'PHASE.ACTIVE' } : { type: 'PHASE.SETTLE' })
      },
      // 开了 clock 且在运行就走表，否则拆掉；已在走就不重起，停下时留着最后一次的时刻
      syncClock: ({ context, prop, refs }) => {
        const want = prop('clock') === true && prop('running') === true
        const stop = refs.get('stopClock')
        // 该走表而还没走：记下此刻并起每秒一次的计时
        if (want && stop === null) {
          context.set('now', Date.now())
          refs.set('stopClock', setIntervalEffect(() => context.set('now', Date.now()), CLOCK_TICK))
        }
        else if (!want && stop !== null) {
          // 不该走了而还在走：拆掉计时
          stop()
          refs.set('stopClock', null)
        }
      },
      stopClock: ({ refs }) => {
        refs.get('stopClock')?.()
        refs.set('stopClock', null)
      },
    },
  },
})
