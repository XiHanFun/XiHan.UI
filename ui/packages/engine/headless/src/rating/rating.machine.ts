/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RatingSchema } from './rating.types'
import { resetDeclaredValue, setup } from '@xihan-ui/core'

const { createMachine } = setup<RatingSchema>()

export const RATING_COUNT = 5

// 值的算术：纯函数，机器与 connect 共用一份

/** 一档有多大：allowHalf 时半颗星，否则整颗。 */
export function ratingStep(allowHalf?: boolean): number {
  return allowHalf ? 0.5 : 1
}

/** 值域上界，即星星颗数。count 为负或非数时按 0 处理（一颗都不渲染）。 */
export function ratingMax(count?: number): number {
  const n = count ?? RATING_COUNT
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

/**
 * 把任意来路的数值钉到合法档位并夹进 [0, count]。
 * 受控值由宿主直接写进 cell、不经任何 action，因此 connect 读出来的第一件事就得过这里。
 */
export function clampRating(value: number, count?: number, allowHalf?: boolean): number {
  const max = ratingMax(count)
  // 不是有限数或不大于 0：没有评分
  if (!Number.isFinite(value) || value <= 0)
    return 0
  // 0.5 与 1 都是二进制精确值，除完再乘不会留浮点尾巴
  const step = ratingStep(allowHalf)
  return Math.min(Math.round(value / step) * step, max)
}

/** 键盘走一档，下界为一档而非 0；清零由 stepValue 动作按 clearable 另判。 */
export function stepRating(value: number, direction: 1 | -1, count?: number, allowHalf?: boolean): number {
  const max = ratingMax(count)
  // 没有星可评
  if (max <= 0)
    return 0
  const step = ratingStep(allowHalf)
  const next = clampRating(value, count, allowHalf) + direction * step
  return Math.min(Math.max(next, Math.min(step, max)), max)
}

export const ratingMachine = createMachine({
  name: 'rating',
  context: ({ prop, cell }) => ({
    // 评分走 cell 原生受控，不需要 CONTROLLED.* 影子事件
    value: cell<number>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? 0,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 悬停预览只影响点亮范围，变化时通知宿主
    hoveredValue: cell<number | null>(() => ({
      defaultValue: null,
      onChange: value => prop('onHoverChange')?.({ value }),
    })),
    // 焦点锚点，不受控、不对外通知
    focusedValue: cell<number | null>(() => ({ defaultValue: null })),
    // 按压通道：正被按住的星（序号），与评分、预览、锚点都无关
    pressedValue: cell<number | null>(() => ({ defaultValue: null })),
  }),
  initialState: () => 'idle',
  // 按住途中转入禁用或只读：不会再来 pointerup，按压面由机器自己收
  watch: ({ track, prop, action }) => {
    track([() => prop('disabled'), () => prop('readOnly')], () => action(['releaseWhenInert']))
  },
  // 表单重置从任何状态都要认，所以挂根级。不设禁用/只读守卫：原生表单的重置算法
  // 不看这两个标志，禁用的字段一样回落点；要拦是表单那侧 preventDefault 的事
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
  },
  states: {
    // 唯一的状态：评分、预览、焦点锚点与按压都记在 context 里，不换状态
    idle: {
      on: {
        // 程序化写入不设守卫
        'VALUE.SET': { actions: ['setValue'] },
        'VALUE.STEP': { guard: 'canInteract', actions: ['stepValue'] },
        'VALUE.TO_MIN': { guard: 'canInteract', actions: ['toMin'] },
        'VALUE.TO_MAX': { guard: 'canInteract', actions: ['toMax'] },
        'ITEM.SELECT': { guard: 'canInteract', actions: ['setValue', 'setFocused'] },
        // 只读时焦点仍会落上去，锚点如实跟随
        'ITEM.FOCUS': { actions: ['setFocused'] },
        'ITEM.HOVER': { guard: 'canInteract', actions: ['setHovered'] },
        // 收起预览不设守卫，悬停途中被禁用也要收得回来
        'HOVER.CLEAR': { actions: ['clearHovered'] },
        'CONTROL.BLUR': { actions: ['clearFocused'] },
        // 按压通道：星按序号记按住的那一颗；禁用或只读不进，松开不动预览
        'PRESS.START': { guard: 'canInteract', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
      },
    },
  },
  implementations: {
    guards: {
      canInteract: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    actions: {
      // 记下正按住的星
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一颗星的松开不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      // 整条评分带转入禁用或只读后，替被按住的星松开
      releaseWhenInert: ({ context, prop }) => {
        if (prop('disabled') || prop('readOnly'))
          context.set('pressedValue', null)
      },

      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        params.context.reset('hoveredValue')
      },

      // 写入评分：先钉到合法档位；点选当前档位再点一次就清零
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET' && e.type !== 'ITEM.SELECT')
          return
        const next = clampRating(e.value, prop('count'), prop('allowHalf'))
        // 再点当前档位即清零（clearable，默认开）；命令式 VALUE.SET 不走这条
        if (e.type === 'ITEM.SELECT' && (prop('clearable') ?? true) && next === context.get('value')) {
          context.set('value', 0)
          return
        }
        context.set('value', next)
      },
      // 键盘走一档：已在最低档再往下走清零（clearable），否则按档位上下
      stepValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.STEP')
          return
        const current = context.get('value')
        const step = ratingStep(prop('allowHalf'))
        // clearable（默认开）：已在最低档再往下走一步即清零，键盘也能清
        if ((prop('clearable') ?? true) && e.direction === -1 && current > 0 && current <= step) {
          context.set('value', 0)
          return
        }
        context.set('value', stepRating(current, e.direction, prop('count'), prop('allowHalf')))
      },
      toMin: ({ context, prop }) => {
        const max = ratingMax(prop('count'))
        context.set('value', max <= 0 ? 0 : Math.min(ratingStep(prop('allowHalf')), max))
      },
      toMax: ({ context, prop }) => {
        context.set('value', ratingMax(prop('count')))
      },
      // 悬停预览：钉到合法档位后写入
      setHovered: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEM.HOVER')
          return
        context.set('hoveredValue', clampRating(e.value, prop('count'), prop('allowHalf')))
      },
      // 先看有没有预览再清：cell 初值是 undefined，无条件写 null 会在"指针只是路过外壳"
      // 这种什么都没发生的时候白发一次 onHoverChange(null)
      clearHovered: ({ context }) => {
        // 本来没有预览：不写，免得白发一次变更通知
        if (context.get('hoveredValue') != null)
          context.set('hoveredValue', null)
      },
      // 记下焦点锚点：点选时半档取承载它的那颗星
      setFocused: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.FOCUS')
          context.set('focusedValue', e.index)
        // 选中值可能是半档（2.5），而锚点要的是承载它的那颗星（第 3 颗）
        else if (e.type === 'ITEM.SELECT')
          context.set('focusedValue', Math.ceil(e.value))
      },
      clearFocused: ({ context }) => context.set('focusedValue', null),
    },
  },
})
