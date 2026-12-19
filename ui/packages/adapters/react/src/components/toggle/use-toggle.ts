/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ToggleApi, ToggleSchema } from '@xihan-ui/headless'
import { connectToggle, toggleMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface ToggleContext {
  api: ToggleApi
  service: Service<ToggleSchema>
}

/** 建出切换按钮的机器（自动跟随外层 fieldset 的禁用）与 connect 产出的 api。 */
export function useToggle(props: ToggleSchema['props']): ToggleContext {
  const service = useMachine(toggleMachine, () => props, { fieldset: useFieldsetDisabled })
  return { api: connectToggle(service, reactNormalize), service }
}
