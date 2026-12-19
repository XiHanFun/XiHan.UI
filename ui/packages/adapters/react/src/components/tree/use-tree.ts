/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TreeApi, TreeSchema } from '@xihan-ui/headless'
import { connectTree, treeMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface TreeContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: TreeApi
  /** 状态机实例，供部件上报 DOM 侧的事实（如节点卸载带走了焦点）。 */
  service: Service<TreeSchema>
}

/** 建树机器：标题是否在场经登记传给机器（决定 aria-labelledby），返回 connect 出的 api 与服务。 */
export function useTree(props: TreeSchema['props']): TreeContext {
  const scope = useReactScope()
  // 连打检索缓冲存在机器的 refs 里，适配器不必注入 refs
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(treeMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, scope })
  return { registerLabel, api: connectTree(service, reactNormalize), service }
}
