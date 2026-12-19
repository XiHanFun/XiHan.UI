/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig, Service } from '@xihan-ui/core'
import type { SideNavApi, SideNavSchema, TooltipSchema } from '@xihan-ui/headless'
import { createRuntimeConfig } from '@xihan-ui/core'
import { connectSideNav, sideNavMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useMemo, useState } from 'react'
import { useXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface SideNavContext {
  api: SideNavApi
  service: Service<SideNavSchema>
  /** 运行时配置；服务端没有 DOM 时为 null。弹出面板的退场闸门从它读取 reduce 档。 */
  config: RuntimeConfig | null
  /** 弹出面板的定位层迁移到的位置：全局配置 > 运行时配置 > body。 */
  portalContainer: () => Element | null
  /** XhSideNavTooltip 挂上时交进它那台内嵌的 Tooltip 机器，卸下时交回 null；没有即没有名称提示。 */
  setTooltip: (tooltip: Service<TooltipSchema> | null) => void
}

/**
 * 建侧栏的机器：建运行时配置，在机器创建时注入弹出面板的层登记、定位引擎与取节点函数，
 * 再建名称提示的内嵌机器占位，返回 api、机器、配置与浮层落点。
 */
export function useSideNav(props: SideNavSchema['props']): SideNavContext {
  const idGenerator = useReactIdGenerator()
  // 弹出面板的三件套按配对 id 现查，那些 id 由 scope 派生，故自建一个
  const scope = useReactScope()
  const xhConfig = useXhConfig()

  // 服务端没有 DOM、也就没有落点：config 为 null 时浮层退回 body
  const config = useMemo(
    () => (typeof document === 'undefined' ? null : createRuntimeConfig({ scope, idGenerator })),
    [scope, idGenerator],
  )

  // 机器的挂载效应会立刻读 refs，交在 onCreate 里才赶得上
  const onCreate = useCallback((service: Service<SideNavSchema>) => {
    // 没有 DOM（服务端）：不接弹出面板的资源
    if (!config)
      return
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
  }, [config, scope])

  const service = useMachine(sideNavMachine, () => props, { fieldset: useFieldsetDisabled, scope, onCreate })
  // 图标栏名称提示的内嵌机器：行上的指针与焦点经连接层转给它
  const [tooltip, setTooltip] = useState<Service<TooltipSchema> | null>(null)

  const portalContainer = useCallback(
    () => xhConfig.portalContainer?.() ?? config?.portalContainer() ?? null,
    [xhConfig, config],
  )

  return { api: connectSideNav(service, reactNormalize, tooltip ?? undefined), service, config, portalContainer, setTooltip }
}
