/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { CalendarPickerApi, CalendarPickerSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { calendarPickerMachine, connectCalendarPicker } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface CalendarPickerContext {
  /** 状态机实例，供部件上报 DOM 侧的事实。 */
  service: Service<CalendarPickerSchema>
  api: CalendarPickerApi
  /** 首个网格的节点：跨月重渲后状态机据此现查焦点应落在哪一格。 */
  gridRef: RefObject<HTMLElement | null>
  rootRef: RefObject<HTMLElement | null>
}

/** 建立日历选择器机器：宿主与网格引用交给机器，禁用跟随外层 fieldset；返回服务、api 与两个 DOM 引用。 */
export function useCalendarPicker(props: CalendarPickerSchema['props']): CalendarPickerContext {
  const scope = useReactScope()
  const gridRef = useRef<HTMLElement | null>(null)
  const rootRef = useRef<HTMLElement | null>(null)

  const service = useMachine(calendarPickerMachine, () => props, {
    fieldset: useFieldsetDisabled,
    host: rootRef,
    scope,
    // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上
    onCreate: (svc) => {
      svc.refs.set('getGridEl', () => gridRef.current)
    },
  })

  return { service, api: connectCalendarPicker(service, reactNormalize), gridRef, rootRef }
}
