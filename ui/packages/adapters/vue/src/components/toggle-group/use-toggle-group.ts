/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes, Service } from '@xihan-ui/core'
import type { ToggleGroupApi, ToggleGroupSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { connectToggleGroup, toggleGroupMachine } from '@xihan-ui/headless'
import { computed } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface ToggleGroupContext {
  /** 值按 unknown 交：根组件按作者的值类型推断 V，部件之间只是转手。 */
  api: ComputedRef<ToggleGroupApi<PropTypes, unknown>>
  /** 状态机实例，供条目上报 DOM 侧的事实（卸载带走了焦点）。 */
  service: Service<ToggleGroupSchema>
}

// 不建 scope：connect 不派生任何 id
export function useToggleGroup(
  props: ToggleGroupSchema['props'],
  onValueChange?: ToggleGroupSchema['props']['onValueChange'],
): ToggleGroupContext {
  // onValueChange 由组件外壳（emit）或组合式调用方提供，随 props 一并喂给机器
  useFieldsetDisabled()
  const service = useMachine(toggleGroupMachine, () => ({ ...props, onValueChange }))
  const api = computed(() => connectToggleGroup<PropTypes, unknown>(service, vueNormalize))
  return { api, service }
}
