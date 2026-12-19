/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 时间选择器与时间范围选择器的机器在浮层骨架（shared/overlay/picker-machine）之上共有的那一层：编辑守卫、快捷选项收起判定、
// 落点意图与焦点锚点的清理，以及分段输入那四条动作（加减、敲数字、清段、上下午）。
// 单值与区间只差「改的是哪一端的草稿、改完怎么落回去」，由参数给出；值模型与浮层里的选中、聚焦留在各自机器里。

import type { ActionFn, GuardFn, MachineSchema, Params } from '@xihan-ui/core'
import type { TimeDayPeriod, TimeDraft, TimeGranularity, TimeHourCycle, TimeSegmentType } from '../../time-field/time-field.types'
import { appendSegmentDigit, clearTimeSegment, cycleTimeSegment, resolveHourCycle, segmentRange, setTimeDayPeriod, setTimeSegment } from '../../time-field'

/** 两台时间选择器的公共 schema 下界：只钉 props 与 context 里这一层读写的那几项。 */
export interface TimePickerBaseSchema extends MachineSchema {
  props: {
    disabled?: boolean
    readOnly?: boolean
    hourCycle?: TimeHourCycle
    locale?: string
    granularity?: TimeGranularity
  }
  context: {
    typeBuffer: string
    focusIntent: 'selected' | 'first' | 'last'
    focusedSegment: unknown
    focusedColumn: unknown
    focusedItem: string | null
  }
}

/** 分段输入的四种事件；区间版另带 index，指明改的是哪一端（区间机器把 E 收窄成自己那份，index 必填）。 */
export type TimePickerSegmentEvent
  = | { type: 'SEGMENT.STEP', segment: TimeSegmentType, delta: 1 | -1, index?: 0 | 1 }
    | { type: 'SEGMENT.DIGIT', segment: TimeSegmentType, digit: string, index?: 0 | 1 }
    | { type: 'SEGMENT.CLEAR', segment: TimeSegmentType, index?: 0 | 1 }
    | { type: 'SEGMENT.PERIOD', period: TimeDayPeriod, index?: 0 | 1 }

/** 这一层的动作读到的其余事件。 */
type TimePickerBaseEvent
  = | TimePickerSegmentEvent
    | { type: 'OPEN' | 'TOGGLE', focus?: 'selected' | 'first' | 'last' }
    | { type: 'VALUE.SET', src?: string }

/** 此刻的时制：作者给了就用，没给按 locale 推断。 */
export function timePickerHourCycle<S extends TimePickerBaseSchema>(params: Pick<Params<S>, 'prop'>): TimeHourCycle {
  return resolveHourCycle(params.prop('hourCycle'), params.prop('locale'))
}

/** 两台逐字相同的守卫：能不能改值、这一次写值该不该收起浮层。 */
export function timePickerBaseGuards<S extends TimePickerBaseSchema>(): Record<'canEdit' | 'closesOnPreset', GuardFn<S>> {
  return {
    // 只读仍可展开、可在列里走，只是改不动值
    canEdit: ({ prop }) => !prop('disabled') && !prop('readOnly'),
    /** 这一次写值来自快捷选项：整份时间已经定了，浮层该收起。 */
    closesOnPreset: ({ event }) => {
      const e = event.current() as TimePickerBaseEvent
      return e.type === 'VALUE.SET' && e.src === 'preset'
    },
  }
}

/**
 * 两台共用的动作：落点意图、焦点锚点的清理与分段输入四条。分段输入每一条都直接调 time-field 导出的纯函数，
 * 改完的草稿经 commit 落回去——单值写值，区间按端写。
 */
export function timePickerBaseActions<S extends TimePickerBaseSchema, E extends TimePickerSegmentEvent = TimePickerSegmentEvent>(options: {
  /** 这一次分段输入改的是哪一份草稿（区间按事件里的 index 取那一端）。 */
  draftOf: (params: Params<S>, event: E) => TimeDraft
  /** 改完的草稿怎么落回去：先落缓冲、再落值。 */
  commit: (params: Params<S>, event: E, next: TimeDraft) => void
}): Record<'setFocusIntent' | 'clearFocusedItem' | 'clearFocusedSegment' | 'stepSegment' | 'typeDigit' | 'clearSegment' | 'setPeriod', ActionFn<S>> {
  const { draftOf, commit } = options
  return {
    // 展开 / 切换时记下焦点要去哪：事件带了 focus 就用它，缺省落到选中项
    setFocusIntent: ({ context, event }) => {
      const e = event.current() as TimePickerBaseEvent
      if (e.type === 'OPEN' || e.type === 'TOGGLE')
        context.set('focusIntent', e.focus ?? 'selected')
    },

    clearFocusedItem: ({ context }) => {
      context.set('focusedColumn', null)
      context.set('focusedItem', null)
    },

    clearFocusedSegment: ({ context }) => {
      context.set('focusedSegment', null)
      context.set('typeBuffer', '')
    },

    // 上下键加减一段（SEGMENT.STEP）：在该段取值范围内循环，改完经 commit 写回
    stepSegment: (params) => {
      const e = params.event.current() as E
      if (e.type !== 'SEGMENT.STEP')
        return
      // 加减是另一种输入方式，之前敲了一半的数字作废
      params.context.set('typeBuffer', '')
      commit(params, e, cycleTimeSegment(draftOf(params, e), e.segment, e.delta, timePickerHourCycle(params)))
    },

    // 直填数字（SEGMENT.DIGIT）：数字先进缓冲，凑成合法值才写到段上
    typeDigit: (params) => {
      const e = params.event.current() as E
      if (e.type !== 'SEGMENT.DIGIT')
        return
      const hourCycle = timePickerHourCycle(params)
      const result = appendSegmentDigit(
        params.context.get('typeBuffer'),
        e.digit,
        segmentRange(e.segment, hourCycle),
      )
      params.context.set('typeBuffer', result.buffer)
      // 还凑不成合法值时只记着，不往段上落
      if (result.value == null)
        return
      commit(params, e, setTimeSegment(draftOf(params, e), e.segment, result.value, hourCycle))
    },

    // 清掉一段（SEGMENT.CLEAR）：同时清空敲了一半的缓冲
    clearSegment: (params) => {
      const e = params.event.current() as E
      if (e.type !== 'SEGMENT.CLEAR')
        return
      params.context.set('typeBuffer', '')
      commit(params, e, clearTimeSegment(draftOf(params, e), e.segment))
    },

    // 直接指定上午 / 下午（SEGMENT.PERIOD）
    setPeriod: (params) => {
      const e = params.event.current() as E
      if (e.type !== 'SEGMENT.PERIOD')
        return
      params.context.set('typeBuffer', '')
      commit(params, e, setTimeDayPeriod(draftOf(params, e), e.period))
    },
  }
}
