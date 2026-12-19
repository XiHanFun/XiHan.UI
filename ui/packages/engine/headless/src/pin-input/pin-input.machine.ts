/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { PinInputSchema, PinInputType } from './pin-input.types'
import { focusSafely, resetDeclaredValue, setup } from '@xihan-ui/core'
import { sameArray } from '../shared/collection/array'
import { clampIndex } from '../shared/number'
import { pinInputCellId } from './pin-input.anatomy'

const { createMachine } = setup<PinInputSchema>()

/** 默认格数。 */
export const PIN_INPUT_LENGTH = 6

/**
 * 每类字符的准入表。刻意用不带 g 标志的单字符正则：
 * 带 g 的正则在 test 之间会带着 lastIndex 走，同一份实例被复用时结果时对时错。
 */
const PIN_PATTERNS: Record<PinInputType, RegExp> = {
  numeric: /^\d$/,
  alphabetic: /^[a-z]$/i,
  alphanumeric: /^[a-z0-9]$/i,
}

/**
 * 一格接受哪些字符。给了 pattern 就用它：补上首尾锚与 u 标志后整格匹配，
 * 于是作者写 `[0-9A-Fa-f]` 这样一段就够，不必自己写锚点。
 * 写坏了（编不成正则）退回 type 的准入表——准入判据编不出来时收紧到默认档，
 * 比放行一切安全。
 */
export function pinCharPattern(type: PinInputType = 'numeric', pattern?: string): RegExp {
  const fallback = PIN_PATTERNS[type] ?? PIN_PATTERNS.numeric
  // 没给 pattern：只按 type 的准入表
  if (!pattern)
    return fallback
  // 给了 pattern：编成整格匹配的正则；写坏了编不出来就落到下面的回退
  try {
    // u 标志：sanitizePin 按码点切分，一个"字符"可能是代理对，不带 u 匹不上
    return new RegExp(`^(?:${pattern})$`, 'u')
  }
  catch {
    return fallback
  }
}

/** 按准入表过滤字符：不接受的直接丢弃，按码点展开后保序拼回（代理对不会被劈成半个字符）。 */
export function sanitizePin(raw: string, type: PinInputType = 'numeric', pattern?: string): string {
  const accept = pinCharPattern(type, pattern)
  return [...raw].filter(char => accept.test(char)).join('')
}

/** 格数归一：非正数与非整数都退回默认值。 */
export function pinLength(length: number | undefined): number {
  // 没给、不是有限数或小于 1：用默认格数
  if (length == null || !Number.isFinite(length) || length < 1)
    return PIN_INPUT_LENGTH
  return Math.floor(length)
}

/**
 * 值归一到 length：短了补空串、长了截断，且每格只留首字符（读写两侧都过这一道）。
 * 这里不按 type 过滤——受控值是宿主说了算的，读的时候擅自改写会让界面与宿主各说各话。
 */
export function padPinValue(value: readonly string[] | undefined, length: number): string[] {
  const out: string[] = []
  // 取满 length 格：缺的补空串，每格只留首字符
  for (let i = 0; i < length; i++)
    out.push((value?.[i] ?? '').slice(0, 1))
  return out
}

/** 每格都填上了。空数组不算填满。 */
export function isPinComplete(value: readonly string[]): boolean {
  return value.length > 0 && value.every(char => char !== '')
}

/** 第一个还空着的格子的下标；每格都填上了得 -1。 */
export function firstEmptyPinIndex(value: readonly string[]): number {
  return value.findIndex(char => char === '')
}

/**
 * 落焦裁定：按顺序录入时焦点不许越过第一个空格。
 *
 * 还有空格时取「点的那一格」与「第一个空格」里靠前的那个，填满后原样返回（任意格都可落焦，
 * 改哪一位都行）。下标一并夹进 [0, 格数-1]。
 *
 * 结果自身再算一次仍是它自己（min(x, 空格) 里 x 已不大于空格），所以按裁定搬焦点不会来回弹。
 */
export function pinFocusTarget(value: readonly string[], index: number): number {
  // 没有任何格子：落点只能是 0
  if (value.length === 0)
    return 0
  const clamped = clampIndex(index, value.length)
  const firstEmpty = firstEmptyPinIndex(value)
  return firstEmpty < 0 ? clamped : Math.min(clamped, firstEmpty)
}

/** 逐格比内容，供 cell 的 isEqual 用。数组每次都是新引用，不比内容的话值没变也会通知一遍。 */
export function samePinValue(a: readonly string[], b: readonly string[] | undefined): boolean {
  return sameArray(a, b)
}

/** 把格值数组包成 onValueChange 与 onValueComplete 的载荷：数组本身加拼接后的字符串。 */
function detailsOf(value: string[]): { value: string[], valueAsString: string } {
  return { value, valueAsString: value.join('') }
}

/**
 * 值的唯一写入口：与旧值不同才落，落完再判是否刚好填满。
 * 完成回调挂在这里而不是单独一个动作，是为了拿得到"写之前"的值——没有它就分不清
 * "这一次填满了"与"本来就满着又写了一遍同样的值"，blurOnComplete 会因此在用户每敲一下末格时都把焦点抢走。
 */
function commitValue(params: Params<PinInputSchema>, next: string[]): void {
  const { context, prop } = params
  const length = pinLength(prop('length'))
  const prev = padPinValue(context.get('value'), length)
  // 与旧值逐格相同：不写也不通知
  if (samePinValue(prev, next))
    return
  context.set('value', next)
  // 新值刚好填满：通知完成（相同的值已在上面拦掉，走到这里说明这次才填满）
  if (isPinComplete(next))
    prop('onValueComplete')?.(detailsOf(next))
}

/**
 * 写完值顺带裁定锚点，且只按刚写下的 `next` 裁，不回读 context：受控时 context 里的值直读宿主的
 * prop，宿主把值写回要等它自己重渲，此刻回读拿到的仍是写之前那份——按它裁，第一个空格还是
 * 刚填过的这一格，焦点就停在原地不走，用户得再敲一下才跳格。
 */
function anchorAfterWrite(params: Params<PinInputSchema>, next: string[], index: number): void {
  const { context, prop } = params
  // 开了 blurOnComplete 且已填满：锚点置 -1，焦点交出去
  if (prop('blurOnComplete') && isPinComplete(next)) {
    context.set('focusedIndex', -1)
    return
  }
  context.set('focusedIndex', pinFocusTarget(next, index))
}

/**
 * 焦点落到某一格时的裁定：按顺序录入时越不过第一个空格。只读与禁用点哪格就是哪格——
 * 值本来就改不动，再把焦点往回拽只会挡住读与复制。
 */
function focusRuling(params: Params<PinInputSchema>, index: number): number {
  const { context, prop } = params
  // 禁用与只读：点哪格就是哪格，不按顺序拦
  if (prop('disabled') || prop('readOnly'))
    return index
  return pinFocusTarget(padPinValue(context.get('value'), pinLength(prop('length'))), index)
}

/** 值存在 context 的 cell 里由其收口受控/非受控；机器只有一个状态，逻辑全在 context 与 actions。 */
export const pinInputMachine = createMachine({
  name: 'pin-input',
  context: ({ prop, cell }) => ({
    value: cell<string[]>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? [],
      // 逐格比内容而不是比引用，值原样不动时不通知宿主
      isEqual: samePinValue,
      onChange: value => prop('onValueChange')?.(detailsOf(value)),
    })),
    // 焦点锚点，只服务 data-focus 标记
    focusedIndex: cell<number>(() => ({ defaultValue: -1 })),
  }),
  initialState: () => 'idle',
  // 启动前格子就可能拿到了焦点，那一下连接层没接，启动时补上
  entry: ['adoptFocus'],
  // 值一变就核对锚点：宿主改写受控值、setValue / clear、表单重置都不经过逐格编辑那一路，
  // 没人替它们挪锚点与焦点
  watch: ({ track, context, action }) => {
    track([context.dep('value')], () => action(['reanchorToFirstEmpty']))
  },
  // 表单重置从任何状态都要认，所以挂根级。不设禁用/只读守卫：原生表单的重置算法
  // 不看这两个标志，禁用的字段一样回落点；要拦是表单那侧 preventDefault 的事
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
  },
  states: {
    // 唯一的状态：编辑逻辑全在 context 与 actions 里，各事件只改值与焦点锚点
    idle: {
      // 省略 target：只跑 actions，不换状态
      on: {
        'VALUE.SET': { actions: ['setValue'] },
        'VALUE.FILL': { guard: 'canEdit', actions: ['fillValue'] },
        'VALUE.CLEAR_AT': { guard: 'canEdit', actions: ['clearValueAt'] },
        'VALUE.CLEAR': { actions: ['clearValue'] },
        'INPUT.FOCUS': { actions: ['setFocusedIndex'] },
        'INPUT.BLUR': { actions: ['clearFocusedIndex'] },
      },
    },
  },
  implementations: {
    guards: {
      // 挡住绕过原生 disabled / readonly、直接派事件那一路
      canEdit: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    actions: {
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 整份替换值：来自宿主或 api.setValue，按准入表过滤后写入
      setValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.SET')
          return
        const length = pinLength(params.prop('length'))
        const type = params.prop('type') ?? 'numeric'
        const pattern = params.prop('pattern')
        // 整份替换按准入表过滤，不接受的字符留下空格子
        const next = padPinValue(e.value, length).map(char => sanitizePin(char, type, pattern))
        commitValue(params, next)
      },
      // 把一段字符从落点格起逐格铺开，写完把锚点移到紧接着的下一格
      fillValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.FILL')
          return
        const length = pinLength(params.prop('length'))
        const type = params.prop('type') ?? 'numeric'
        const next = padPinValue(params.context.get('value'), length)
        // 从落点起逐格铺到末格，多出来的字符丢掉
        const chars = [...sanitizePin(e.value, type, params.prop('pattern'))]
        // 从落点格起写到末格为止，超出格数的字符丢掉
        for (let i = 0; i < chars.length && e.index + i < length; i++)
          next[e.index + i] = chars[i]!
        commitValue(params, next)
        // 铺完落到紧接着的下一格；值没变（选中后又敲了同一个字符）也照走，敲一下就该跳一格
        anchorAfterWrite(params, next, e.index + chars.length)
      },
      // 清掉指定的一格，锚点停在这一格上
      clearValueAt: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.CLEAR_AT')
          return
        const length = pinLength(params.prop('length'))
        const next = padPinValue(params.context.get('value'), length)
        // 下标越界：忽略
        if (e.index < 0 || e.index >= length)
          return
        next[e.index] = ''
        commitValue(params, next)
        // 清掉的那一格随即成为第一个空格，锚点就停在它上面：清本格时焦点不动，
        // 空格上退格清上一格时焦点随之退回
        anchorAfterWrite(params, next, e.index)
      },
      clearValue: (params) => {
        commitValue(params, padPinValue([], pinLength(params.prop('length'))))
      },
      // 某一格拿到焦点：按录入顺序裁定锚点
      setFocusedIndex: (params) => {
        const e = params.event.current()
        if (e.type !== 'INPUT.FOCUS')
          return
        // 锚点已经在这一格上就不再裁：这是值刚写完时挪过来的锚点，连接层照着它搬了焦点，
        // 焦点事件跟着到达。此刻受控值可能还没写回，按它再裁一次会把焦点拽回刚填过的格子
        if (params.context.get('focusedIndex') === e.index)
          return
        params.context.set('focusedIndex', focusRuling(params, e.index))
      },
      clearFocusedIndex: ({ context }) => context.set('focusedIndex', -1),
      /**
       * 启动时焦点已经停在某一格上（作者在机器启动前聚焦了刚渲出的格子，连接层那一下没接）：
       * 照逐格聚焦的裁定记下锚点，越过第一个空格的连同焦点一起收回来。焦点不在组里时不动。
       */
      adoptFocus: (params) => {
        const { context, prop, scope } = params
        const active = scope.getActiveElement()
        // 当前页面没有聚焦元素：无事可做
        if (!active)
          return
        const length = pinLength(prop('length'))
        let index = -1
        // 找出焦点正停在第几格；不在本组里就保持 -1
        for (let i = 0; i < length && index < 0; i++) {
          // 逐格比对 DOM：哪一格就是当前聚焦元素
          if (scope.getById(pinInputCellId(scope, i)) === active)
            index = i
        }
        // 焦点不在本组：不动
        if (index < 0)
          return
        const target = focusRuling(params, index)
        // 先记锚点再搬焦点：新格的聚焦事件到达时锚点已在它身上，连接层照着它搬不会再动
        context.set('focusedIndex', target)
        // 焦点所在格没越过第一个空格：不用搬
        if (target === index)
          return
        const next = scope.getById(pinInputCellId(scope, target))
        // 目标格已渲染才搬焦点
        if (next)
          focusSafely(next, { select: true })
      },
      /**
       * 值整份变了而焦点正停在组里时，把越过第一个空格的锚点连同焦点一起收回来。不收的话焦点留在
       * 一格还轮不到的格子上，接着敲的第一个字符落进去、之后才被拨回首格，整串就错了位。
       *
       * 逐格编辑写值时已按刚写下的值裁过锚点，这里再裁一次仍是它（裁定是幂等的），不会动。
       * 焦点不在组里时不碰：外面的写入不该把焦点抢进来。
       */
      reanchorToFirstEmpty: ({ context, prop, scope }) => {
        const index = context.get('focusedIndex') ?? -1
        // 没有锚点，或整组只读、禁用：不处理
        if (index < 0 || prop('disabled') || prop('readOnly'))
          return
        const target = pinFocusTarget(padPinValue(context.get('value'), pinLength(prop('length'))), index)
        // 锚点已在合法位置：不用动
        if (target === index)
          return
        // 锚点只是记账：DOM 焦点已经不在这一格上（宿主挪走了、格子换掉了）就不去抢
        const current = scope.getById(pinInputCellId(scope, index))
        const next = scope.getById(pinInputCellId(scope, target))
        // 旧格或新格节点缺失，或焦点已不在旧格上：不去抢
        if (!current || !next || scope.getActiveElement() !== current)
          return
        // 先挪锚点再搬焦点：旧格的失焦与新格的聚焦随搬动同步到达，锚点已在新格上，两边都不会再改它
        context.set('focusedIndex', target)
        focusSafely(next, { select: true })
      },
    },
  },
})
