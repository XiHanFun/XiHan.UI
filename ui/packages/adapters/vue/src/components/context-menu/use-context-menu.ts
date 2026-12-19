/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ContextMenuApi, ContextMenuSchema, MenuTreeNode } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectContextMenu, contextMenuMachine, createMenuTreeNode } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface ContextMenuContext {
  service: Service<ContextMenuSchema>
  api: ComputedRef<ContextMenuApi>
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 子菜单经 Portal 分离后的逻辑父节点。 */
  tree: MenuTreeNode
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  /** 浮层迁移到的位置：全局配置的 portalContainer > body。 */
  portalTarget: ComputedRef<string | Element>
}

/** 创建上下文菜单：建节点引用、菜单树根与 scope，启动机器，接浮层生命周期并生成 connect 接口。 */
export function useContextMenu(
  props: ContextMenuSchema['props'],
  onOpenChange?: ContextMenuSchema['props']['onOpenChange'],
  onItemSelect?: ContextMenuSchema['props']['onItemSelect'],
  onCheckboxValueChange?: ContextMenuSchema['props']['onCheckboxValueChange'],
  onRadioValueChange?: ContextMenuSchema['props']['onRadioValueChange'],
): ContextMenuContext {
  const triggerRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  let service: Service<ContextMenuSchema> | null = null
  // 菜单树根：子菜单经它与根互通开合与选中
  const tree = createMenuTreeNode({
    getPositioner: () => positionerRef.value,
    isOpen: () => service?.state.get() === 'open',
    close: () => service?.send({ type: 'CLOSE' }),
    isRoot: () => true,
    onRootSelect: details => onItemSelect?.(details),
  })
  // 启动机器；props 按 getter 现取，宿主改 props 机器跟着变
  service = useMachine(contextMenuMachine, () => ({ ...props, onOpenChange, onItemSelect, onCheckboxValueChange, onRadioValueChange }), scope)

  const api = computed(() => connectContextMenu(service, vueNormalize))
  // 退场闸门：收起从跟着 open 走，改成跟着 presence 走
  const { visible, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'popover',
      node: () => contentRef.value,
      // 触发区记为本层分支，展开着再右键可就地换坐标；左键关闭由 connect 在 pointerdown 上收口。
      // 浮层壳一并记上：条目列表之外还浮着自绘滚动条，按住它拖动不该把菜单消解掉
      branches: () => [triggerRef.value, positionerRef.value].filter(Boolean) as Element[],
      isModal: () => false,
    }),
    // 机器创建时把定位引擎与三个节点的取用函数放进 refs
    refs: () => {
      // 定位引擎由适配器注入，机器只经端口驱动；锚点是光标坐标，故无 getAnchorEl
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getFloatingEl', () => positionerRef.value)
      // 触发区兼作两用：收起时焦点归还它，没有光标坐标时它的起始角就是锚点
      service.refs.set('getTriggerEl', () => triggerRef.value)
      service.refs.set('getContentEl', () => contentRef.value)
    },
    isOpen: () => api.value.open,
    contentRef,
  })

  return { visible, service, api, triggerRef, positionerRef, contentRef, tree, portalTarget }
}
