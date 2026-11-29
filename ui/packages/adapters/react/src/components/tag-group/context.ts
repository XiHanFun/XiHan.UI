/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TagGroupItemProps } from '@xihan-ui/headless'
import type { TagGroupContext } from './use-tag-group'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值、禁用与可移除，供 cell / item-text / item-delete-trigger 复用同一份声明。 */
export interface TagGroupItemContext {
  item: TagGroupItemProps
}

const ctx = createStrictContext<TagGroupContext>('[xh] TagGroup 部件必须用在 XhTagGroupRoot 内')
const itemCtx = createStrictContext<TagGroupItemContext>('[xh] TagGroup 条目子部件必须用在 XhTagGroupItem 内')

export const TagGroupProvider = ctx.context

export const useTagGroupContext = ctx.use

export const TagGroupItemProvider = itemCtx.context

export const useTagGroupItemContext = itemCtx.use
