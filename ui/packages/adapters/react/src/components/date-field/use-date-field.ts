/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { DateFieldApi, DateFieldSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectDateField, dateFieldMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface DateFieldContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  /** 状态机实例，供部件上报 DOM 侧的事实。 */
  service: Service<DateFieldSchema>
  api: DateFieldApi
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 创建日期输入：登记标题部件是否存在，启动机器，接上表单重置并生成 connect 接口。 */
export function useDateField(props: DateFieldSchema['props']): DateFieldContext {
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const { present: labelled, register: registerLabel } = usePartPresence()
  // labelled 告诉机器有没有标题节点，决定段位的 aria-labelledby 指不指过去
  const service = useMachine(dateFieldMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope })

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生
  useFormReset(service, rootRef)

  return { registerLabel, service, api: connectDateField(service, reactNormalize), rootRef }
}
