/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { Ref } from 'vue'
import type { MessageFeedContext } from './use-message-feed'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MessageFeedContext>('xh-message-feed', '[xh] MessageFeed 部件必须用在 XhMessageFeedRoot 内')

/** 条目把自己的身份传给 item-label：标签自身不必再写一遍 id。 */
export interface MessageFeedItemContext {
  id: () => string
  /**
   * 该条消息中作者渲染的 item-label 数量，由标签自行登记。
   * 条目的可访问名据此决定指向它还是使用文案兜底：指向一个未渲染的 id 会使读屏读空。
   */
  labelCount: Ref<number>
}

const itemCtx = createStrictContext<MessageFeedItemContext>('xh-message-feed-item', '[xh] MessageFeedItemLabel 必须用在 XhMessageFeedItem 内')

export const provideMessageFeed = ctx.provide

export const useMessageFeedContext = ctx.use

export const provideMessageFeedItem = itemCtx.provide

export const useMessageFeedItemContext = itemCtx.use
