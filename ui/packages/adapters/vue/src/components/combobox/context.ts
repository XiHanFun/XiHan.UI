/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ComboboxGroupProps, ComboboxItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { ComboboxContext } from './use-combobox'
import { createStrictContext } from '../../runtime/strict-context'

/** 候选声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
export interface ComboboxItemContext {
  item: ComputedRef<ComboboxItemProps<unknown>>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface ComboboxItemGroupContext {
  group: ComputedRef<ComboboxGroupProps>
}

const ctx = createStrictContext<ComboboxContext>('xh-combobox', '[xh] Combobox 部件必须用在 XhComboboxRoot 内')
const itemCtx = createStrictContext<ComboboxItemContext>('xh-combobox-item', '[xh] Combobox 候选子部件必须用在 XhComboboxItem 内')
const groupCtx = createStrictContext<ComboboxItemGroupContext>('xh-combobox-item-group', '[xh] Combobox 分组标题必须用在 XhComboboxGroup 内')

export const provideCombobox = ctx.provide

export const useComboboxContext = ctx.use

export const provideComboboxItem = itemCtx.provide

export const useComboboxItemContext = itemCtx.use

export const provideComboboxItemGroup = groupCtx.provide

export const useComboboxGroupContext = groupCtx.use

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface ComboboxTagContext {
  value: () => unknown
}

const tagCtx = createStrictContext<ComboboxTagContext>('xh-combobox-tag', '[xh] Combobox 标签子部件必须用在 XhComboboxTag 内')

export const provideComboboxTag = tagCtx.provide

export const useComboboxTagContext = tagCtx.use
