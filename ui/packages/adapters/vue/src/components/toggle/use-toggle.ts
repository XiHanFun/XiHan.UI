/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ToggleApi, ToggleSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { connectToggle, toggleMachine } from '@xihan-ui/headless'
import { computed } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface ToggleContext {
  api: ComputedRef<ToggleApi>
}

/** 建出切换按钮的机器（自动跟随外层 fieldset 的禁用）与 connect 产出的 api；onPressedChange 随 props 一并交给机器。 */
export function useToggle(
  props: ToggleSchema['props'],
  onPressedChange?: ToggleSchema['props']['onPressedChange'],
): ToggleContext {
  // onPressedChange 由外壳（emit）或组合式调用方提供，随 props 一并喂给机器
  useFieldsetDisabled()
  const service = useMachine(toggleMachine, () => ({ ...props, onPressedChange }))
  const api = computed(() => connectToggle(service, vueNormalize))
  return { api }
}
