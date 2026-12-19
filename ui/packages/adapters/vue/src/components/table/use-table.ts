/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { CollectionVirtualizer, TableApi, TableSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectTable, tableMachine } from '@xihan-ui/headless'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface TableContext {
  api: ComputedRef<TableApi>
  /** 状态机实例，供部件上报 DOM 侧的事实（如行卸载带走了焦点）。 */
  service: Service<TableSchema>
  /** root 节点：版面实测（冻结列偏移、纵向合并格的高度）从它往下量。 */
  rootRef: Ref<HTMLElement | null>
  /** 已渲染的 caption 部件数量，由 XhTableCaption 在 setup 里同步登记、卸载时撤销；根的 aria-labelledby 据此决定指不指过去。 */
  captionCount: Ref<number>
}

/** 根组件交给机器的回调（把变化发成事件），以及开了 virtual 时现取的桥：它随 Virtualizer 的状态换身份。 */
export type TableHandlers = Pick<
  TableSchema['props'],
  'onSortChange' | 'onFilterValueChange' | 'onPageChange' | 'onPageSizeChange' | 'onSelectionChange' | 'onExpandedValueChange' | 'onColumnPreferenceChange' | 'onRowMove' | 'onAction'
> & { virtualizer?: () => CollectionVirtualizer | undefined }

/** 建表格机器并连上 Vue 作用域；返回响应式的连接层 api、服务、根节点引用与 caption 登记数。 */
export function useTable(props: TableSchema['props'], handlers: TableHandlers): TableContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const captionCount = ref(0)
  const { virtualizer, ...callbacks } = handlers
  // props 与事件回调每次都重新合成，保持响应式；captioned 由 caption 登记数推出
  const service = useMachine(
    tableMachine,
    () => ({ ...props, ...callbacks, ...(virtualizer ? { virtualizer: virtualizer() } : {}), captioned: captionCount.value > 0 }),
    scope,
  )
  const rootRef = ref<HTMLElement | null>(null)
  service.refs.set('getRootEl', () => rootRef.value)
  const api = computed(() => connectTable(service, vueNormalize))
  return { api, service, rootRef, captionCount }
}
