/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 use drawer 相关实现。

import type { Service } from '@xihan-ui/core'
import type { DrawerActionIntents, DrawerApi, DrawerSchema } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { connectDrawer, drawerMachine } from '@xihan-ui/headless'
import { useModalSurface } from '../dialog/use-modal-surface'

export interface DrawerContext {
  service: Service<DrawerSchema>
  api: ComputedRef<DrawerApi>
  rendered: Ref<boolean>
  contentRef: Ref<HTMLElement | null>
  backdropRef: Ref<HTMLElement | null>
  /** 浮层迁移到的位置：实例提供的容器 > 全局配置 > 单一落点。 */
  portalTarget: ComputedRef<string | Element>
  /** 标题与说明在不在场，由 XhDrawerTitle / XhDrawerDescription 登记；content 只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

/** 页脚确定与取消两颗钮的回调；pending 与 actionError 两个状态由这里持有。 */
export type DrawerActionNotifiers = Pick<DrawerActionIntents, 'onConfirm' | 'onConfirmError' | 'onCancelPress'>

export function useDrawer(
  props: DrawerSchema['props'],
  onOpenChange?: DrawerSchema['props']['onOpenChange'],
  container?: () => string | Element | null | undefined,
  onExitComplete?: DrawerSchema['props']['onExitComplete'],
  onPanelSizeChange?: DrawerSchema['props']['onPanelSizeChange'],
  actions: DrawerActionNotifiers = {},
): DrawerContext {
  return useModalSurface({
    machine: drawerMachine,
    connect: connectDrawer,
    props,
    callbacks: { onOpenChange, onExitComplete, onPanelSizeChange },
    actions,
    container,
    containable: true,
  })
}
