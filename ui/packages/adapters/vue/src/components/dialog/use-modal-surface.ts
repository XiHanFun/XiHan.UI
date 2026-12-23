/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 对话框与抽屉共用的模态面骨架：两者在 headless 跑同一台机器（抽屉在它上面多了贴边与改尺），
// 这里接的浮层、标题说明在场、确认事务都一样，只差抽屉多一个局部容器。

import type { MachineConfig, Service } from '@xihan-ui/core'
import type { DialogActionIntents, DialogConfirmErrorDetails, DialogSchema, DrawerSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { createScope } from '@xihan-ui/core'
import { computed, ref } from 'vue'
import { vueNormalize } from '../../runtime/normalize-props'
import { useTitleDescriptionPresence } from '../../runtime/title-description'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'
import { createVueIdGenerator } from '../../runtime/vue-id'

/** 页脚确定与取消两颗钮的回调；pending 与 actionError 两个状态由骨架持有。 */
export type ModalSurfaceActionNotifiers = Pick<DialogActionIntents, 'onConfirm' | 'onConfirmError' | 'onCancelPress'>

export interface ModalSurfaceOptions<S extends DialogSchema | DrawerSchema, Api> {
  machine: MachineConfig<S>
  connect: (service: Service<S>, normalize: typeof vueNormalize, intents: DialogActionIntents) => Api
  props: S['props']
  /** 交给机器的回调（onOpenChange、onExitComplete，抽屉另有 onPanelSizeChange）。 */
  callbacks: Partial<S['props']>
  actions?: ModalSurfaceActionNotifiers
  /**
   * 局部容器（抽屉）。给了这一项，两件事都从它派生：contained 交给机器（皮肤据此把遮罩与定位层
   * 从 fixed 换成 absolute），同一个值又是浮层的落点。对话框不给。
   */
  container?: () => string | Element | null | undefined
  /** 机器认不认 contained；抽屉认，对话框不认。 */
  containable?: boolean
}

export interface ModalSurface<S extends DialogSchema | DrawerSchema, Api> {
  service: Service<S>
  api: ComputedRef<Api>
  /** 浮层迁移到的位置：实例提供的容器 > 全局配置 > 单一落点。 */
  portalTarget: ComputedRef<string | Element>
  rendered: Ref<boolean>
  contentRef: Ref<HTMLElement | null>
  backdropRef: Ref<HTMLElement | null>
  /** 标题与说明（抽屉另有正文段与关闭钮）在不在场，由部件自己登记；content 只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 对话框与抽屉共用的模态面板上下文：建机器、确认挂起状态与浮层资源，返回 api、退场闸门与各节点引用。 */
export function useModalSurface<S extends DialogSchema | DrawerSchema, Api>(options: ModalSurfaceOptions<S, Api>): ModalSurface<S, Api> {
  const { props, container } = options
  const contentRef = ref<HTMLElement | null>(null)
  const backdropRef = ref<HTMLElement | null>(null)

  const idGen = createVueIdGenerator()
  const scope = createScope(null, idGen)
  const presence = useTitleDescriptionPresence()
  // ref 同步写入：thenable 被识别的同一拍里，机器就要开始拒绝 Escape 与层外交互关闭
  const pending = ref(false)
  const actionError = ref<DialogConfirmErrorDetails | null>(null)
  // 派生项都在 getter 里算：在 setup 期展开 props 会把响应式冻住，之后改 placement / open 这些都推不动了
  const service = useMachine(options.machine, () => ({
    ...props,
    closeOnEscape: pending.value ? false : props.closeOnEscape,
    closeOnInteractOutside: pending.value ? false : props.closeOnInteractOutside,
    // 显式写了 contained 以它为准；没写则「给了容器即局部」
    ...(options.containable ? { contained: (props as DrawerSchema['props']).contained ?? container?.() != null } : {}),
    parts: presence.parts.value,
    ...options.callbacks,
  }) as Partial<S['props']>, scope)

  const api = computed(() => options.connect(service, vueNormalize, {
    ...options.actions,
    pending: pending.value,
    onPendingChange: (next) => { pending.value = next },
    actionError: actionError.value,
    onActionErrorChange: (next) => { actionError.value = next },
  }))
  // 内容与遮罩的退场动画共同决定何时收起；服务端没有 DOM，可见与否跟着展开态走
  const { visible: rendered, portalTarget } = useOverlay({
    scope,
    idGenerator: idGen,
    service,
    layer: () => ({
      kind: 'modal',
      node: () => contentRef.value,
      branches: () => [],
      isModal: () => props.modal ?? true,
      surfaces: () => [backdropRef.value].filter(Boolean) as Element[],
    }),
    // 机器建好时告诉它到哪里取内容节点；这类面板没有触发钮锚点，也没有额外的层内分支
    refs: () => {
      service.refs.set('getContentEl', () => contentRef.value)
      service.refs.set('getTriggerEl', () => null)
      service.refs.set('branches', () => [])
    },
    isOpen: () => service.state.get() === 'open',
    contentRef,
    additionalExitRefs: [backdropRef],
    // 不靠落位藏面板：焦点陷阱与滚动锁所在的浮层按需块到了才露出内容
    awaitOverlayKit: true,
    // 实例给的容器优先；没给就问全局配置；都没有才落单一落点
    container,
  })

  return { service, api, rendered, contentRef, backdropRef, portalTarget, presence }
}
