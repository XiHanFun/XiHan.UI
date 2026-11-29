/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TagGroupItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { TagGroupContext } from './use-tag-group'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值、禁用与可移除，供 cell / item-text / item-delete-trigger 复用同一份声明。 */
export interface TagGroupItemContext {
  item: ComputedRef<TagGroupItemProps>
}

const ctx = createStrictContext<TagGroupContext>('xh-tag-group', '[xh] TagGroup 部件必须用在 XhTagGroupRoot 内')
const itemCtx = createStrictContext<TagGroupItemContext>('xh-tag-group-item', '[xh] TagGroup 条目子部件必须用在 XhTagGroupItem 内')

export const provideTagGroup = ctx.provide

export const useTagGroupContext = ctx.use

export const provideTagGroupItem = itemCtx.provide

export const useTagGroupItemContext = itemCtx.use
