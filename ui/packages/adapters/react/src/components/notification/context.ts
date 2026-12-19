/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { NotificationApi, NotificationItemApi, NotificationItemSchema, NotificationOptions, NotificationSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import type { TitleDescriptionPresence } from '../../runtime/title-description'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

export interface NotificationContext {
  api: NotificationApi
  service: Service<NotificationSchema>
  /** 作用域包装节点：条目到达的追踪挂在它上面。 */
  rootRef: RefObject<HTMLElement | null>
  /** 入队并返回 id；同 id 已存在则就地改写，位置不变。 */
  create: (options?: NotificationOptions) => string
  update: (id: string, options: Partial<NotificationOptions>) => void
  dismiss: (id: string) => void
  dismissAll: () => void
}

export interface NotificationItemContext {
  api: NotificationItemApi
  service: Service<NotificationItemSchema>
  /** 卡片根节点：退场动画从它上面探测。 */
  rootRef: RefObject<HTMLElement | null>
  /** item-title 与 item-description 在不在场，由两个部件登记；卡片只引用在场的部件。 */
  presence: TitleDescriptionPresence
}

const Ctx = createContext<NotificationContext | undefined>(undefined)
const itemCtx = createStrictContext<NotificationItemContext>('[xh] Notification 卡片部件必须用在 XhNotificationItem 内')

export const NotificationProvider = Ctx
export const NotificationItemProvider = itemCtx.context

/** 取通知队列的上下文；不在 XhNotificationRoot 里使用就报错。 */
export function useNotificationContext(): NotificationContext {
  const ctx = useContext(Ctx)
  // 上面没有根部件：用法错误，直接报错
  if (!ctx)
    throw new Error('[xh] XhNotification 的部件要放在 XhNotificationRoot 里')
  return ctx
}

/** 不在队列内时返回 undefined，单张卡片仍可单独使用。 */
export function useOptionalNotificationContext(): NotificationContext | undefined {
  return useContext(Ctx)
}

export const useNotificationItemContext = itemCtx.use
