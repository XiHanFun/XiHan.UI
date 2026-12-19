/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { MenubarApi, MenubarSchema, MenuTreeNode } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectMenubar, createMenuTreeNode, menubarMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref, shallowReactive } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayLayer } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

/** 按 value 登记角色节点，浮层三件套据此取到当前展开的菜单项。 */
export type MenubarPartRegistry = (value: string, el: HTMLElement | null) => void

export interface MenubarContext {
  service: Service<MenubarSchema>
  api: ComputedRef<MenubarApi>
  rootRef: Ref<HTMLElement | null>
  registerTrigger: MenubarPartRegistry
  registerPositioner: MenubarPartRegistry
  registerContent: MenubarPartRegistry
  /** 子菜单经 Portal 分离后的逻辑父节点。 */
  tree: MenuTreeNode
  /** 浮层迁移到的位置：全局配置的容器 > 运行时的浮层落点 > body。 */
  portalTarget: ComputedRef<string | Element>
}

/** 建立菜单栏的运行环境：入口、定位层、内容三张节点登记表，逻辑树、menubar 机器服务与浮层层栈登记，返回各部件共用的上下文。 */
export function useMenubar(
  props: MenubarSchema['props'],
  onValueChange?: MenubarSchema['props']['onValueChange'],
  onItemSelect?: MenubarSchema['props']['onItemSelect'],
  onCheckboxValueChange?: MenubarSchema['props']['onCheckboxValueChange'],
  onRadioValueChange?: MenubarSchema['props']['onRadioValueChange'],
): MenubarContext {
  const rootRef = ref<HTMLElement | null>(null)
  // 触发器只在事件与效应里被机器读，普通 Map 即可；定位层与内容还要派生「当前展开那张」的两支 ref
  // （层注册的 node 与分支读它们），登记表得是响应式的，菜单后到时派生值才跟着更新
  const triggers = new Map<string, HTMLElement>()
  const positioners = shallowReactive(new Map<string, HTMLElement>())
  const contents = shallowReactive(new Map<string, HTMLElement>())

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  let service: Service<MenubarSchema> | null = null
  const tree = createMenuTreeNode({
    getPositioner: () => {
      const value = service?.context.get('value') ?? null
      return value == null ? null : positioners.get(value) ?? null
    },
    isOpen: () => service?.state.get() === 'open',
    close: () => service?.send({ type: 'CLOSE' }),
    isRoot: () => true,
    // 子菜单的选中冒泡到根时通知：附上当前展开的那张菜单
    onRootSelect: (details) => {
      const menu = service?.context.get('value') ?? null
      // 当前没有展开的菜单：无从归属，不通知
      if (menu != null)
        onItemSelect?.({ menu, value: details.value })
    },
  })
  service = useMachine(menubarMachine, () => ({ ...props, onValueChange, onItemSelect, onCheckboxValueChange, onRadioValueChange }), scope)

  const put = (table: Map<string, HTMLElement>): MenubarPartRegistry => (value, el) => {
    // 有节点就登记；null 表示注销
    if (el)
      table.set(value, el)
    else
      table.delete(value)
  }
  const current = (table: Map<string, HTMLElement>) => (): HTMLElement | null => {
    const value = service.context.get('value') ?? null
    return value == null ? null : table.get(value) ?? null
  }
  // 当前展开那张菜单的定位层与内容：层注册按它们记 node 与分支
  const positionerRef = computed(current(positioners))
  const contentRef = computed(current(contents))

  const { portalTarget } = useOverlayLayer({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'popover',
      node: () => contentRef.value,
      // 整条菜单栏记为本层分支，点 trigger 与掠过换菜单都算层内交互；
      // 当前那张的定位层一并记上：条目列表之外还浮着自绘滚动条，按住它拖动不该把菜单消解掉
      branches: () => [rootRef.value, positionerRef.value].filter(Boolean) as Element[],
      isModal: () => false,
    }),
    // 定位引擎由适配器注入，机器只经端口驱动
    refs: () => {
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', current(triggers))
      service.refs.set('getFloatingEl', current(positioners))
      service.refs.set('getContentEl', current(contents))
      service.refs.set('getRootEl', () => rootRef.value)
    },
  })

  const api = computed(() => connectMenubar(service, vueNormalize))

  return {
    service,
    api,
    rootRef,
    registerTrigger: put(triggers),
    registerPositioner: put(positioners),
    registerContent: put(contents),
    tree,
    portalTarget,
  }
}
