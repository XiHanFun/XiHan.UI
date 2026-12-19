/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CheckboxSchema } from './checkbox.types'
import { setup } from '@xihan-ui/core'
import { pressChannelActions } from '../shared/press'

const { createMachine } = setup<CheckboxSchema>()

/** 三态的初值：'indeterminate' 单独一档，其余按真假分。 */
function initialFrom(checked: boolean | 'indeterminate' | undefined): 'off' | 'on' | 'indeterminate' {
  // 半选单独一档
  if (checked === 'indeterminate')
    return 'indeterminate'
  return checked ? 'on' : 'off'
}

// 受控（checked 给定）时用户事件只发意图，宿主写回 checked 后由 watch 派发 CONTROLLED.* 回写。
export const checkboxMachine = createMachine({
  name: 'checkbox',
  context: ({ cell }) => ({
    // 按压通道：Space / Enter 与触屏按住期间为 true，与勾选态无关（三个状态下都认 PRESS.*）
    pressed: cell<boolean>(() => ({ defaultValue: false })),
  }),
  initialState: ({ prop }) => initialFrom(prop('checked') ?? prop('defaultChecked')),
  watch: ({ track, prop, action }) => {
    track([() => prop('checked')], () => action(['syncChecked']))
    // 按住途中转入禁用或只读：原生 disabled 的按钮不再派 keyup / blur，按压面由机器自己收
    track([() => prop('disabled'), () => prop('readOnly')], () => action(['releaseWhenInert']))
  },
  // 表单重置从三个状态都要认，所以挂根级。状态就是值，回落靠转移而不是写 context：
  // 受控时只发意图（第一条命中即止），非受控才真的转过去。
  // 按压通道同样挂根级：按住期间勾选态会翻（Enter 在 keydown 那一刻就 click），按压面不能随状态丢
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    // 表单重置依次命中：受控只通知宿主还原；默认半选转到 indeterminate；默认选中转到 on；其余转到 off
    'FORM.RESET': [
      { guard: 'isCheckedControlled', actions: ['invokeReset'] },
      { guard: 'defaultsToIndeterminate', target: 'indeterminate', actions: ['invokeReset'] },
      { guard: 'defaultsToChecked', target: 'on', actions: ['invokeReset'] },
      { target: 'off', actions: ['invokeReset'] },
    ],
  },
  states: {
    // off：未勾选
    off: {
      on: {
        // 受控只发意图，等宿主写回 checked 后由 CONTROLLED.ON 转入；非受控直接转到 on 并通知
        'TOGGLE': [
          { guard: 'isCheckedControlled', actions: ['invokeOnCheck'] },
          { target: 'on', actions: ['invokeOnCheck'] },
        ],
        // 命令式设为勾选：与 TOGGLE 同一套
        'CHECK': [
          { guard: 'isCheckedControlled', actions: ['invokeOnCheck'] },
          { target: 'on', actions: ['invokeOnCheck'] },
        ],
        'CONTROLLED.ON': { target: 'on' },
        'CONTROLLED.INDETERMINATE': { target: 'indeterminate' },
      },
    },
    // on：已勾选
    on: {
      on: {
        // 受控只发意图，等宿主写回 checked 后由 CONTROLLED.OFF 转出；非受控直接转到 off 并通知
        'TOGGLE': [
          { guard: 'isCheckedControlled', actions: ['invokeOnUncheck'] },
          { target: 'off', actions: ['invokeOnUncheck'] },
        ],
        // 命令式设为未勾选：与 TOGGLE 同一套
        'UNCHECK': [
          { guard: 'isCheckedControlled', actions: ['invokeOnUncheck'] },
          { target: 'off', actions: ['invokeOnUncheck'] },
        ],
        'CONTROLLED.OFF': { target: 'off' },
        'CONTROLLED.INDETERMINATE': { target: 'indeterminate' },
      },
    },
    // 半选：点击走向全选（APG 的父项约定），命令式设值两个方向都认
    indeterminate: {
      on: {
        // 点击走向全选：受控只发意图，非受控转到 on 并通知
        'TOGGLE': [
          { guard: 'isCheckedControlled', actions: ['invokeOnCheck'] },
          { target: 'on', actions: ['invokeOnCheck'] },
        ],
        // 命令式设为勾选：与 TOGGLE 同一套
        'CHECK': [
          { guard: 'isCheckedControlled', actions: ['invokeOnCheck'] },
          { target: 'on', actions: ['invokeOnCheck'] },
        ],
        // 命令式设为未勾选：受控只发意图，非受控转到 off 并通知
        'UNCHECK': [
          { guard: 'isCheckedControlled', actions: ['invokeOnUncheck'] },
          { target: 'off', actions: ['invokeOnUncheck'] },
        ],
        'CONTROLLED.ON': { target: 'on' },
        'CONTROLLED.OFF': { target: 'off' },
      },
    },
  },
  implementations: {
    guards: {
      isCheckedControlled: ({ prop }) => prop('checked') !== undefined,
      defaultsToIndeterminate: ({ prop }) => prop('defaultChecked') === 'indeterminate',
      defaultsToChecked: ({ prop }) => prop('defaultChecked') === true,
      // 禁用与只读都不进按压面：只读仍可聚焦，但按下去什么都不会发生，也就不该有按下的回执
      canPress: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    actions: {
      ...pressChannelActions,
      // 按住途中变成禁用或只读：把按压面收起来
      releaseWhenInert: ({ context, prop }) => {
        // 禁用或只读了才收
        if (prop('disabled') || prop('readOnly'))
          context.set('pressed', false)
      },
      invokeOnCheck: ({ prop }) => prop('onCheckedChange')?.({ checked: true }),
      invokeOnUncheck: ({ prop }) => prop('onCheckedChange')?.({ checked: false }),
      // 受控且宿主没声明 defaultChecked 时不发：那句兜底的 off 是组件的空值、不是宿主说过的默认值
      invokeReset: ({ prop, state }) => {
        // 受控又没声明默认值：不发
        if (prop('checked') !== undefined && prop('defaultChecked') === undefined)
          return
        const next = initialFrom(prop('defaultChecked'))
        // 已经停在默认态就不白发一次：原生重置也不会为没变的控件派事件
        if (state.matches(next))
          return
        // 回落点是半选时不通知：onCheckedChange 的载荷刻意只有布尔，表达不了半选。
        // 状态照常转过去，屏幕是对的；受控且默认半选的组合因此拿不到重置，这是已知限制
        if (next === 'indeterminate')
          return
        prop('onCheckedChange')?.({ checked: next === 'on' })
      },
      // 受控模式下宿主写回 checked 后，把它同步成对应的状态转移
      syncChecked: ({ prop, send }) => {
        const checked = prop('checked')
        // 没给 checked：非受控，没有可同步的
        if (checked === undefined)
          return
        // 外部给了半选：转到 indeterminate
        if (checked === 'indeterminate') {
          send({ type: 'CONTROLLED.INDETERMINATE' })
          return
        }
        send(checked ? { type: 'CONTROLLED.ON' } : { type: 'CONTROLLED.OFF' })
      },
    },
  },
})
