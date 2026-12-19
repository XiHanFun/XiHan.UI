/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { CheckboxApi, CheckboxSchema } from '@xihan-ui/headless'
import { checkboxMachine, connectCheckbox } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface CheckboxContext {
  api: CheckboxApi
  service: Service<CheckboxSchema>
}

/** 起复选框的机器并投影出 api；认原生 fieldset 的禁用。 */
export function useCheckbox(props: CheckboxSchema['props']): CheckboxContext {
  const service = useMachine(checkboxMachine, () => props, { fieldset: useFieldsetDisabled })
  return { api: connectCheckbox(service, reactNormalize), service }
}
