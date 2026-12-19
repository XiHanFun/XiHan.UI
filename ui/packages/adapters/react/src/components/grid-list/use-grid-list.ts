/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { GridListApi, GridListSchema } from '@xihan-ui/headless'
import { connectGridList, gridListMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useMachine } from '../../runtime/use-machine'

export interface GridListContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: GridListApi
  service: Service<GridListSchema>
}

/** 登记标题是否在场，建机器（接上原生 fieldset 的禁用），返回 api 与登记函数。 */
export function useGridList(props: GridListSchema['props']): GridListContext {
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(gridListMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled })
  return { registerLabel, api: connectGridList(service, reactNormalize), service }
}
