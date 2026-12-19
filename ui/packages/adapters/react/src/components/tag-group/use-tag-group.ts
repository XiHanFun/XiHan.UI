/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TagGroupApi, TagGroupSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectTagGroup, tagGroupMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface TagGroupContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: TagGroupApi
  /** 状态机实例，供部件上报 DOM 侧的事实（如标签卸载带走了焦点）。 */
  service: Service<TagGroupSchema>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 创建标签组状态机，接上表单重置与 fieldset 禁用，并返回 connect 接口、服务与根节点引用。 */
export function useTagGroup(props: TagGroupSchema['props']): TagGroupContext {
  const scope = useReactScope()
  // 连打检索缓冲存在机器的 refs 里，适配器不必注入 refs
  const { present: labelled, register: registerLabel } = usePartPresence()
  const rootRef = useRef<HTMLElement | null>(null)
  const service = useMachine(tagGroupMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope })
  // 选中集合攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置选中值不会回到初值
  useFormReset(service, rootRef)
  return { registerLabel, api: connectTagGroup(service, reactNormalize), service, rootRef }
}
