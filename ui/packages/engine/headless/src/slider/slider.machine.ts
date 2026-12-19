/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SliderPoint, SliderSchema } from './slider.types'
import { resetDeclaredValue, setup } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { sameArray } from '../shared/collection/array'
import { clamp, clampIndex } from '../shared/number'
import { closestThumb, normalizeMarkValues, pointToValue, setThumbValue, shiftThumbValues, snapToMarkValues, snapToStep, stepMarkValue } from './slider.geometry'

const { createMachine } = setup<SliderSchema>()

export const SLIDER_MIN = 0
export const SLIDER_MAX = 100
export const SLIDER_STEP = 1

type Props = SliderSchema['props']
type PropReader = <K extends keyof Props>(key: K) => Props[K]

interface Bounds {
  min: number
  max: number
  step: number
  minStepsBetweenThumbs?: number
  /** 只认刻度落点时的刻度值表；未开 snapToMarks 时缺席。 */
  markValues?: number[]
}

type AxisBounds = Bounds & Pick<Props, 'orientation' | 'dir' | 'inverted'>

/** 区间与步长的缺省收在一处。 */
function bounds(prop: PropReader): Bounds {
  const min = prop('min') ?? SLIDER_MIN
  const max = prop('max') ?? SLIDER_MAX
  return {
    min,
    max,
    step: prop('step') ?? SLIDER_STEP,
    minStepsBetweenThumbs: prop('minStepsBetweenThumbs'),
    markValues: prop('snapToMarks') ? normalizeMarkValues(prop('marks') ?? [], min, max) : undefined,
  }
}

/** 换算坐标还要知道朝向：竖直轨道与 RTL 下屏幕坐标与值是反着走的。 */
function axis(prop: PropReader): AxisBounds {
  return { ...bounds(prop), orientation: prop('orientation'), dir: prop('dir'), inverted: prop('inverted') }
}

/**
 * 整组赋值前先归位：逐个吸到 step 网格并夹进区间，再从左往右按 minStepsBetweenThumbs 顶开。
 * 值一旦交叉，thumbBounds 会给出上下颠倒的区间，那两个滑块从此推不动。
 */
function normalizeValues(values: readonly number[], o: Bounds): number[] {
  const gap = (o.minStepsBetweenThumbs ?? 0) * o.step
  const out: number[] = []
  // 从左往右归位：吸到步长（有刻度时再吸刻度），并不得小于前一个拇指加最小间隔
  for (let i = 0; i < values.length; i++) {
    const stepped = snapToStep(values[i]!, o.min, o.max, o.step)
    const snapped = o.markValues?.length ? snapToMarkValues(stepped, o.markValues) : stepped
    const lower = i > 0 ? out[i - 1]! + gap : o.min
    out.push(clamp(snapped, lower, o.max))
  }
  return out
}

export const sliderMachine = createMachine({
  name: 'slider',
  context: ({ prop, cell }) => ({
    // 值是数组，走 cell 原生受控：单滑块是长度 1 的数组，与多滑块同一条路。
    // 受控读与初值都过归一化：吸 step/刻度、按邻居顺序归位，与 VALUE.SET 同一套口径
    value: cell<number[]>(() => ({
      value: prop('value') ? normalizeValues(prop('value')!, bounds(prop)) : undefined,
      defaultValue: normalizeValues(prop('defaultValue') ?? [prop('min') ?? SLIDER_MIN], bounds(prop)),
      // 数组每帧都是新引用，默认的 Object.is 会把"没变"也判成变了
      isEqual: sameArray,
      // 通知必须挂在 cell 上：受控时 set 不写内部值，只有这条回调能把用户意图送出去
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    activeIndex: cell<number>(() => ({ defaultValue: 0 })),
    following: cell<boolean>(() => ({ defaultValue: false })),
    dragMode: cell<SliderSchema['context']['dragMode']>(() => ({ defaultValue: null })),
    rangeOrigin: cell<SliderSchema['context']['rangeOrigin']>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    getTrackEl: () => null,
  }),
  initialState: () => 'idle',
  // 键盘推动从哪个状态发出都一样（拖动期间也可能有键盘事件），因此挂根级
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    // 命令式赋值与用户推动共用同一道守卫，禁用/只读期间值不变
    'VALUE.SET': { guard: 'canDrag', actions: ['setValue'] },
    'THUMB.STEP': { guard: 'canDrag', actions: ['setActiveIndex', 'stepThumb'] },
    'THUMB.TO_MIN': { guard: 'canDrag', actions: ['setActiveIndex', 'thumbToMin'] },
    'THUMB.TO_MAX': { guard: 'canDrag', actions: ['setActiveIndex', 'thumbToMax'] },
    'THUMB.SET': { guard: 'canDrag', actions: ['setActiveIndex', 'setThumb'] },
    'THUMB.FOCUS': { actions: ['setActiveIndex'] },
  },
  states: {
    // 空闲：等待按下。按下成功进入 dragging
    idle: {
      on: {
        // 按下就先跳过去：点轨道任意位置，最近的滑块应当当场跟过来，而不是等拖动
        'DRAG.START': { guard: 'canDrag', target: 'dragging', actions: ['grabNearestThumb'] },
      },
    },
    // 拖动中：指针会话接管移动与抬起，抬起回到 idle 并发一次收尾通知
    dragging: {
      effects: ['trackPointer'],
      on: {
        'DRAG.MOVE': { actions: ['dragThumb'] },
        // 收尾通知只在这里发一次，拖动途中 onValueChange 已连发多次
        'DRAG.END': { target: 'idle', actions: ['invokeChangeEnd', 'clearDrag'] },
      },
    },
  },
  implementations: {
    guards: {
      canDrag: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    },
    actions: {
      resetToDefault: params => void resetDeclaredValue(params, 'value', 'value', 'defaultValue'),

      // 命令式整组赋值：先归位再写入
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeValues(e.value, bounds(prop)))
      },
      // 带下标的事件一律先过这里，后面几个动作直接读 activeIndex，不再碰事件上的原值
      setActiveIndex: ({ context, event }) => {
        const e = event.current()
        // 事件带下标的先记成活动拇指，下标收进合法范围
        if ('index' in e && typeof e.index === 'number')
          context.set('activeIndex', clampIndex(e.index, context.get('value').length))
      },
      // 键盘推动一步：只认刻度落点时走下一档刻度，否则按 step 或 largeStep 加减，再由 setThumbValue 夹进邻居允许的范围
      stepThumb: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'THUMB.STEP')
          return
        const o = bounds(prop)
        const size = e.large ? (prop('largeStep') ?? o.step * 10) : o.step
        const values = context.get('value')
        const index = context.get('activeIndex')
        const current = values[index] ?? o.min
        // 只认刻度落点时键盘走「下一档刻度」，否则加完一步吸附会弹回原地
        const target = o.markValues?.length
          ? stepMarkValue(current, e.direction, o.markValues)
          : current + e.direction * size
        context.set('value', setThumbValue(values, index, target, o))
      },
      // 把活动拇指推到它允许的最小值
      thumbToMin: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'THUMB.TO_MIN')
          return
        const o = bounds(prop)
        context.set('value', setThumbValue(context.get('value'), context.get('activeIndex'), o.min, o))
      },
      // 把活动拇指推到它允许的最大值
      thumbToMax: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'THUMB.TO_MAX')
          return
        const o = bounds(prop)
        context.set('value', setThumbValue(context.get('value'), context.get('activeIndex'), o.max, o))
      },
      // 把活动拇指设成指定值（点刻度文案时用）
      setThumb: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'THUMB.SET')
          return
        const o = bounds(prop)
        context.set('value', setThumbValue(context.get('value'), context.get('activeIndex'), e.value, o))
      },
      // 轨道矩形在事件发生的那一刻现量：connect 不许读 DOM，量尺子这件事只能落在这里
      // 按下：把指针位置换算成值，整段平移或让最近的拇指跳到该处
      grabNearestThumb: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.START')
          return
        const target = valueAtPoint(e.point, refs.get('getTrackEl')(), axis(prop))
        // 轨道还没就位：这一下不动
        if (target == null)
          return
        const values = context.get('value')
        const o = bounds(prop)
        // 按在两端拇指之间的轨道上：整段一起平移，按下这一下不动任何拇指
        if (prop('draggableRange') && !o.markValues?.length && !e.onThumb && values.length > 1
          && target > Math.min(...values) && target < Math.max(...values)) {
          context.set('dragMode', 'range')
          context.set('rangeOrigin', { pointer: target, values: [...values] })
          return
        }
        const index = closestThumb(values, target)
        context.set('dragMode', 'thumb')
        context.set('activeIndex', index)
        context.set('value', setThumbValue(values, index, target, o))
      },
      // 拖动中的移动：整段平移时按按下时的原始值整体位移，否则活动拇指跟着指针
      dragThumb: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.MOVE')
          return
        // 一挪动就跟手：按下时点到轨道上的那一跳已经交给过渡，之后每一帧都直接落到指针下
        context.set('following', true)
        const target = valueAtPoint(e.point, refs.get('getTrackEl')(), axis(prop))
        // 轨道还没就位：不动
        if (target == null)
          return
        const origin = context.get('rangeOrigin')
        // 整段拖动：位移一律从按下那一刻算起，不逐帧累加；两次落点都吸在同一张网格上，差值是 step 的整数倍
        if (origin) {
          context.set('value', shiftThumbValues(origin.values, target - origin.pointer, bounds(prop)))
          return
        }
        const index = context.get('activeIndex')
        context.set('value', setThumbValue(context.get('value'), index, target, bounds(prop)))
      },
      // 拖动结束：清掉拖动模式、整段平移的起点与跟手标记
      clearDrag: ({ context }) => {
        context.set('dragMode', null)
        context.set('rangeOrigin', null)
        context.set('following', false)
      },
      invokeChangeEnd: ({ context, prop }) => {
        prop('onValueChangeEnd')?.({
          value: [...context.get('value')],
          index: context.get('activeIndex'),
        })
      },
    },
    effects: {
      // 跟手交给指针会话：监听挂在文档上，指针拖出轨道仍要跟手，系统收走指针也会收尾。
      trackPointer: ({ send, refs }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(refs.get('getTrackEl')()),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: () => send({ type: 'DRAG.END' }),
        })
        return () => session.dispose()
      },
    },
  },
})

/** 轨道还没就位（无 DOM 的纯逻辑测试、或首帧还没布局）时返回 null，让调用方原地不动。 */
function valueAtPoint(point: SliderPoint, track: HTMLElement | null, o: AxisBounds): number | null {
  // 轨道节点还没挂上：量不了
  if (!track)
    return null
  return pointToValue(point, track.getBoundingClientRect(), o)
}
