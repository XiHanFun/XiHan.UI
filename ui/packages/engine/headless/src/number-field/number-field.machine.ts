/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { NumberCodec } from '../shared/number'
import type { NumberFieldPressedPart, NumberFieldSchema } from './number-field.types'
import { resetDeclaredValue, setTimeoutEffect, setup } from '@xihan-ui/core'
import { decodeNumber, encodeNumber, normalizeValue, stepValue } from '../shared/number'
import { encodeWithPrecision, resolveNumberFieldPrecision, roundToPrecision } from './number-field.format'

const { createMachine } = setup<NumberFieldSchema>()

/**
 * 值串与数之间的换算：作者的 parse / format，外加提交位数。两个方向都缺省、也没给 precision 时就是原来的 Number() / String()。
 * 给了 precision，组件写回的每个数（步进、取端点、失焦规范化）先四舍五入到这么多位：有 format 时交给它，没有时按位数补齐。
 */
function codecOf(prop: Params<NumberFieldSchema>['prop']): NumberCodec {
  const parse = prop('parse')
  const format = prop('format')
  const precision = resolveNumberFieldPrecision(prop('precision'))
  // 没给 precision：只用作者的 parse / format，缺省回到 Number() / String()
  if (precision === undefined)
    return { parse, format }
  return {
    parse,
    format: format ? value => format(roundToPrecision(value, precision)) : value => encodeWithPrecision(value, precision),
  }
}

/** 非受控初值：给了 precision 就按它写一遍（3 写成 3.00），读不出数的原样留下；受控值按原样显示。 */
function initialValue(prop: Params<NumberFieldSchema>['prop']): string {
  const raw = prop('defaultValue') ?? ''
  // 没给 precision：非受控初值原样使用
  if (resolveNumberFieldPrecision(prop('precision')) === undefined)
    return raw
  const codec = codecOf(prop)
  const n = decodeNumber(raw, codec)
  return Number.isFinite(n) ? encodeNumber(n, codec) : raw
}

export const NUMBER_FIELD_STEP = 1
export const NUMBER_FIELD_CHANGE_DELAY = 300
export const NUMBER_FIELD_CHANGE_INTERVAL = 50
export const NUMBER_FIELD_MIN_CHANGE_INTERVAL = 10

/** 每连发一次，下一次的间隔缩到这一次的多少：按住约 0.5s 后从 50ms 收到 10ms。 */
export const NUMBER_FIELD_CHANGE_ACCELERATION = 0.85

/**
 * 这一侧的按钮此刻能不能按：可编辑且没贴住这一侧的端点；空值时两个方向都还能走（会落到 min 或 0）。
 * 与 connect 里 canIncrement / canDecrement 同一口径——那里决定按钮是否 disabled，这里挡住按压回执。
 */
function canPressTrigger(prop: Params<NumberFieldSchema>['prop'], value: string, part: NumberFieldPressedPart): boolean {
  // 禁用或只读时按钮按不了
  if (prop('disabled') || prop('readOnly'))
    return false
  const n = decodeNumber(value, codecOf(prop))
  // 当前值读不出数（空值）：两个方向都还能走，算可按
  if (!Number.isFinite(n))
    return true
  const bound = part === 'increment' ? prop('max') : prop('min')
  return bound == null || (part === 'increment' ? n < bound : n > bound)
}

export const numberFieldMachine = createMachine({
  name: 'number-field',
  context: ({ prop, cell }) => ({
    // 值住在 cell 里，由 cell 收口受控/非受控
    value: cell<string>(() => ({
      value: prop('value'),
      defaultValue: initialValue(prop),
      onChange: value => prop('onValueChange')?.({ value, valueAsNumber: decodeNumber(value, codecOf(prop)) }),
    })),
    // 按住时的方向，逐实例存在 context 里
    pressDirection: cell<1 | -1>(() => ({ defaultValue: 1 })),
    // 按压通道：被 Space / Enter 或触屏按住的那颗钮；与 spinning（连发）互不牵连，只投影按压面
    pressed: cell<NumberFieldPressedPart | null>(() => ({ defaultValue: null })),
    // 焦点在输入框里：给了 formatOptions 时编辑显示原值、失焦显示格式化文字
    focused: cell<boolean>(() => ({ defaultValue: false })),
  }),
  initialState: () => 'idle',
  // 按住途中转入禁用 / 只读，或值贴到了这一侧的端点：按钮随即 disabled，浏览器不再派 pointerup / keyup，
  // 按压面由机器自己收
  watch: ({ track, prop, context, action }) => {
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('min'), () => prop('max'), context.dep('value')], () => action(['releaseWhenInert']))
  },
  // 步进与取端点在 idle 与 spinning 下行为一致，挂根级
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    // 加减钮的按压通道：只投影按压面，步进由 PRESS.*（指针按住连发）与 click（键盘激活）各走各的
    'TRIGGER.PRESS.START': { guard: 'canPressTrigger', actions: ['startTriggerPress'] },
    'TRIGGER.PRESS.END': { actions: ['endTriggerPress'] },
    'VALUE.SET': { actions: ['setValue'] },
    'VALUE.STEP': { guard: 'canStep', actions: ['stepValue'] },
    'VALUE.TO_MIN': { guard: 'canStep', actions: ['toMin'] },
    'VALUE.TO_MAX': { guard: 'canStep', actions: ['toMax'] },
    'INPUT.FOCUS': { actions: ['markFocused'] },
    'INPUT.BLUR': { actions: ['normalize', 'markBlurred'] },
  },
  states: {
    // idle：没有在连发。PRESS.START 能步进时先走一步再进 spinning；禁用或只读时留在 idle
    idle: {
      on: {
        // 按下先走一步，随后进 spinning 等连发
        'PRESS.START': { guard: 'canStep', target: 'spinning', actions: ['setDirection', 'stepValue'] },
      },
    },
    // spinning：按住加减钮连发中。PRESS.END 回 idle；每个 after.changeInterval 在仍能步进时再走一步
    spinning: {
      effects: ['spin'],
      on: {
        'PRESS.END': { target: 'idle' },
        'after.changeInterval': { guard: 'canStep', actions: ['stepValue'] },
      },
    },
  },
  implementations: {
    guards: {
      canStep: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      canPressTrigger: ({ prop, context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.PRESS.START' && canPressTrigger(prop, context.get('value'), e.part)
      },
    },
    actions: {
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 写入输入框敲出的原始串
      setValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.SET')
          context.set('value', e.value)
      },
      // 记下按住的方向，连发的事件自己不带方向
      setDirection: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressDirection', e.direction)
      },
      // 按一步（或大步）调整当前值：大步取 largeStep，没给就是 10 倍步长，结果夹进 min / max 后写回
      stepValue: ({ context, prop, event }) => {
        const codec = codecOf(prop)
        const e = event.current()
        const step = prop('step') ?? NUMBER_FIELD_STEP
        // 连发事件不带方向，用按下那一刻记下的
        const direction = e.type === 'VALUE.STEP' ? e.direction : context.get('pressDirection')
        const large = e.type === 'VALUE.STEP' && e.large === true
        const size = large ? (prop('largeStep') ?? step * 10) : step
        const next = stepValue(context.get('value'), direction, {
          min: prop('min'),
          max: prop('max'),
          step: size,
          ...codec,
        })
        context.set('value', encodeNumber(next, codec))
      },
      // Home 键：值落到 min，没设 min 就不动
      toMin: ({ context, prop }) => {
        const min = prop('min')
        if (min != null)
          context.set('value', encodeNumber(min, codecOf(prop)))
      },
      // End 键：值落到 max，没设 max 就不动
      toMax: ({ context, prop }) => {
        const max = prop('max')
        if (max != null)
          context.set('value', encodeNumber(max, codecOf(prop)))
      },
      markFocused: ({ context }) => context.set('focused', true),
      markBlurred: ({ context }) => context.set('focused', false),
      // 记下被 Space / Enter 或触屏按住的那颗钮
      startTriggerPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.PRESS.START')
          context.set('pressed', e.part)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endTriggerPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.PRESS.END' && context.get('pressed') === e.part)
          context.set('pressed', null)
      },
      // 按住途中按钮变得不可按：撤掉按压面
      releaseWhenInert: ({ context, prop }) => {
        const pressed = context.get('pressed')
        if (pressed != null && !canPressTrigger(prop, context.get('value'), pressed))
          context.set('pressed', null)
      },
      // 只在失焦时规范化，避免打断输入途中的中间态（如 "1."）；关掉夹取时只补格式，越界值原样留下
      normalize: ({ context, prop }) => {
        const clampOnBlur = prop('clampValueOnBlur') !== false
        const next = normalizeValue(context.get('value'), {
          min: clampOnBlur ? prop('min') : undefined,
          max: clampOnBlur ? prop('max') : undefined,
          ...codecOf(prop),
        })
        // 失焦规范化后值没变就不再写
        if (next !== context.get('value'))
          context.set('value', next)
      },
    },
    effects: {
      // 先等 changeDelay 再按 changeInterval 连发，按住越久间隔越短，逐次收到 minChangeInterval；
      // 下一拍总在这一拍之后才排，同一时刻只有一个定时器，出 spinning 一并撤掉
      spin: ({ send, prop }) => {
        let interval = prop('changeInterval') ?? NUMBER_FIELD_CHANGE_INTERVAL
        const floor = Math.min(interval, prop('minChangeInterval') ?? NUMBER_FIELD_MIN_CHANGE_INTERVAL)
        let stop: VoidFunction
        // 连发的一拍：通知机器步进一次，间隔按加速系数收紧后排下一拍
        const tick = (): void => {
          send({ type: 'after.changeInterval' })
          interval = Math.max(floor, interval * NUMBER_FIELD_CHANGE_ACCELERATION)
          stop = setTimeoutEffect(tick, interval)
        }
        stop = setTimeoutEffect(() => {
          stop = setTimeoutEffect(tick, interval)
        }, prop('changeDelay') ?? NUMBER_FIELD_CHANGE_DELAY)
        return () => stop()
      },
    },
  },
})
