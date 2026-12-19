/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, RuntimeConfig } from '@xihan-ui/core'
import type { PaginationApi, PaginationSchema, PaginationServices, SelectSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import { createRuntimeConfig, createScope } from '@xihan-ui/core'
import { connectPagination, paginationMachine, paginationPageSizeSelectProps, selectMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { computed, ref } from 'vue'
import { useXhConfig } from '../../config/config'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useOverlayExit } from '../../runtime/use-overlay-exit'
import { createVueIdGenerator } from '../../runtime/vue-id'

export interface PaginationContext {
  api: ComputedRef<PaginationApi>
  /** 展开的省略位，定位锚点。 */
  ellipsisRef: Ref<HTMLElement | null>
  /** 被定位的浮层。 */
  positionerRef: Ref<HTMLElement | null>
  /** 消解层节点。 */
  contentRef: Ref<HTMLElement | null>
  /** 当前是否应当渲染：退场动画播完之前仍为真。 */
  visible: Ref<boolean>
  /** 浮层迁移到的位置：全局配置的 portalContainer > body。 */
  portalTarget: ComputedRef<string | Element>
  /** 每页条数下拉的触发器，它是该层的定位锚点。 */
  pageSizeTriggerRef: Ref<HTMLElement | null>
  pageSizePositionerRef: Ref<HTMLElement | null>
  pageSizeContentRef: Ref<HTMLElement | null>
  /** 下拉层当前是否应当渲染；与省略位层各自使用独立的闸门。 */
  pageSizeVisible: Ref<boolean>
}

/** 建分页的两台机器（翻页机与内嵌的每页条数下拉）：接 scope、浮层定位与消解层、退场闸门，返回响应式的 connect api 与各节点引用。 */
export function usePagination(
  props: PaginationSchema['props'],
  onPageChange?: PaginationSchema['props']['onPageChange'],
  onPageSizeChange?: PaginationSchema['props']['onPageSizeChange'],
): PaginationContext {
  const xhConfig = useXhConfig()
  const ellipsisRef = ref<HTMLElement | null>(null)
  const positionerRef = ref<HTMLElement | null>(null)
  const contentRef = ref<HTMLElement | null>(null)

  const pageSizeTriggerRef = ref<HTMLElement | null>(null)
  const pageSizePositionerRef = ref<HTMLElement | null>(null)
  const pageSizeContentRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const service = useMachine(
    paginationMachine,
    () => ({ ...props, onPageChange, onPageSizeChange }),
    scope,
  )
  // 内嵌下拉的 props 从翻页机现读，翻页机须先建立；两台共用一份 scope，
  // part id 里带组件名区分，不会撞
  const pageSizeSelect = useMachine<SelectSchema>(
    selectMachine,
    () => paginationPageSizeSelectProps(service),
    scope,
    { formField: false },
  )
  const services: PaginationServices = { root: service, pageSizeSelect }

  // 服务端没有 DOM，也就没有定位与消解层；退场闸门在 config 为 null 时退化成「跟着展开态」
  let config: RuntimeConfig | null = null

  // 服务端没有 DOM：不建运行时配置，也就不接定位与消解层
  if (typeof document !== 'undefined') {
    config = createRuntimeConfig({ scope, idGenerator: idGen })

    // 只提供注册函数，入栈出栈由机器的 trackLayer 效应按可见态驱动
    const registerLayer = (): { layer: Layer, dispose: Cleanup } => config!.layerRegistry.register({
      kind: 'popover',
      node: () => contentRef.value,
      // 省略位记为本层分支：指针按在它上面算层内交互，不该判成点了外面。
      // 浮层壳一并记上：页码列表之外还浮着自绘滚动条，按住它拖动不该把列表消解掉
      branches: () => [ellipsisRef.value, positionerRef.value].filter(Boolean) as Element[],
      // 摊开的页码是非模态的：不陷焦点、不锁滚动、无遮罩
      isModal: () => false,
      surfaces: () => [],
    })

    // 下拉自己一层：触发器记为本层分支，点它算层内交互
    const registerPageSizeLayer = (): { layer: Layer, dispose: Cleanup } => config!.layerRegistry.register({
      kind: 'popover',
      node: () => pageSizeContentRef.value,
      branches: () => [pageSizeTriggerRef.value].filter(Boolean) as Element[],
      isModal: () => false,
      surfaces: () => [],
    })

    service.refs.set('config', config)
    service.refs.set('registerLayer', registerLayer)
    service.refs.set('position', createDeferredPositionEngine())

    pageSizeSelect.refs.set('config', config)
    pageSizeSelect.refs.set('registerLayer', registerPageSizeLayer)
    pageSizeSelect.refs.set('position', createDeferredPositionEngine())
  }

  pageSizeSelect.refs.set('getAnchorEl', () => pageSizeTriggerRef.value)
  pageSizeSelect.refs.set('getTriggerEl', () => pageSizeTriggerRef.value)
  pageSizeSelect.refs.set('getFloatingEl', () => pageSizePositionerRef.value)
  pageSizeSelect.refs.set('getContentEl', () => pageSizeContentRef.value)

  // 元素 getter 在无 DOM 环境下也要设：连接层与效应经它们取节点
  service.refs.set('getAnchorEl', () => ellipsisRef.value)
  service.refs.set('getFloatingEl', () => positionerRef.value)
  service.refs.set('getContentEl', () => contentRef.value)

  const api = computed(() => connectPagination(services, vueNormalize))
  // 退场闸门：收起从跟着展开态走，改成跟着 presence 走
  const visible = useOverlayExit({
    config,
    isOpen: () => api.value.openEllipsis != null,
    contentRef,
    onPresence: presence => service.refs.set('presence', presence),
  })
  const pageSizeVisible = useOverlayExit({
    config,
    isOpen: () => api.value.pageSizeSelect.open,
    contentRef: pageSizeContentRef,
  })
  const portalTarget = computed<string | Element>(
    () => xhConfig.value.portalContainer?.() ?? config?.portalContainer() ?? 'body',
  )

  return {
    api,
    ellipsisRef,
    positionerRef,
    contentRef,
    visible,
    portalTarget,
    pageSizeTriggerRef,
    pageSizePositionerRef,
    pageSizeContentRef,
    pageSizeVisible,
  }
}
