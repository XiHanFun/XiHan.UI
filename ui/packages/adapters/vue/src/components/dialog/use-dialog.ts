/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { DialogActionIntents, DialogApi, DialogSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { connectDialog, dialogMachine } from '@xihan-ui/headless'
import { useModalSurface } from './use-modal-surface'

export interface DialogContext {
  service: Service<DialogSchema>
  api: ComputedRef<DialogApi>
  /** 浮层迁移到的位置：全局配置 > 单一落点。 */
  portalTarget: ComputedRef<string | Element>
  rendered: Ref<boolean>
  contentRef: Ref<HTMLElement | null>
  backdropRef: Ref<HTMLElement | null>
  /** 标题与说明在不在场，由 XhDialogTitle / XhDialogDescription 登记；content 只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 页脚确定与取消两颗钮的回调；pending 与 actionError 两个状态由这里持有。 */
export type DialogActionNotifiers = Pick<DialogActionIntents, 'onConfirm' | 'onConfirmError' | 'onCancelPress'>

/** 对话框的上下文：交给通用模态面板组合式，带上对话框的机器、connect 与开合回调。 */
export function useDialog(
  props: DialogSchema['props'],
  onOpenChange?: DialogSchema['props']['onOpenChange'],
  onExitComplete?: DialogSchema['props']['onExitComplete'],
  actions: DialogActionNotifiers = {},
): DialogContext {
  return useModalSurface({ machine: dialogMachine, connect: connectDialog, props, callbacks: { onOpenChange, onExitComplete }, actions })
}
