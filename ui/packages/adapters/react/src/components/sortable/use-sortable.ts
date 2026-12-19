/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { SortableApi, SortableSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectSortable, sortableMachine } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface SortableContext {
  api: SortableApi
  service: Service<SortableSchema>
  /** 容器节点，状态机在拾起时用它查找项、测量矩形。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建排序机器并返回 api 与容器 ref；机器按 ref 查找各项、测量矩形。 */
export function useSortable(props: SortableSchema['props']): SortableContext {
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上；传 getter 而非节点，ref 在挂载后才有值
  const onCreate = useCallback((service: Service<SortableSchema>) => {
    service.refs.set('getRootEl', () => rootRef.current)
  }, [])

  const service = useMachine(sortableMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, scope, onCreate })

  return { api: connectSortable(service, reactNormalize), service, rootRef }
}
