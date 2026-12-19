/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { SplitterApi, SplitterSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectSplitter, splitterMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface SplitterContext {
  api: ComputedRef<SplitterApi>
  service: Service<SplitterSchema>
  /** 容器节点，状态机在拖拽开始时读取它的矩形。 */
  rootRef: Ref<HTMLElement | null>
}

/** 建分栏机器，把根节点引用交给机器；返回 connect 出的 api、服务与根 ref。 */
export function useSplitter(
  props: SplitterSchema['props'],
  onSizesChange?: SplitterSchema['props']['onSizesChange'],
  onSizesChangeEnd?: SplitterSchema['props']['onSizesChangeEnd'],
): SplitterContext {
  const rootRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const service = useMachine(splitterMachine, () => ({ ...props, onSizesChange, onSizesChangeEnd }), scope)

  // 传 getter 而非节点，ref 在挂载后才有值
  service.refs.set('getRootEl', () => rootRef.value)

  const api = computed(() => connectSplitter(service, vueNormalize))
  return { api, service, rootRef }
}
