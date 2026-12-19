/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TransferApi, TransferSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectTransfer, transferMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface TransferContext {
  api: TransferApi
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<TransferSchema>
  rootRef: RefObject<HTMLDivElement | null>
}

/** 建穿梭框机器并接上表单重置，返回 connect 出的 api、服务与根节点引用。 */
export function useTransfer(props: TransferSchema['props']): TransferContext {
  const scope = useReactScope()
  // 两侧集合全由 collection + value + 搜索串推导，适配器不必注入 refs
  const rootRef = useRef<HTMLDivElement | null>(null)
  const service = useMachine(transferMachine, () => props, { fieldset: useFieldsetDisabled, host: rootRef, scope })
  useFormReset(service, rootRef)
  return { api: connectTransfer(service, reactNormalize), service, rootRef }
}
