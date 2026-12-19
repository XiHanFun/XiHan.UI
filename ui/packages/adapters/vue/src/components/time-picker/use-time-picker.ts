/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { TimePickerApi, TimePickerSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createScope } from '@xihan-ui/core'
import { connectTimePicker, timePickerMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface TimePickerContext {
  /**
   * 已渲染的 label 部件数量，由 XhTimePickerLabel 在 setup 里同步登记、卸载时撤销。
   * 可聚焦部件的 aria-labelledby 据此决定指不指过去：label 排在输入之前时，首帧与服务端直出就带上名字。
   */
  labelCount: Ref<number>
  api: ComputedRef<TimePickerApi>
  controlRef: Ref<HTMLElement | null>
  triggerRef: Ref<HTMLElement | null>
  positionerRef: Ref<HTMLElement | null>
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  /** 浮层迁移到的位置：全局配置的容器 > 运行时的浮层落点 > body。 */
  portalTarget: ComputedRef<string | Element>
}

/** 建出时间选择器的机器与 connect：登记输入行、触发钮、定位层与内容节点，接上浮层与退场闸门，返回给各部件共用的上下文。 */
export function useTimePicker(
  props: TimePickerSchema['props'],
  handlers: Pick<TimePickerSchema['props'], 'onValueChange' | 'onOpenChange'> = {},
): TimePickerContext {
  const controlRef = ref<HTMLElement | null>(null)
  const triggerRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)

  // scope id 走 Vue 的 useId，保证同页多实例的 IDREF 不相撞
  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const labelCount = ref(0)
  const service = useMachine(timePickerMachine, () => ({ ...props, labelled: labelCount.value > 0, ...handlers }), scope)

  const api = computed(() => connectTimePicker(service, vueNormalize))
  // 退场闸门：收起从跟着 open 走，改成跟着 presence 走
  const { visible, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'popover',
      node: () => contentRef.value,
      // 整个输入行记为本层分支，点触发器算层内交互
      branches: () => [controlRef.value].filter(Boolean) as Element[],
      isModal: () => false,
    }),
    // 机器经这些取值函数拿节点与定位引擎：锚点是整个输入行，归还焦点的落点是触发钮
    refs: () => {
      // 定位引擎由适配器注入，机器只经端口驱动；锚点取整个输入行
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', () => controlRef.value)
      service.refs.set('getTriggerEl', () => triggerRef.value)
      service.refs.set('getFloatingEl', () => positionerRef.value)
      service.refs.set('getContentEl', () => contentRef.value)
    },
    isOpen: () => api.value.open,
    contentRef,
  })

  return { labelCount, visible, api, controlRef, triggerRef, positionerRef, contentRef, portalTarget }
}
