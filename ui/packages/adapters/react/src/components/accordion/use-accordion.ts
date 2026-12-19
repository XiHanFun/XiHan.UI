/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RuntimeConfig, Service } from '@xihan-ui/core'
import type { AccordionApi, AccordionSchema } from '@xihan-ui/headless'
import { createRuntimeConfig } from '@xihan-ui/core'
import { accordionMachine, connectAccordion } from '@xihan-ui/headless'
import { useMemo } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { useReactIdGenerator, useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface AccordionContext {
  api: AccordionApi
  service: Service<AccordionSchema>
  /** 每个面板各自建立退场闸门，共用这一份运行期配置；服务端为 null，闸门退化为跟随展开态。 */
  config: RuntimeConfig | null
}

/** 起手风琴状态机，并建好各内容区退场闸门共用的运行配置；返回 connect 出的 api、机器服务与配置。 */
export function useAccordion(props: AccordionSchema['props']): AccordionContext {
  const idGenerator = useReactIdGenerator()
  const scope = useReactScope()
  const service = useMachine(accordionMachine, () => props, { fieldset: useFieldsetDisabled, scope })

  // 服务端渲染没有 document：不建运行配置，退场闸门也就不工作
  const config = useMemo(
    () => (typeof document === 'undefined' ? null : createRuntimeConfig({ scope, idGenerator })),
    [scope, idGenerator],
  )

  return { api: connectAccordion(service, reactNormalize), service, config }
}
