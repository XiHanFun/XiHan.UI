/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { SplitterApi, SplitterSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectSplitter, splitterMachine } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface SplitterContext {
  api: SplitterApi
  service: Service<SplitterSchema>
  /** 容器节点，状态机在拖拽开始时读取它的矩形。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建分栏机器，把根节点引用交给机器；返回 connect 出的 api、服务与根 ref。 */
export function useSplitter(props: SplitterSchema['props']): SplitterContext {
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上；传 getter 而非节点，ref 在挂载后才有值
  const onCreate = useCallback((service: Service<SplitterSchema>) => {
    service.refs.set('getRootEl', () => rootRef.current)
  }, [])

  const service = useMachine(splitterMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, scope, onCreate })

  return { api: connectSplitter(service, reactNormalize), service, rootRef }
}
