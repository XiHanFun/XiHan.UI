/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { ClipboardApi, ClipboardSchema } from '@xihan-ui/headless'
import { clipboardMachine, connectClipboard } from '@xihan-ui/headless'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface ClipboardContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: ClipboardApi
  service: Service<ClipboardSchema>
}

/** 建剪贴板：机器随 props 更新，返回 api、服务与标题登记函数。 */
export function useClipboard(props: ClipboardSchema['props']): ClipboardContext {
  // connect 要派生 label 与 input 的 id，因此建 scope：同页多份 IDREF 才不会相撞
  const scope = useReactScope()
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(clipboardMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, scope })
  return { registerLabel, api: connectClipboard(service, reactNormalize), service }
}
