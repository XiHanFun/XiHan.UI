/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { CascaderApi, CascaderSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { cascaderMachine, connectCascader } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface CascaderContext {
  /**
   * 已渲染的 label 部件数量，由 XhCascaderLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<CascaderSchema>
  api: ComputedRef<CascaderApi>
  triggerRef: Ref<HTMLElement | null>
  controlRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  /** 浮层迁移到的位置：全局配置的 portalContainer > body。 */
  portalTarget: ComputedRef<string | Element>
}

/** 起 Cascader 的机器与浮层：准备各部件的 ref、定位引擎与层登记，返回给各部件共用的上下文。 */
export function useCascader(
  props: CascaderSchema['props'],
  handlers: Pick<CascaderSchema['props'], 'onValueChange' | 'onOpenChange' | 'onBranchLoadStart' | 'onBranchLoad' | 'onBranchLoadError'> = {},
): CascaderContext {
  const triggerRef = ref<HTMLElement | null>(null)
  const controlRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const labelCount = ref(0)
  const service = useMachine(cascaderMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)

  const api = computed(() => connectCascader(service, vueNormalize))
  // 退场闸门：收起从跟着 open 走，改成跟着 presence 走
  const { visible, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'popover',
      node: () => contentRef.value,
      // trigger 记为本层分支，点它算层内交互；
      // 浮层壳一并记上：content 之外还浮着自绘滚动条，按住它拖动不该把浮层消解掉
      branches: () => [triggerRef.value, positionerRef.value].filter(Boolean) as Element[],
      isModal: () => false,
    }),
    // 机器不碰 DOM 引用，要用的元素都经 refs 现取
    refs: () => {
      // 定位引擎由适配器注入，机器只经端口驱动
      service.refs.set('position', createDeferredPositionEngine())
      // 锚点是字段盒：面板起始缘与盒对齐；作者没写 control 时退回触发器
      service.refs.set('getAnchorEl', () => controlRef.value ?? triggerRef.value)
      service.refs.set('getTriggerEl', () => triggerRef.value)
      service.refs.set('getFloatingEl', () => positionerRef.value)
      service.refs.set('getContentEl', () => contentRef.value)
    },
    isOpen: () => api.value.open,
    contentRef,
  })

  return { labelCount, visible, service, api, triggerRef, controlRef, positionerRef, contentRef, portalTarget }
}
