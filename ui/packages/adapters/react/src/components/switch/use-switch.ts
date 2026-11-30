/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { SwitchApi, SwitchSchema } from '@xihan-ui/headless'
import { connectSwitch, switchMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface SwitchContext {
  api: SwitchApi
  service: Service<SwitchSchema>
}

export function useSwitch(props: SwitchSchema['props']): SwitchContext {
  const service = useMachine(switchMachine, () => props, { fieldset: useFieldsetDisabled })
  return { api: connectSwitch(service, reactNormalize), service }
}
