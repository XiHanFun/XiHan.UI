/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { FormatInputApi, FormatInputSchema, FormatInputTranslations } from '@xihan-ui/headless'
import { connectFormatInput, formatInputMachine, formatInputTranslations } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface FormatInputContext {
  /** label 部件挂载时登记、卸载时注销；根的 aria-labelledby 据此决定输不输出。 */
  registerLabel: () => () => void
  api: FormatInputApi
  service: Service<FormatInputSchema>
  /** 解析后的文案，给标准结构里的名字与说明用。 */
  translations: FormatInputTranslations
}

/** 建格式输入的机器与连接层，并登记标题在场与否，让根节点只在有标题时引用它。 */
export function useFormatInput(props: FormatInputSchema['props']): FormatInputContext {
  // connect 按 scope 派生 label、样例与说明的 id，同页多实例的 IDREF 才不相撞
  const scope = useReactScope()
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(formatInputMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, scope })
  return { registerLabel, api: connectFormatInput(service, reactNormalize), service, translations: formatInputTranslations(service.prop) }
}
