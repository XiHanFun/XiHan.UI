/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RuntimeConfig, Service } from '@xihan-ui/core'
import type { NavigationMenuApi, NavigationMenuSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectNavigationMenu, navigationMenuMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayLayer } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface NavigationMenuContext {
  api: ComputedRef<NavigationMenuApi>
  service: Service<NavigationMenuSchema>
  /** nav 根节点：消解层的层内判定以它为界。 */
  rootRef: Ref<HTMLElement | null>
  /** list 节点：trigger 集合的查询容器，同时是指示条测量的参照系。 */
  listRef: Ref<HTMLElement | null>
  /** 与 Headless Layer 同 realm 的配置；子面板退场闸门复用它。 */
  config: RuntimeConfig | null
}

/** 建立导航菜单机器：自备 scope，把列表节点、定位引擎和浮层栈登记交给机器。 */
export function useNavigationMenu(
  props: NavigationMenuSchema['props'],
  onValueChange?: NavigationMenuSchema['props']['onValueChange'],
): NavigationMenuContext {
  const rootRef = ref<HTMLElement | null>(null)
  const listRef = ref<HTMLElement | null>(null)
  const idGen = createVueIdGenerator()
  // trigger 与 content 要按 value 逐对互指，那些 id 由 scope 派生，故自建一个
  const scope = createScope(null, idGen)
  const service = useMachine(navigationMenuMachine, () => ({ ...props, onValueChange }), scope)

  // 指示条的量测在机器的 action 里跑，参照系经 refs 交进去
  service.refs.set('getListEl', () => listRef.value)
  // 侧向弹出的子级经定位引擎贴着开关落位，引擎由适配器注入
  service.refs.set('position', createDeferredPositionEngine())

  // 入栈出栈由机器的 syncLayer 按展开项驱动
  const { config } = useOverlayLayer({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      // 导航只参与 Escape 仲裁与栈顶判定：面板就在文档流里，不陷焦点、不锁滚动、没有遮罩
      kind: 'inline',
      // 整个 nav 都算层内：trigger 与面板都住在里面
      node: () => rootRef.value,
      branches: () => [],
      isModal: () => false,
    }),
  })

  const api = computed(() => connectNavigationMenu(service, vueNormalize))
  return { api, service, rootRef, listRef, config }
}
