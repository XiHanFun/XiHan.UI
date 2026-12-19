/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Layer, Service } from '@xihan-ui/core'
import type { PopconfirmApi, PopconfirmConfirmErrorDetails, PopconfirmIntents, PopconfirmNotifiers, PopconfirmOverlayProps, PopoverSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import type { OverlayWiring } from '../../runtime/use-overlay'
import { connectPopconfirm, popoverMachine } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { useCallback, useRef, useState } from 'react'
import { invalidateMachineProps } from '../../runtime/create-react-runtime'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useTitleDescriptionPresence } from '../../runtime/title-description'
import { useLatest } from '../../runtime/use-latest'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

export interface PopconfirmContext extends OverlayWiring {
  service: Service<PopoverSchema>
  api: PopconfirmApi
  /** 定位锚点。 */
  triggerRef: RefObject<HTMLElement | null>
  /** 被定位的浮层壳。 */
  positionerRef: RefObject<HTMLElement | null>
  /** 浮层本体，退场动画从它上面探测。 */
  contentRef: RefObject<HTMLElement | null>
  /** 标题与说明在不在场，由 XhPopconfirmTitle / XhPopconfirmDescription 登记；content 只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 建立气泡确认：开合与定位复用 popover 机器，另自持确认的挂起与出错状态，返回 api、机器与各节点 ref。 */
export function usePopconfirm(
  props: PopconfirmOverlayProps,
  notify?: PopconfirmNotifiers,
): PopconfirmContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const triggerRef = useRef<HTMLElement | null>(null)
  const positionerRef = useRef<HTMLElement | null>(null)
  const contentRef = useRef<HTMLElement | null>(null)
  const serviceRef = useRef<Service<PopoverSchema> | null>(null)

  const initialOpen = (props.open ?? props.defaultOpen) ?? false
  // 事务状态既要进 React 渲染，也要同步落 ref：确认回调返回 thenable 的同一拍里，
  // Escape / 层外交互就可能到达机器，不能等下一轮渲染才开始拦截。
  const [pending, setPendingState] = useState(false)
  const pendingRef = useRef(false)
  const [actionError, setActionError] = useState<PopconfirmConfirmErrorDetails | null>(null)

  const layer = useCallback((): Omit<Layer, 'id' | 'node' | 'surfaces'> => ({
    kind: 'popover',
    // trigger 记为本层分支，点它算层内交互；浮层壳一并记上：面板之外还浮着自绘滚动条，
    // 按住它拖动不该把面板消解掉
    branches: () => [triggerRef.current, positionerRef.current].filter(Boolean) as Element[],
    // 气泡确认不陷焦点、不锁滚动、无遮罩
    isModal: () => false,
  }), [])

  const overlay = useOverlay({
    scope,
    idGenerator,
    initialOpen,
    isOpen: () => serviceRef.current?.state.get() === 'open',
    layer,
    node: () => contentRef.current,
    // 把定位引擎与各节点的取用函数登记进机器的 refs
    refs: (service) => {
      // 定位引擎由适配器注入，机器只经端口驱动
      service.refs.set('position', createDeferredPositionEngine())
      service.refs.set('getAnchorEl', () => triggerRef.current)
      service.refs.set('getFloatingEl', () => positionerRef.current)
      service.refs.set('getContentEl', () => contentRef.current)
    },
  })

  // 开合、定位、消解层与焦点域全交给 popover 机器；气泡确认只多出确认/取消两个意图，
  // 它们不改开合以外的状态，走 connect 不进机器。
  // modal 与 translations 不往下传：不陷焦点，按钮文案由作者写在节点里。
  // 每帧现搭这份 props，消解那一刻读到的 closeOnEscape / closeOnInteractOutside 就是此刻这一份
  const presence = useTitleDescriptionPresence()
  const service = useMachine(popoverMachine, (): PopoverSchema['props'] => ({
    open: props.open,
    defaultOpen: props.defaultOpen,
    placement: props.placement,
    offset: props.offset,
    crossOffset: props.crossOffset,
    flip: props.flip,
    boundary: props.boundary,
    dir: props.dir,
    disabled: props.disabled,
    initialFocus: props.initialFocus,
    restoreFocus: props.restoreFocus,
    lazyMount: props.lazyMount,
    unmountOnExit: props.unmountOnExit,
    // 确认挂起期间关掉 Escape 与层外交互收起，等事务落定再说
    closeOnEscape: pendingRef.current ? false : props.closeOnEscape,
    closeOnInteractOutside: pendingRef.current ? false : props.closeOnInteractOutside,
    size: props.size,
    parts: presence.parts,
    onOpenChange: notify?.onOpenChange,
    onExitComplete: notify?.onExitComplete,
  }), {
    fieldset: useFieldsetDisabled,
    host: triggerRef,
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  // 每次点击现读 notify，宿主换回调也立刻生效；onConfirm 的返回值原样透传，异步门靠它
  const notifyRef = useLatest(notify)
  const intents: PopconfirmIntents = {
    onConfirm: () => notifyRef.current?.onConfirm?.(),
    onConfirmError: details => notifyRef.current?.onConfirmError?.(details),
    onCancelPress: () => { notifyRef.current?.onCancelPress?.() },
    pending,
    // 挂起开始或结束时调用：同步写 ref 并作废 props 记忆，再更新渲染状态
    onPendingChange: (next) => {
      // ref 同步落位，props 记忆当场作废：机器下一次读 props 立刻看到拦截态，
      // 不等这次状态更新提交。除此之外的 props 都是渲染可见的，不走这个口子。
      pendingRef.current = next
      invalidateMachineProps()
      setPendingState(next)
    },
    actionError,
    onActionErrorChange: setActionError,
  }

  return {
    ...overlay,
    service,
    api: connectPopconfirm(service, intents, reactNormalize),
    triggerRef,
    positionerRef,
    contentRef,
    presence,
  }
}
