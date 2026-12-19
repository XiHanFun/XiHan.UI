/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ListboxSchema, ListboxSelectionMode } from './listbox.types'
import { createTypeahead, setup } from '@xihan-ui/core'
import { normalizeSelectionValues, sameArray as sameValues, toggleArrayValue, toArray as toValues } from '../shared/collection/array'
import { encodeSelectionProps, valueCodecOf } from '../shared/collection/value-codec'

const { createMachine } = setup<ListboxSchema>()

/** 选中集合归一：单选截到长度 ≤ 1，复选去重。 */
function normalizeSelection(next: readonly string[], mode: ListboxSelectionMode): string[] {
  return normalizeSelectionValues(next, mode !== 'single')
}

// 选中集合存放在 context cell，受控/非受控由 cell 收口；机器只有 idle 一个状态。
export const listboxMachine = createMachine({
  name: 'listbox',
  // 值边界：作者的值（数字、对象）在这里编成键，机器、DOM 与连打检索只认键；onValueChange 交出去时解回原值
  props: ({ props, scope }) => encodeSelectionProps(props, valueCodecOf(scope, { valueKey: props.valueKey })),
  context: ({ prop, cell }) => ({
    value: cell<string[]>(() => ({
      value: toValues(prop('value')),
      defaultValue: toValues(prop('defaultValue')) ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 焦点锚点与区间起点都不受控、不对外通知
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    anchorValue: cell<string | null>(() => ({ defaultValue: null })),
    // 按压通道：正被按住的那一个（条目按 value 记，取下一页只记 part）
    pressedPart: cell<'item' | 'load-more-trigger' | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    typeahead: createTypeahead(),
  }),
  initialState: () => 'idle',
  // 按住途中整列被禁用、转只读或进入加载：部件不再派 keyup，按压面由机器自己收
  watch: ({ track, prop, action }) => {
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
  },
  states: {
    idle: {
      // 省略 target：只跑 actions，不换状态
      on: {
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
        'VALUE.SET': { actions: ['setValue'] },
        'VALUE.CLEAR': { actions: ['clearValue'] },
        'ITEM.SELECT': { actions: ['selectItem'] },
        'ITEM.TOGGLE': { actions: ['toggleItem'] },
        'ITEM.FOCUS': { actions: ['setFocusedValue'] },
        'FOCUS.CLEAR': { actions: ['clearFocusedValue'] },
        'LIST.BLUR': { actions: ['clearFocusedValue'] },
      },
    },
  },
  implementations: {
    guards: {
      // 整列禁用一票否决；条目改不了选中值的只读态不进，取下一页在途中不进；条目自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        // 事件不对、整列禁用或条目自己禁用：不进按压态
        if (e.type !== 'PRESS.START' || prop('disabled') || e.disabled)
          return false
        return e.part === 'item' ? !prop('readOnly') : !prop('loading')
      },
    },
    actions: {
      // 记下按住的是哪个部件；条目还要记住是哪一条
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START')
          return
        context.set('pressedPart', e.part)
        context.set('pressedValue', e.value ?? null)
      },
      // 只收自己那一下：另一个的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.END' || context.get('pressedPart') !== e.part || context.get('pressedValue') !== (e.value ?? null))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 按着的途中整列变得不可操作：替它松开
      releaseWhenInert: ({ context, prop }) => {
        const part = context.get('pressedPart')
        const inert = prop('disabled') || (part === 'item' ? prop('readOnly') : prop('loading'))
        // 没按着任何部件，或部件仍可操作：不用管
        if (!part || !inert)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 整体改写不动区间起点
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelection(e.value, prop('selectionMode') ?? 'single'))
      },
      clearValue: ({ context }) => context.set('value', []),
      // 单选一项：值设为它，并把区间起点与焦点锚点都移到它
      selectItem: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        context.set('value', [e.value])
        context.set('anchorValue', e.value)
        context.set('focusedValue', e.value)
      },
      // 切换一项：单选退化为选中，多选加入或去掉；区间起点与焦点锚点随之移到它
      toggleItem: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.TOGGLE')
          return
        const current = context.get('value')
        // 单选下切换退化成选中，不做取消
        if ((prop('selectionMode') ?? 'single') === 'single')
          context.set('value', [e.value])
        else
          context.set('value', toggleArrayValue(current, e.value))
        context.set('anchorValue', e.value)
        context.set('focusedValue', e.value)
      },
      // 记下焦点所在的条目
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.FOCUS')
          context.set('focusedValue', e.value)
      },
      // 焦点离场只清焦点锚点与连打缓冲，选中值与区间起点留着
      clearFocusedValue: ({ context, refs }) => {
        context.set('focusedValue', null)
        refs.get('typeahead').clear()
      },
    },
  },
})
