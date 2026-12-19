/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Layer, Service } from '@xihan-ui/core'
import type { TreeSelectApi, TreeSelectSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { OverlayWiring } from '../../runtime/use-overlay'
import { connectTreeSelect, treeSelectMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

export interface TreeSelectContext extends OverlayWiring {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  /**
   * 手写节点挂载时登记、卸载时注销，空态占位按登记数判空。
   * 子部件的 layout effect 先于根组件跑，首帧登记时状态机还没启动：照记不误，启动后整份同步一次
   */
  registerNode: (value: string) => () => void
  /** 状态机实例，供部件上报 DOM 侧的事实（如节点卸载带走了焦点）。 */
  service: Service<TreeSelectSchema>
  api: TreeSelectApi
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
  triggerRef: RefObject<HTMLElement | null>
  controlRef: RefObject<HTMLElement | null>
  positionerRef: RefObject<HTMLElement | null>
  contentRef: RefObject<HTMLElement | null>
  /** 树部件：浮层里的滚动面，自绘条接在它上面。 */
  treeRef: RefObject<HTMLElement | null>
}

/** 树选择的组合式入口：建 DOM 引用、浮层、机器，并把手写节点的挂载登记接到机器上。 */
export function useTreeSelect(props: TreeSelectSchema['props']): TreeSelectContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const controlRef = useRef<HTMLElement | null>(null)
  const positionerRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLElement | null>(null)
  const treeRef = useRef<HTMLElement | null>(null)
  const serviceRef = useRef<Service<TreeSelectSchema> | null>(null)

  const initialOpen = (props.open ?? props.defaultOpen) ?? false

  const layer = useCallback((): Omit<Layer, 'id' | 'node' | 'surfaces'> => ({
    kind: 'popover',
    // trigger 记为本层分支，点它算层内交互，开合由 trigger 自己切换；
    // 浮层壳一并记上：content 之外还浮着自绘滚动条，按住它拖动不该把浮层消解掉
    branches: () => [triggerRef.current, positionerRef.current].filter(Boolean) as Element[],
    isModal: () => false,
  }), [])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen,
    isOpen: () => serviceRef.current?.state.get() === 'open',
    layer,
    node: () => contentRef.current,
    // 注入浮层要用的定位引擎与各部件的取节点函数，机器只经这些引用读 DOM
    refs: (service) => {
      // 定位引擎由适配器注入，机器只经端口驱动
      service.refs.set('position', createDeferredPositionEngine())
      // 锚点是字段盒：列表面板与盒子同宽、左缘对齐；作者没写 control 时退回触发器
      service.refs.set('getAnchorEl', () => controlRef.current ?? triggerRef.current)
      service.refs.set('getTriggerEl', () => triggerRef.current)
      service.refs.set('getFloatingEl', () => positionerRef.current)
      service.refs.set('getContentEl', () => contentRef.current)
    },
  })

  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(treeSelectMachine, () => ({ ...props, labelled }), {
    fieldset: useFieldsetDisabled,
    host: rootRef,
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  // 已挂载的手写节点（同一个值挂两处就记两次，与 NODE.MOUNT 逐次加一同一口径）
  const mountedNodes = useRef<string[]>([])
  const registerNode = useCallback((value: string) => {
    mountedNodes.current.push(value)
    // 机器已启动才发挂载事件；首帧还没启动的靠下面的整份同步补上
    if (service.getStatus() === 'Started')
      service.send({ type: 'NODE.MOUNT', value })
    return () => {
      const at = mountedNodes.current.indexOf(value)
      // 登记表里有这个值才摘掉，避免重复卸载把别处同值的计数减错
      if (at >= 0)
        mountedNodes.current.splice(at, 1)
      // 机器已停机（整组一起卸载）：不再发卸载事件
      if (service.getStatus() === 'Started')
        service.send({ type: 'NODE.UNMOUNT', value })
    }
  }, [service])
  // 排在 useMachine 的挂载之后：首帧子节点登记时机器还没启动，挂载事件发不出去，这里补一次整份同步
  useIsomorphicLayoutEffect(() => {
    service.send({ type: 'NODES.SYNC', values: [...mountedNodes.current] })
  }, [service])

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生
  useFormReset(service, rootRef)

  return {
    registerLabel,
    registerNode,
    ...overlay,
    service,
    api: connectTreeSelect(service, reactNormalize),
    rootRef,
    triggerRef,
    controlRef,
    positionerRef,
    contentRef,
    treeRef,
  }
}
