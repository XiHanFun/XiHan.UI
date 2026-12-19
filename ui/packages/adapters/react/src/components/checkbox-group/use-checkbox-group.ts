/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes, Service } from '@xihan-ui/core'
import type { CheckboxGroupApi, CheckboxGroupSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { checkboxGroupMachine, connectCheckboxGroup } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface CheckboxGroupContext {
  /** 值按 unknown 交：根组件按作者的值类型推断 V，部件之间只是转手。 */
  api: CheckboxGroupApi<PropTypes, unknown>
  service: Service<CheckboxGroupSchema>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
  /**
   * label 部件挂载时登记、卸载时注销。根的 aria-labelledby 据此决定输不输出：
   * 只看 label 属性有没有值不够，手写选项时标题可能根本没渲染。
   */
  registerLabel: () => () => void
}

/** 建复选组：同页多实例各自一个 scope，机器随 props 更新，返回 api、服务、根引用与标题登记函数。 */
export function useCheckboxGroup(props: CheckboxGroupSchema['props']): CheckboxGroupContext {
  // connect 要按 scope 派生 label 与全选格的 id，同页多实例的 IDREF 才不相撞
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(checkboxGroupMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope })

  // 选中集合攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生
  useFormReset(service, rootRef)

  return { api: connectCheckboxGroup<PropTypes, unknown>(service, reactNormalize), service, rootRef, registerLabel }
}
