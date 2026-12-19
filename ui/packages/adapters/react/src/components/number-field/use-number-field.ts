/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { NumberFieldApi, NumberFieldSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectNumberField, numberFieldMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface NumberFieldContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: NumberFieldApi
  service: Service<NumberFieldSchema>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建数字输入框的机器：接 scope、字段集禁用、表单重置，并把标题是否在场告诉机器；返回 connect 出的 api 与根节点引用。 */
export function useNumberField(props: NumberFieldSchema['props']): NumberFieldContext {
  // connect 按 scope 派生 label 与 input 的 id，同页多实例的 IDREF 才不相撞
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(numberFieldMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope })

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生
  useFormReset(service, rootRef)

  return { registerLabel, api: connectNumberField(service, reactNormalize), service, rootRef }
}
