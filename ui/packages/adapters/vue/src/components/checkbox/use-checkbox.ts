/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CheckboxApi, CheckboxSchema } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { checkboxMachine, connectCheckbox } from '@xihan-ui/headless'
import { computed } from 'vue'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { vueNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface CheckboxContext {
  api: ComputedRef<CheckboxApi>
}

/** 起复选框的机器并投影出 api；认原生 fieldset 的禁用。 */
export function useCheckbox(
  props: CheckboxSchema['props'],
  onCheckedChange?: CheckboxSchema['props']['onCheckedChange'],
): CheckboxContext {
  useFieldsetDisabled()
  const service = useMachine(checkboxMachine, () => ({ ...props, onCheckedChange }))
  const api = computed(() => connectCheckbox(service, vueNormalize))
  return { api }
}
