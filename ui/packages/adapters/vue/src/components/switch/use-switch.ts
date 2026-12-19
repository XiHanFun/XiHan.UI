/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SwitchApi, SwitchSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { connectSwitch, switchMachine } from '@xihan-ui/headless'
import { computed } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface SwitchContext {
  api: ComputedRef<SwitchApi>
}

/** 建开关机器（随原生 fieldset 的禁用）；返回 connect 出的 api。 */
export function useSwitch(
  props: SwitchSchema['props'],
  onCheckedChange?: SwitchSchema['props']['onCheckedChange'],
): SwitchContext {
  useFieldsetDisabled()
  const service = useMachine(switchMachine, () => ({ ...props, onCheckedChange }))
  const api = computed(() => connectSwitch(service, vueNormalize))
  return { api }
}
