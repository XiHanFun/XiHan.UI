/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MessageFeedContext } from './use-message-feed'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MessageFeedContext>('[xh] MessageFeed 部件必须用在 XhMessageFeedRoot 内')

export const MessageFeedProvider = ctx.context

export const useMessageFeedContext = ctx.use

/** 条目把自己的身份传给 item-label：标签自身不必再写一遍 id。 */
export interface MessageFeedItemContext {
  id: string
  /**
   * 登记一份已渲染的 item-label，返回撤销登记的函数。
   * 条目的可访问名据此决定指向它还是使用文案兜底：指向一个未渲染的 id 会使读屏读空。
   */
  registerLabel: () => () => void
}

const itemCtx = createStrictContext<MessageFeedItemContext>('[xh] MessageFeedItemLabel 必须用在 XhMessageFeedItem 内')

export const MessageFeedItemProvider = itemCtx.context

export const useMessageFeedItemContext = itemCtx.use
