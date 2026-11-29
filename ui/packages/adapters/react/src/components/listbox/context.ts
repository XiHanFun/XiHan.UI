/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ListboxGroupProps, ListboxItemProps } from '@xihan-ui/headless'
import type { ListboxContext } from './use-listbox'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ListboxContext>('[xh] Listbox 部件必须用在 XhListboxRoot 内')
const groupCtx = createStrictContext<ListboxGroupProps>('[xh] Listbox 分组标题必须用在 XhListboxGroup 内')
const itemCtx = createStrictContext<ListboxItemProps<unknown>>('[xh] Listbox 条目子部件必须用在 XhListboxItem 内')

export const ListboxProvider = ctx.context
export const ListboxGroupProvider = groupCtx.context
export const ListboxItemProvider = itemCtx.context

export const useListboxContext = ctx.use

export const useListboxGroupContext = groupCtx.use

export const useListboxItemContext = itemCtx.use
