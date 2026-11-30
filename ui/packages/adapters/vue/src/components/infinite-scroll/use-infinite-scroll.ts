/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { InfiniteScrollApi, InfiniteScrollSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { connectInfiniteScroll, infiniteScrollMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface InfiniteScrollContext {
  api: ComputedRef<InfiniteScrollApi>
  service: Service<InfiniteScrollSchema>
  /** 哨兵节点：观察器监视的目标。 */
  sentinelRef: Ref<HTMLElement | null>
}

/** 观察在状态机的效应中运行，两处 DOM 取值口经 refs 交入；getTargetEl 返回滚动容器，null 即整页滚动。 */
export function useInfiniteScroll(
  props: InfiniteScrollSchema['props'],
  onLoadMore?: InfiniteScrollSchema['props']['onLoadMore'],
  getTargetEl: () => HTMLElement | null = () => null,
): InfiniteScrollContext {
  const sentinelRef = ref<HTMLElement | null>(null)
  useFieldsetDisabled()
  const service = useMachine(infiniteScrollMachine, () => ({ ...props, onLoadMore }))

  service.refs.set('getSentinelEl', () => sentinelRef.value)
  service.refs.set('getTargetEl', getTargetEl)

  const api = computed(() => connectInfiniteScroll(service, vueNormalize))
  return { api, service, sentinelRef }
}
