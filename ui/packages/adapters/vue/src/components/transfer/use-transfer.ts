/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TransferApi, TransferSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectTransfer, transferMachine } from '@xihan-ui/headless'
import { computed } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface TransferContext {
  api: ComputedRef<TransferApi>
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<TransferSchema>
}

/** 建穿梭框机器（Vue 自备 id 生成器与 scope），connect 包成 computed 随状态刷新。 */
export function useTransfer(
  props: TransferSchema['props'],
  handlers: Pick<TransferSchema['props'], 'onValueChange' | 'onSelectionChange'> = {},
): TransferContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  // 两侧集合全由 collection + value + 搜索串推导，适配器不必注入 refs
  const service = useMachine(transferMachine, () => ({ ...props, ...handlers }), scope)
  const api = computed(() => connectTransfer(service, vueNormalize))
  return { api, service }
}
