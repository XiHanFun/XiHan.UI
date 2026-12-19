/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes, Service } from '@xihan-ui/core'
import type { ListboxApi, ListboxSchema } from '@xihan-ui/headless'
import { connectListbox, listboxMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface ListboxContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<ListboxSchema>
  /** 值按 unknown 交：根组件按作者的值类型推断 V，部件之间只是转手。 */
  api: ListboxApi<PropTypes, unknown>
}

/** 建列表框状态机并连接：记录标题部件是否在场，并接上外层 fieldset 的禁用。 */
export function useListbox(props: ListboxSchema['props']): ListboxContext {
  const scope = useReactScope()
  // 连打检索缓冲存在机器的 refs 里，适配器不必注入 refs
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(listboxMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, scope })
  return { registerLabel, service, api: connectListbox<PropTypes, unknown>(service, reactNormalize) }
}
