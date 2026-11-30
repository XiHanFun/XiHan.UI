/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { NotificationApi, NotificationItemApi, NotificationOptions } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { createStrictContext } from '../../runtime/strict-context'

export interface NotificationContext {
  api: ComputedRef<NotificationApi>
  /** 作用域包装节点：条目到达的追踪挂在它上面。 */
  rootRef: Ref<HTMLElement | null>
  /** 入队并返回 id；同 id 已存在则就地改写，位置不变。 */
  create: (options?: NotificationOptions) => string
  update: (id: string, options: Partial<NotificationOptions>) => void
  dismiss: (id: string) => void
  dismissAll: () => void
}

export interface NotificationItemContext {
  api: ComputedRef<NotificationItemApi>
  /** 卡片根节点：退场动画从它上面探测。 */
  rootRef: Ref<HTMLElement | null>
  /** item-title 与 item-description 在不在场，由两个部件登记；卡片只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

const ctx = createStrictContext<NotificationContext>('xh-notification', '[xh] Notification 部件必须用在 XhNotificationRoot 内')
const itemCtx = createStrictContext<NotificationItemContext>('xh-notification-item', '[xh] Notification 卡片部件必须用在 XhNotificationItem 内')

export const provideNotification = ctx.provide

export const useNotificationContext = ctx.use

/** 注入队列上下文，不在队列内时返回 null 而非抛错。 */
export const useOptionalNotificationContext = ctx.useOptional

export const provideNotificationItem = itemCtx.provide

export const useNotificationItemContext = itemCtx.use
