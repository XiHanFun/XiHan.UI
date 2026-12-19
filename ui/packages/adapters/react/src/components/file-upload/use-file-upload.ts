/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { FileUploadApi, FileUploadSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectFileUpload, fileUploadMachine } from '@xihan-ui/headless'
import { useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface FileUploadContext {
  /**
   * label 部件挂载时登记、卸载时注销。可聚焦部件的 aria-labelledby 据此决定输不输出；
   * 首帧（含服务端直出）还没登记，不写这条引用。
   */
  registerLabel: () => () => void
  api: FileUploadApi
  service: Service<FileUploadSchema>
  /** 表单重置的锚点：接在根节点上。 */
  rootRef: RefObject<HTMLElement | null>
}

/** 建出文件上传的状态机并连成 api：登记标题部件是否在场，把根节点交给机器作宿主，原生表单重置时同步清理。 */
export function useFileUpload(props: FileUploadSchema['props']): FileUploadContext {
  // scope id 走 React 的 useId，保证同页多实例的 IDREF 与隐藏输入不相撞
  const scope = useReactScope()
  const rootRef = useRef<HTMLElement | null>(null)
  const { present: labelled, register: registerLabel } = usePartPresence()
  const service = useMachine(fileUploadMachine, () => ({ ...props, labelled }), { fieldset: useFieldsetDisabled, host: rootRef, scope })

  // 文件清单攥在机器里，原生 reset 只清掉那份 type=file 的影子输入（它本来就恒是空串）
  useFormReset(service, rootRef)

  return { registerLabel, api: connectFileUpload(service, reactNormalize), service, rootRef }
}
