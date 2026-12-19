/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { FilterBuilderApi, FilterBuilderSchema, FilterBuilderTranslations } from '@xihan-ui/headless'
import { connectFilterBuilder, filterBuilderMachine, filterBuilderTranslations } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface FilterBuilderContext {
  /** label 部件挂载时登记、卸载时注销；根的 aria-labelledby 据此决定输不输出。 */
  registerLabel: () => () => void
  api: FilterBuilderApi
  service: Service<FilterBuilderSchema>
  /** 解析后的文案，给标准结构里的文字用。 */
  translations: FilterBuilderTranslations
}

/** 建出条件树编辑器的状态机并连成 api：登记标题部件是否在场，同时给出当前文案。 */
export function useFilterBuilder(props: FilterBuilderSchema['props']): FilterBuilderContext {
  // connect 按 scope 派生 label、条件与「加条件」钮的 id，同页多实例的 IDREF 与落焦才不相撞
  const scope = useReactScope()
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(filterBuilderMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, scope })
  return { registerLabel, api: connectFilterBuilder(service, reactNormalize), service, translations: filterBuilderTranslations(service.prop) }
}
