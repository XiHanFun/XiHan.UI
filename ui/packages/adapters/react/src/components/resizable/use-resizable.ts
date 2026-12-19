/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ResizableApi, ResizableSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectResizable, resizableMachine } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface ResizableContext {
  api: ResizableApi
  service: Service<ResizableSchema>
  /** 容器节点，状态机在按下时读取它的矩形。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建上下文：登记根节点引用供机器量真实矩形，起机器并连出 api。 */
export function useResizable(props: ResizableSchema['props']): ResizableContext {
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上；传 getter 而非节点，ref 在挂载后才有值
  const onCreate = useCallback((service: Service<ResizableSchema>) => {
    service.refs.set('getRootEl', () => rootRef.current)
  }, [])

  const service = useMachine(resizableMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, scope, onCreate })

  return { api: connectResizable(service, reactNormalize), service, rootRef }
}
