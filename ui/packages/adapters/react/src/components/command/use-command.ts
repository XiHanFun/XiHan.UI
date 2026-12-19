/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Layer, Service } from '@xihan-ui/core'
import type { CommandApi, CommandSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { OverlayWiring } from '../../runtime/use-overlay'
import { commandMachine, connectCommand } from '@xihan-ui/headless'
import { useCallback, useRef } from 'react'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useLatest } from '../../runtime/use-latest'
import { useMachine } from '../../runtime/use-machine'
import { useOverlay } from '../../runtime/use-overlay'

export interface CommandContext extends OverlayWiring {
  service: Service<CommandSchema>
  api: CommandApi
  contentRef: RefObject<HTMLElement | null>
  backdropRef: RefObject<HTMLElement | null>
  listRef: RefObject<HTMLElement | null>
  inputRef: RefObject<HTMLInputElement | null>
}

/** 命令面板的运行时：建各部件 ref、模态浮层（含遮罩的退场）、状态机，并把 api 与 ref 打包成上下文。 */
export function useCommand(props: CommandSchema['props']): CommandContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const contentRef = useRef<HTMLElement | null>(null)
  const backdropRef = useRef<HTMLElement | null>(null)
  const listRef = useRef<HTMLElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const serviceRef = useRef<Service<CommandSchema> | null>(null)
  const modalRef = useLatest(props.modal)

  const initialOpen = (props.open ?? props.defaultOpen) ?? false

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
    additionalExitNodes: () => [backdropRef.current],
    surfaces: () => [backdropRef.current].filter(Boolean) as Element[],
    // 机器创建后登记取面板、列表、输入框节点的函数
    refs: (service) => {
      service.refs.set('getContentEl', () => contentRef.current)
      service.refs.set('getListEl', () => listRef.current)
      service.refs.set('getInputEl', () => inputRef.current)
    },
  })

  const service = useMachine(commandMachine, () => props, {
    scope,
    onCreate: overlay.onCreate as never,
  })
  serviceRef.current = service

  return {
    ...overlay,
    service,
    api: connectCommand(service, reactNormalize),
    contentRef,
    backdropRef,
    listRef,
    inputRef,
  }
}
