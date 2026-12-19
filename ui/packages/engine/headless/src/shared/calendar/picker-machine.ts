/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 日期选择器与日期范围选择器的机器在浮层骨架（shared/overlay/picker-machine）之上共有的那一层：
// 聚焦日与钻层两个 cell，以及读写它们、表单重置时一并复位的动作。值模型（单值 / 多选 vs 区间）留在各自机器里。
// 注意不能复用日历自己的 calendarBaseContext：这里的聚焦日不受控、钻层也没有 defaultActiveView，每次展开都拨回去。

import type { ActionFn, Bindable, ContextParams, MachineSchema } from '@xihan-ui/core'
import type { CalendarGranularity, CalendarView } from './grid'
import type { CalendarViewChangeDetails } from './types'
import { resetDeclaredValue } from '@xihan-ui/core'
import { getLocalTimeZone, today } from '@xihan-ui/core/date'

/** 两台日期选择器的公共 schema 下界：只钉 props 与 context 里这一层读写的那几项。 */
export interface DatePickerBaseSchema extends MachineSchema {
  props: {
    value?: unknown
    defaultValue?: unknown
    timeZone?: string
    granularity?: CalendarGranularity
    activeView?: CalendarView
    defaultFocusedValue?: string
    onFocusedValueChange?: (details: { focusedValue: string }) => void
    onActiveViewChange?: (details: CalendarViewChangeDetails) => void
  }
  context: {
    value: string[]
    focusedValue: string | null
    activeView: CalendarView
  }
}

/** 这一层的动作读到的两种事件。 */
type DatePickerBaseEvent
  = | { type: 'FOCUSED.SET', value: string }
    | { type: 'VIEW.SET', activeView: CalendarView }

/** 聚焦日与钻层两个 cell；机器在 context 里摊开。 */
export function datePickerBaseContext<S extends DatePickerBaseSchema>(
  { prop, cell }: Pick<ContextParams<S>, 'prop' | 'cell'>,
): { focusedValue: Bindable<string | null>, activeView: Bindable<CalendarView> } {
  return {
    // 聚焦日不受控，onFocusedValueChange 只作对外重画通知
    focusedValue: cell<string | null>(() => ({
      defaultValue: prop('defaultFocusedValue') ?? null,
      // 聚焦日清成 null 时不通知，只通知具体的某一天
      onChange: (focusedValue) => {
        if (focusedValue != null)
          prop('onFocusedValueChange')?.({ focusedValue })
      },
    })),
    // 人钻到了哪一层。缺省即作者要挑的那一档，每次展开都拨回去
    activeView: cell<CalendarView>(() => ({
      value: prop('activeView'),
      defaultValue: prop('granularity') ?? 'day',
      onChange: activeView => prop('onActiveViewChange')?.({ activeView }),
    })),
  }
}

/** 两台逐字相同的动作：表单重置、聚焦日与钻层的写入、展开时的复位与落点。 */
export function datePickerBaseActions<S extends DatePickerBaseSchema>(options: {
  /** 选中值里排在最前的那一天（只要日期段）；没有选中返回 null。单值与区间取法不同。 */
  firstDate: (values: readonly string[]) => string | null
}): Record<'resetToDefault' | 'setFocusedValue' | 'setActiveView' | 'resetActiveView' | 'focusSelectedDay', ActionFn<S>> {
  return {
    resetToDefault: (params) => {
      resetDeclaredValue(params, 'value', 'value', 'defaultValue')
      params.context.reset('focusedValue')
    },

    // 写入聚焦日（只处理 FOCUSED.SET）
    setFocusedValue: ({ context, event }) => {
      const e = event.current() as DatePickerBaseEvent
      if (e.type === 'FOCUSED.SET')
        context.set('focusedValue', e.value)
    },

    // 写入钻到的那一层（只处理 VIEW.SET）
    setActiveView: ({ context, event }) => {
      const e = event.current() as DatePickerBaseEvent
      if (e.type === 'VIEW.SET')
        context.set('activeView', e.activeView)
    },

    /** 展开那一刻回到作者要的那一档：上次钻上去看年份，这次展开不该还停在十年格上。 */
    resetActiveView: ({ context, prop }) => {
      context.set('activeView', prop('granularity') ?? 'day')
    },

    /**
     * 展开那一刻把聚焦日拉回当前选中值；没有选中就落作者给的起始页，再没有才落到今天。
     * showTime 下选中值带时刻，聚焦日只要日期段：日历按日期比对格子。
     */
    focusSelectedDay: ({ context, prop }) => {
      const first = options.firstDate(context.get('value'))
      context.set('focusedValue', first ?? prop('defaultFocusedValue') ?? today(prop('timeZone') ?? getLocalTimeZone()).toString())
    },
  }
}
