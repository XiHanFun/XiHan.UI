/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Layer, Service } from '@xihan-ui/core'
import type { MenuApi, MenuSchema, MenuTreeNode } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { OverlayWiring } from '../../runtime/use-overlay'
import { connectMenu, createMenuTreeNode, menuMachine, menuOpensOnHover } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useMemo, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useLatest } from '../../runtime/use-latest'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

export interface MenuContext extends OverlayWiring {
  service: Service<MenuSchema>
  api: MenuApi
  /** 普通菜单是 trigger、子菜单是对应的触发条目；没给 anchor 时它就是定位锚点。 */
  triggerRef: RefObject<HTMLElement | null>
  /**
   * 落点的视觉环境从哪取：缺省取 trigger；写了 anchor（哪怕暂时是 null，例如回调 ref 的首帧）时为空，
   * 由 Portal 在 positioner 原位放来源标记。
   */
  portalSource: RefObject<HTMLElement | null> | undefined
  /** 被定位的浮层壳。 */
  positionerRef: RefObject<HTMLElement | null>
  /** 焦点域容器、消解层节点，也是条目集合的查询容器。 */
  contentRef: RefObject<HTMLElement | null>
  /** Portal 之外的逻辑父子、悬停区域与选择收链由 headless 节点统一维护。 */
  tree: MenuTreeNode
}

/** 建立一层菜单的运行环境：逻辑树节点、浮层层栈登记与 menu 机器服务；给了 treeParent 就把本层挂到父层的逻辑树下。 */
function useMenuImpl(props: MenuSchema['props'], treeParent?: MenuTreeNode): MenuContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const triggerRef = useRef<HTMLElement | null>(null)
  const positionerRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLElement | null>(null)
  const serviceRef = useRef<Service<MenuSchema> | null>(null)
  const latestProps = useLatest(props)
  // 逻辑树节点：父子菜单间的选中上报与悬停区域汇总都经它，根层才对外通知 onItemSelect
  const tree = useMemo(() => createMenuTreeNode({
    getPositioner: () => positionerRef.current,
    isOpen: () => serviceRef.current?.state.get() === 'open',
    close: () => serviceRef.current?.send({ type: 'CLOSE' }),
    isRoot: () => !(serviceRef.current?.prop('submenu') ?? latestProps.current.submenu),
    onRootSelect: details => latestProps.current.onItemSelect?.(details),
  }), [])

  useIsomorphicLayoutEffect(
    () => treeParent?.registerChild(tree),
    [treeParent, tree],
  )

  const initialOpen = (props.open ?? props.defaultOpen) ?? false

  const layer = useCallback((): Omit<Layer, 'id' | 'node' | 'surfaces'> => ({
    kind: 'popover',
    // trigger 记为本层分支，点它算层内交互；外部锚点同理，点它交给打开它的那条命令去切换。
    // 浮层壳一并记上：条目列表之外还浮着自绘滚动条，按住它拖动不该把菜单消解掉
    branches: () => [triggerRef.current, latestProps.current.anchor, positionerRef.current].filter(Boolean) as Element[],
    isModal: () => false,
    // 悬停就展开的菜单（含子菜单）压在别的层上面不代表开在里面：只护着它开在其内容里的层
    opensOnHover: menuOpensOnHover(latestProps.current),
  }), [])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen,
    isOpen: () => serviceRef.current?.state.get() === 'open',
    layer,
    node: () => contentRef.current,
    // 机器创建时调用：把定位引擎与取各节点的函数交给机器
    refs: (service) => {
      // 定位引擎由适配器注入，机器只经端口驱动
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', () => triggerRef.current)
      service.refs.set('getFloatingEl', () => positionerRef.current)
      service.refs.set('getContentEl', () => contentRef.current)
      service.refs.set('getHoverBranches', tree.getHoverBranches)
    },
  })

  // 子菜单的选中改走逻辑树上报，根菜单照旧直接通知
  const service = useMachine(menuMachine, () => treeParent ? { ...props, onItemSelect: tree.select } : props, {
    fieldset: useFieldsetDisabled,
    host: triggerRef,
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  return {
    ...overlay,
    service,
    api: connectMenu(service, reactNormalize),
    triggerRef,
    portalSource: props.anchor !== undefined ? undefined : triggerRef,
    positionerRef,
    contentRef,
    tree,
  }
}

/** 公开 hook：建立一棵独立菜单树。 */
export function useMenu(props: MenuSchema['props']): MenuContext {
  return useMenuImpl(props)
}

/** 组合部件内部入口：把子菜单连接到 headless 逻辑树。 */
export function useMenuWithParent(
  props: MenuSchema['props'],
  treeParent: MenuTreeNode,
): MenuContext {
  return useMenuImpl(props, treeParent)
}

/** 上报子菜单触发条目离场要用到的父层服务：Menu、ContextMenu 与 Menubar 三台机器都满足。 */
interface SubTriggerOwner {
  getStatus: Service<MenuSchema>['getStatus']
  send: (event: { type: 'ITEM.LOST' }) => void
}

/**
 * 子菜单触发条目卸载时，父层的焦点锚点还停在它身上就上报焦点丢失，由父层重挑锚点并取回焦点。
 * 按锚点判而不看谁持有焦点：焦点走进子菜单后父层锚点仍是这一条，它一走，子菜单连同里面的焦点一起没了。
 */
export function useSubTriggerRelease(owner: SubTriggerOwner, anchored: () => boolean): void {
  const anchoredRef = useLatest(anchored)
  useIsomorphicLayoutEffect(() => () => {
    // 父层已停机（整棵菜单一起卸载），或锚点不在这一条上：无事可报
    if (owner.getStatus() === 'Started' && anchoredRef.current())
      owner.send({ type: 'ITEM.LOST' })
  }, [owner])
}
