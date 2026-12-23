/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TabsApi, TabsSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectTabs, tabsMachine } from '@xihan-ui/headless'
import { computed, onMounted, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface TabsContext {
  api: ComputedRef<TabsApi>
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<TabsSchema>
  /** list 节点：标签集合的查询容器，同时是指示条测量的参照系。 */
  listRef: Ref<HTMLElement | null>
  /** 标签带之后放了几颗钮，由「更多」钮与新增钮在 setup 里登记、卸载时撤销；root 据此换成网格。 */
  trailingCount: Ref<number>
}

/** 创建标签页状态机，并返回响应式的 connect 接口、服务与标签带节点引用。 */
export function useTabs(
  props: TabsSchema['props'],
  onValueChange?: TabsSchema['props']['onValueChange'],
  onTabMove?: TabsSchema['props']['onTabMove'],
  onTabClose?: TabsSchema['props']['onTabClose'],
  onTabAdd?: TabsSchema['props']['onTabAdd'],
): TabsContext {
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const listRef = ref<HTMLElement | null>(null)
  const trailingCount = ref(0)
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  // 有钮登记了就是放了；还没挂载时数不全（服务端直出时根先于钮渲染），一颗都没数到就不报，交给连接层推断
  const service = useMachine(tabsMachine, () => ({
    ...props,
    trailing: trailingCount.value > 0 || (mounted.value ? false : undefined),
    onValueChange,
    onTabMove,
    onTabClose,
    onTabAdd,
  }), scope)
  // 指示条量测在机器的 action 里跑，DOM 侧的取值口经 refs 交进去
  service.refs.set('getListEl', () => listRef.value)
  const api = computed(() => connectTabs(service, vueNormalize))
  return { api, service, listRef, trailingCount }
}
