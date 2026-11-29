/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ListboxGroupProps, ListboxItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { ListboxContext } from './use-listbox'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
export interface ListboxItemContext {
  item: ComputedRef<ListboxItemProps<unknown>>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface ListboxItemGroupContext {
  group: ComputedRef<ListboxGroupProps>
}

const ctx = createStrictContext<ListboxContext>('xh-listbox', '[xh] Listbox 部件必须用在 XhListboxRoot 内')
const itemCtx = createStrictContext<ListboxItemContext>('xh-listbox-item', '[xh] Listbox 条目子部件必须用在 XhListboxItem 内')
const groupCtx = createStrictContext<ListboxItemGroupContext>('xh-listbox-item-group', '[xh] Listbox 分组标题必须用在 XhListboxGroup 内')

export const provideListbox = ctx.provide

export const useListboxContext = ctx.use

export const provideListboxItem = itemCtx.provide

export const useListboxItemContext = itemCtx.use

export const provideListboxItemGroup = groupCtx.provide

export const useListboxGroupContext = groupCtx.use
