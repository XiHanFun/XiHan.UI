/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { CalendarRangePickerApi, CalendarRangePickerSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { calendarRangePickerMachine, connectCalendarRangePicker } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface CalendarRangePickerContext {
  api: ComputedRef<CalendarRangePickerApi>
  /** 状态机实例，供部件上报 DOM 侧的事实。 */
  service: Service<CalendarRangePickerSchema>
  gridRef: Ref<HTMLElement | null>
  /** 根节点：区间选择到一半时，指针在它之外松开就地收口。 */
  rootRef: Ref<HTMLElement | null>
}

/** 建立区间日历机器：三个变化回调单独传入，好让组件各发成两个事件；根节点登记为边界（指针在边界之外松开会收口区间）；api 用 computed 包着。 */
export function useCalendarRangePicker(
  props: CalendarRangePickerSchema['props'],
  onValueChange?: CalendarRangePickerSchema['props']['onValueChange'],
  onFocusedValueChange?: CalendarRangePickerSchema['props']['onFocusedValueChange'],
  onActiveViewChange?: CalendarRangePickerSchema['props']['onActiveViewChange'],
): CalendarRangePickerContext {
  const gridRef = ref<HTMLElement | null>(null)
  const rootRef = ref<HTMLElement | null>(null)
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const service = useMachine(calendarRangePickerMachine, () => ({ ...props, onValueChange, onFocusedValueChange, onActiveViewChange }), scope)

  // 跨月后的焦点落点要等重渲，机器推迟一拍再从这里取网格现查
  service.refs.set('getGridEl', () => gridRef.value)
  service.refs.set('getBoundaryEls', () => [rootRef.value])

  const api = computed(() => connectCalendarRangePicker(service, vueNormalize))
  return { api, service, gridRef, rootRef }
}
