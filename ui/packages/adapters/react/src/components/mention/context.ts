/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MentionItemProps } from '@xihan-ui/headless'
import type { MentionContext } from './use-mention'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MentionContext>('[xh] Mention 部件必须用在 XhMentionRoot 内')
const itemCtx = createStrictContext<MentionItemProps>('[xh] Mention 候选子部件必须用在 XhMentionItem 内')

export const MentionProvider = ctx.context
export const MentionItemProvider = itemCtx.context

export const useMentionContext = ctx.use

export const useMentionItemContext = itemCtx.use
