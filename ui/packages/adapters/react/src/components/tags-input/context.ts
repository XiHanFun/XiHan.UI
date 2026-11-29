/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TagsInputItemProps } from '@xihan-ui/headless'
import type { TagsInputContext } from './use-tags-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TagsInputContext>('[xh] TagsInput 部件必须用在 XhTagsInputRoot 内')
/** 标签声明的值，供预览（tag 的 root）/ 文字（tag 的 label）/ 删除按钮（tag 的 close-trigger）/ 编辑框复用同一份声明。 */
const itemCtx = createStrictContext<TagsInputItemProps>('[xh] TagsInput 标签子部件必须用在 XhTagsInputItem 内')

export const TagsInputProvider = ctx.context
export const TagsInputItemProvider = itemCtx.context

export const useTagsInputContext = ctx.use

export const useTagsInputItemContext = itemCtx.use
