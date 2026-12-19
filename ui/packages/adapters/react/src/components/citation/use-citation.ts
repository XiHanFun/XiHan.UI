/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig, Service } from '@xihan-ui/core'
import type { CitationApi, CitationSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { createRuntimeConfig } from '@xihan-ui/core'
import { citationAnatomy, citationMachine, connectCitation } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useMemo, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

const triggerSelector = citationAnatomy.build().trigger.selector

export interface CitationContext {
  api: CitationApi
  service: Service<CitationSchema>
  /** 根节点：悬停卡片搬到 portal 落点时，视觉轴从这里桥过去。 */
  rootRef: RefObject<HTMLDivElement | null>
  /** hover 档的定位壳。 */
  positionerRef: RefObject<HTMLDivElement | null>
}

/** 建引用组件：给机器接上浮层消解层与位置引擎，返回 api、服务与两个节点引用。 */
export function useCitation(props: CitationSchema['props']): CitationContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const positionerRef = useRef<HTMLDivElement | null>(null)

  // 无 DOM 环境（SSR）不建引擎与消解层：hover 档的卡片首屏本来就收着
  const config = useMemo<RuntimeConfig | null>(
    () => (typeof document === 'undefined' ? null : createRuntimeConfig({ scope, idGenerator })),
    [scope, idGenerator],
  )

  const onCreate = useCallback((service: Service<CitationSchema>): (() => void) => {
    service.refs.set('getFloatingEl', () => positionerRef.current)
    // 没有 DOM（服务端渲染）：不接浮层，卡片本来就收着
    if (config === null)
      return () => {}
    // 只提供注册函数，入栈出栈由机器按卡片开合驱动
    const registerLayer = (): { layer: Layer, dispose: Cleanup } => config.layerRegistry.register({
      kind: 'popover',
      node: () => positionerRef.current,
      // 行内引用记为本层分支：按在另一处引用上是切换，不是层外交互
      branches: () => [...(rootRef.current?.querySelectorAll<HTMLElement>(triggerSelector) ?? [])],
      isModal: () => false,
      surfaces: () => [],
      // 只有 hover 档入栈：卡片悬停就出现，压在别的层上面不代表开在里面，只护着它开在其内容里的层
      opensOnHover: true,
    })
    service.refs.set('config', config)
    service.refs.set('registerLayer', registerLayer)
    service.refs.set('position', createDeferredPositionEngine())
    return () => {}
  }, [config])

  const service = useMachine(citationMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, scope, onCreate })
  return { api: connectCitation(service, reactNormalize), service, rootRef, positionerRef }
}
