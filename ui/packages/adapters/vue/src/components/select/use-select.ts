/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes, Service } from '@xihan-ui/core'
import type { SelectApi, SelectSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectSelect, selectMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface SelectContext {
  /**
   * 已渲染的 label 部件数量，由 XhSelectLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<SelectSchema>
  /** 值按 unknown 交：根组件按作者的值类型推断 V，部件之间只是转手。 */
  api: ComputedRef<SelectApi<PropTypes, unknown>>
  triggerRef: Ref<HTMLElement | null>
  /** 盒：触发器与清空按钮在里面并排，记为浮层分支 */
  controlRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 列表框本体：真正在滚动的层，自绘条挂在 positioner 上跟着它走 */
  listRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  /** 浮层迁移到的位置：全局配置的容器 > 运行时的浮层落点 > body。 */
  portalTarget: ComputedRef<string | Element>
}

/**
 * 建选择器的机器与浮层：创建各部件 ref，启动状态机（标题是否在场由 labelCount 决定），
 * 接上浮层的层登记、定位与退场闸门，返回 api 与各 ref 供部件组件使用。
 */
export function useSelect(
  props: SelectSchema['props'],
  onValueChange?: SelectSchema['props']['onValueChange'],
  onOpenChange?: SelectSchema['props']['onOpenChange'],
): SelectContext {
  // 创建各部件 ref
  const triggerRef = ref<HTMLElement | null>(null)
  const controlRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)
  const listRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const labelCount = ref(0)
  const service = useMachine(selectMachine, () => ({ ...props, labelled: labelCount.value > 0, onValueChange, onOpenChange }), scope)

  const api = computed(() => connectSelect<PropTypes, unknown>(service, vueNormalize))
  // 退场闸门：收起从跟着 open 走，改成跟着 presence 走
  const { visible, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'popover',
      node: () => contentRef.value,
      // 整个盒记为本层分支：点触发器或清空钮算层内交互，开合交给 trigger 自己切换；
      // 浮层壳一并记上：列表之外还浮着自绘滚动条，按住它拖动不该把列表消解掉
      branches: () => [controlRef.value, positionerRef.value].filter(Boolean) as Element[],
      isModal: () => false,
    }),
    // 定位引擎由适配器注入，机器只经端口驱动
    refs: () => {
      service.refs.set('position', createDeferredPositionEngine())
      // 锚点是字段盒：列表面板与盒子同宽、左缘对齐；作者没写 control 时退回触发器
      service.refs.set('getAnchorEl', () => controlRef.value ?? triggerRef.value)
      service.refs.set('getTriggerEl', () => triggerRef.value)
      service.refs.set('getFloatingEl', () => positionerRef.value)
      service.refs.set('getContentEl', () => contentRef.value)
    },
    isOpen: () => api.value.open,
    contentRef,
  })

  return { labelCount, visible, service, api, triggerRef, controlRef, positionerRef, contentRef, listRef, portalTarget }
}
