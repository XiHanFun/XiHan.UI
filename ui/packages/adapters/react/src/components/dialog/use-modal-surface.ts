/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 对话框与抽屉共用的模态面骨架：两者在 headless 跑同一台机器（抽屉在它上面多了贴边与改尺），
// 这里接的浮层、标题说明在场、确认事务都一样，只差抽屉多一个局部容器。

import type { Layer, MachineConfig, Service } from '@xihan-ui/core'
import type { DialogActionIntents, DialogConfirmErrorDetails, DialogSchema, DrawerSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import type { OverlayWiring } from '../../runtime/use-overlay'
import { useCallback, useRef, useState } from 'react'
import { invalidateMachineProps } from '../../runtime/create-react-runtime'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useTitleDescriptionPresence } from '../../runtime/title-description'
import { useLatest } from '../../runtime/use-latest'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

/** 页脚确定与取消两颗钮的回调；pending 与 actionError 两个状态由骨架持有。 */
export type ModalSurfaceActionNotifiers = Pick<DialogActionIntents, 'onConfirm' | 'onConfirmError' | 'onCancelPress'>

export interface ModalSurfaceOptions<S extends DialogSchema | DrawerSchema, Api> {
  machine: MachineConfig<S>
  connect: (service: Service<S>, normalize: typeof reactNormalize, intents: DialogActionIntents) => Api
  props: S['props']
  actions?: ModalSurfaceActionNotifiers
  /**
   * 局部容器（抽屉）。给了这一项，两件事都从它派生：contained 交给机器（皮肤据此把遮罩与定位层
   * 从 fixed 换成 absolute），同一个值又是浮层的落点。对话框不给。
   */
  container?: () => Element | null
  /** 机器认不认 contained；抽屉认，对话框不认。 */
  containable?: boolean
}

export interface ModalSurface<S extends DialogSchema | DrawerSchema, Api> extends OverlayWiring {
  service: Service<S>
  api: Api
  contentRef: RefObject<HTMLElement | null>
  backdropRef: RefObject<HTMLElement | null>
  /** 标题与说明（抽屉另有正文段与关闭钮）在不在场，由部件自己登记；content 只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 对话框与抽屉共用的模态面板上下文：建浮层资源、确认挂起状态与机器，返回 connect 出的 api 与各节点引用。 */
export function useModalSurface<S extends DialogSchema | DrawerSchema, Api>(options: ModalSurfaceOptions<S, Api>): ModalSurface<S, Api> {
  const { props, container } = options
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const contentRef = useRef<HTMLElement | null>(null)
  const backdropRef = useRef<HTMLElement | null>(null)
  const modalRef = useLatest(props.modal)

  // 机器还没建出来，首帧的展开态先按 props 算：与 initialState 同一条判定
  const initialOpen = (props.open ?? props.defaultOpen) ?? false
  // 建好之后进出场跟着机器状态走；渲染期写进 ref，提交后的效应现读
  const serviceRef = useRef<Service<S> | null>(null)

  const layer = useCallback((): Omit<Layer, 'id' | 'node' | 'surfaces'> => ({
    kind: 'modal',
    branches: () => [],
    isModal: () => modalRef.current ?? true,
  }), [])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen,
    // 不靠落位藏面板：焦点陷阱与滚动锁所在的浮层按需块到了才露出内容
    awaitOverlayKit: true,
    isOpen: () => serviceRef.current?.state.get() === 'open',
    layer,
    node: () => contentRef.current,
    surfaces: () => [backdropRef.current].filter(Boolean) as Element[],
    additionalExitNodes: () => [backdropRef.current],
    container,
    // 机器建好时告诉它到哪里取内容节点；这类面板没有触发钮锚点，也没有额外的层内分支
    refs: (service) => {
      service.refs.set('getContentEl', () => contentRef.current)
      service.refs.set('getTriggerEl', () => null)
      service.refs.set('branches', () => [])
    },
  })

  // 事务状态既要进 React 渲染，也要同步落 ref：确认回调返回 thenable 的同一拍里，
  // Escape / 层外交互就可能到达机器，不能等下一轮渲染才开始拦截
  const [pending, setPendingState] = useState(false)
  const pendingRef = useRef(false)
  const [actionError, setActionError] = useState<DialogConfirmErrorDetails | null>(null)

  const presence = useTitleDescriptionPresence()
  const service = useMachine(options.machine, () => ({
    ...props,
    closeOnEscape: pendingRef.current ? false : props.closeOnEscape,
    closeOnInteractOutside: pendingRef.current ? false : props.closeOnInteractOutside,
    ...(options.containable ? { contained: (props as DrawerSchema['props']).contained ?? container?.() != null } : {}),
    parts: presence.parts,
  }) as Partial<S['props']>, {
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  // 每次点击现读回调，宿主换回调也立刻生效；onConfirm 的返回值原样透传，异步门靠它
  const actionsRef = useLatest(options.actions)
  const intents: DialogActionIntents = {
    onConfirm: () => actionsRef.current?.onConfirm?.(),
    onConfirmError: details => actionsRef.current?.onConfirmError?.(details),
    onCancelPress: () => { actionsRef.current?.onCancelPress?.() },
    pending,
    // 确认挂起状态变化：同时写进 ref 与 state
    onPendingChange: (next) => {
      // ref 同步落位，props 记忆当场作废：机器下一次读 props 立刻看到拦截态
      pendingRef.current = next
      invalidateMachineProps()
      setPendingState(next)
    },
    actionError,
    onActionErrorChange: setActionError,
  }

  return { ...overlay, service, api: options.connect(service, reactNormalize, intents), contentRef, backdropRef, presence }
}
