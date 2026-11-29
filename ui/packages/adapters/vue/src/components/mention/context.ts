/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MentionItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { MentionContext } from './use-mention'
import { createStrictContext } from '../../runtime/strict-context'

/** 候选声明的值与禁用，供 item-text 复用同一份声明。 */
export interface MentionItemContext {
  item: ComputedRef<MentionItemProps>
}

const ctx = createStrictContext<MentionContext>('xh-mention', '[xh] Mention 部件必须用在 XhMentionRoot 内')
const itemCtx = createStrictContext<MentionItemContext>('xh-mention-item', '[xh] Mention 候选子部件必须用在 XhMentionItem 内')

export const provideMention = ctx.provide

export const useMentionContext = ctx.use

export const provideMentionItem = itemCtx.provide

export const useMentionItemContext = itemCtx.use
