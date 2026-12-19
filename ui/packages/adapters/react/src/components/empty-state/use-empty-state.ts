/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { EmptyStateApi, EmptyStateProps } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectEmptyState, emptyStateMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useHydratedMount } from '../../runtime/hydration'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface EmptyStateContext {
  api: EmptyStateApi
  /** 根节点：开幕播不播按它出现与否判断。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建空状态机：把根节点取值器和「是否接管服务端直出的节点」交给机器，用来决定开幕动画播不播。 */
export function useEmptyState(props: EmptyStateProps): EmptyStateContext {
  const rootRef = useRef<HTMLElement | null>(null)
  const adopted = useHydratedMount()
  // 出现追踪在机器的挂载效应里取根节点，取值口得赶在那之前交出去
  const service = useMachine(emptyStateMachine, () => props, {
    onCreate: (svc) => {
      svc.refs.set('getRootEl', () => rootRef.current)
      svc.refs.set('adopted', adopted)
    },
  })
  return { api: connectEmptyState(service, reactNormalize), rootRef }
}
