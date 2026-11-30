/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { DownloadTriggerApi, DownloadTriggerSchema } from '@xihan-ui/headless'
import { connectDownloadTrigger, downloadTriggerMachine } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'

export interface DownloadTriggerContext {
  api: DownloadTriggerApi
  service: Service<DownloadTriggerSchema>
}

// 不建 scope：connect 不派生任何 id
export function useDownloadTrigger(props: DownloadTriggerSchema['props']): DownloadTriggerContext {
  const service = useMachine(downloadTriggerMachine, () => props, { fieldset: useFieldsetDisabled })
  return { api: connectDownloadTrigger(service, reactNormalize), service }
}
