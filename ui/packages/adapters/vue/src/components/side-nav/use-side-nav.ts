/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig, Service } from '@xihan-ui/core'
import type { SideNavApi, SideNavSchema, TooltipSchema } from '@xihan-ui/headless'
import type { ComputedRef, ShallowRef } from 'vue'
import { createRuntimeConfig, createScope } from '@xihan-ui/core'
import { connectSideNav, sideNavMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, shallowRef } from 'vue'
import { useXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface SideNavContext {
  api: ComputedRef<SideNavApi>
  /** Headless 服务；子面板只用它登记按分支身份配对的 Presence。 */
  service: Service<SideNavSchema>
  /** 运行时配置；服务端没有 DOM 时为 null。 */
  config: RuntimeConfig | null
  /** 弹出面板的定位层迁移到的位置：全局配置的容器 > 运行时的浮层落点 > body。 */
  portalTarget: ComputedRef<string | Element>
  /** 图标栏名称提示的内嵌 Tooltip 机器：XhSideNavTooltip 挂上时交进来，卸下时撤回；没有即没有名称提示。 */
  tooltip: ShallowRef<Service<TooltipSchema> | null>
}

/**
 * 建侧栏的机器：启动机器，有 DOM 时建运行时配置并注入弹出面板的层登记、定位引擎与取节点函数，
 * 再建名称提示机器占位，返回 api、机器、配置与浮层落点。
 */
export function useSideNav(
  props: SideNavSchema['props'],
  handlers: Pick<SideNavSchema['props'], 'onValueChange' | 'onExpandedValueChange'> = {},
): SideNavContext {
  // scope id 走 Vue 的 useId，保证同页多实例的配对 id 不相撞
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const service = useMachine(sideNavMachine, () => ({ ...props, ...handlers }), scope)
  const xhConfig = useXhConfig()

  // 服务端没有 DOM、也就没有落点：config 为 null 时浮层退回 body
  let runtimeConfig: RuntimeConfig | null = null

  // 没有 DOM（服务端）：不接弹出面板的资源
  if (typeof document !== 'undefined') {
    const config: RuntimeConfig = createRuntimeConfig({ scope, idGenerator: idGen })
    runtimeConfig = config

    // 弹出面板与触发按钮按当前弹出分支现查：配对 id 由 connect 派生，同一 scope 算得出来
    const popoutEl = (kind: 'trigger' | 'content' | 'positioner', value: string): HTMLElement | null =>
      document.getElementById(scope.partId('side-nav', `${kind}-${value}`))

    // 只提供注册函数，入栈出栈由机器的 trackPopoutLayer 效应按弹出态驱动
    const registerLayer = (value: string): { layer: Layer, dispose: Cleanup } => config.layerRegistry.register({
      kind: 'popover',
      node: () => popoutEl('content', value),
      // 触发按钮记为本层分支，点它算层内交互
      branches: () => [popoutEl('trigger', value)].filter(Boolean) as Element[],
      isModal: () => false,
      surfaces: () => [],
      // 图标栏里悬停一枝就弹出，压在别的层上面不代表开在里面：只护着它开在其内容里的层
      opensOnHover: true,
    })

    // 定位引擎由适配器注入，机器只经端口驱动
    service.refs.set('config', config)
    service.refs.set('registerLayer', registerLayer)
    service.refs.set('position', createDeferredPositionEngine())
    service.refs.set('getPopoutAnchorEl', value => popoutEl('trigger', value))
    service.refs.set('getPopoutPositionerEl', value => popoutEl('positioner', value))
    service.refs.set('getPopoutContentEl', value => popoutEl('content', value))
  }

  const tooltip = shallowRef<Service<TooltipSchema> | null>(null)
  const api = computed(() => connectSideNav(service, vueNormalize, tooltip.value ?? undefined))
  // 全局配置写了容器就用它，否则落到运行时那个单一浮层落点；没有 DOM 时才回到 body
  const portalTarget = computed<string | Element>(() => xhConfig.value.portalContainer?.() ?? runtimeConfig?.portalContainer() ?? 'body')
  return { api, service, config: runtimeConfig, portalTarget, tooltip }
}
