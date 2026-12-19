/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { AccordionSchema } from './accordion.types'
import { isSSR, setup } from '@xihan-ui/core'
import { retainDisclosureHandoff } from '../shared/disclosure/disclosure-handoff'

const { createMachine } = setup<AccordionSchema>()

export const accordionMachine = createMachine({
  name: 'accordion',
  context: ({ prop, cell }) => ({
    value: cell<string[]>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? [],
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 按压通道：正被按住的 trigger，与展开集合互相独立（按住途中 Enter 在 keydown 即翻面，按压面不能随之丢）
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    moved: cell<string[]>(() => ({ defaultValue: [] })),
    initial: cell<string[]>(() => ({ defaultValue: [...(prop('value') ?? prop('defaultValue') ?? [])] })),
    // 首帧即展开的条目也算展开过：lazyMount 下它们的内容照常首屏就在
    opened: cell<string[]>(() => ({ defaultValue: [...(prop('value') ?? prop('defaultValue') ?? [])] })),
  }),
  refs: ({ prop }) => ({ lastValue: prop('value') ?? prop('defaultValue') ?? [] }),
  effects: ['trackDisclosureHandoff'],
  initialState: () => 'idle',
  watch: ({ track, prop, context, action }) => {
    // 按住途中整组转禁用：trigger 只是 aria-disabled、仍有焦点，但按压面不该留在禁用面上
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
    // 开合变了（用户操作或受控值）：变动的条目从此按动效走，新展开的条目记为展开过
    track([() => context.get('value')], () => action(['markMoved']))
  },
  states: {
    // 唯一的常驻状态：展开集合与按压都存在 context 里，不随状态流转
    idle: {
      on: {
        // 点标题：按 multiple / collapsible 规则翻转这一项
        'ITEM.TOGGLE': { actions: ['toggleItem'] },
        // 程序化整组写入，受同样的 multiple / collapsible 约束
        'VALUE.SET': { actions: ['setValue'] },
        // 开始按压：整组或这一条禁用时不进
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        // 结束按压：只认正在按的那一条
        'PRESS.END': { actions: ['endPress'] },
      },
    },
  },
  implementations: {
    effects: {
      /** 展开到一半点收起（或反过来）时，新一段关键帧从此刻的开合程度接着走。没有 DOM 的宿主不接。 */
      trackDisclosureHandoff: ({ scope, flush }) => {
        // 没有 DOM 的宿主（服务端渲染）不接
        if (isSSR())
          return undefined
        let release: (() => void) | undefined
        let disposed = false
        flush(() => {
          // 等宿主提交之后再接；期间若已卸载就不接了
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
      // 整组禁用一票否决；条目自己的禁用只有 connect 知道，随 PRESS.START 带进来
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('disabled') && !e.disabled
      },
    },
    actions: {
      // 记下正被按住的是哪一个标题
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：别的 trigger 的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的正是按着的那一条才清掉
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      // 展开集合变了：记下这次翻面的条目，以及第一次展开过的条目
      markMoved: ({ context, refs }) => {
        const last = refs.get('lastValue')
        const next = context.get('value')
        const flipped = [...last.filter(v => !next.includes(v)), ...next.filter(v => !last.includes(v))]
        refs.set('lastValue', next)
        const moved = context.get('moved')
        const fresh = flipped.filter(v => !moved.includes(v))
        // 有此前没动过的条目翻面：登记下来，此后它们的开合按动效走
        if (fresh.length)
          context.set('moved', [...moved, ...fresh])
        const opened = context.get('opened')
        const firstOpened = next.filter(v => !opened.includes(v))
        // 有条目第一次展开：登记为展开过，lazyMount 下它们的正文从此保留
        if (firstOpened.length)
          context.set('opened', [...opened, ...firstOpened])
      },
      // 整组变禁用时，把还按着的标题松开
      releaseWhenInert: ({ context, prop }) => {
        // 整组已禁用：清掉按压面
        if (prop('disabled'))
          context.set('pressedValue', null)
      },
      // 翻转一项：已展开的收起（单开且不可全收时拦下），未展开的展开（单开时顶掉其余）
      toggleItem: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.TOGGLE')
          return
        const current = context.get('value')
        if (current.includes(e.value)) {
          // collapsible=false 时最后一个展开项不许收起
          if (!prop('collapsible') && current.length <= 1)
            return
          context.set('value', current.filter(v => v !== e.value))
          return
        }
        // multiple=false 时展开一项即收起其余
        context.set('value', prop('multiple') ? [...current, e.value] : [e.value])
      },
      // 程序化整组写值：按 multiple 截成单开或多开，不可全收时拒绝空集合
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        // 与 toggleItem 相同的 multiple / collapsible 约束
        const next = prop('multiple') ? [...e.value] : e.value.slice(0, 1)
        // 结果为空且不允许全收：拒绝
        if (!next.length && !prop('collapsible'))
          return
        context.set('value', next)
      },
    },
  },
})
