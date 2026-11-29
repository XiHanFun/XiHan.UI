/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SelectGroupProps, SelectItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { SelectContext } from './use-select'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text / item-indicator 等子部件复用同一份声明。 */
export interface SelectItemContext {
  item: ComputedRef<SelectItemProps<unknown>>
}

const ctx = createStrictContext<SelectContext>('xh-select', '[xh] Select 部件必须用在 XhSelectRoot 内')
const itemCtx = createStrictContext<SelectItemContext>('xh-select-item', '[xh] Select 条目子部件必须用在 XhSelectItem 内')

export const provideSelect = ctx.provide

export const useSelectContext = ctx.use

export const provideSelectItem = itemCtx.provide

export const useSelectItemContext = itemCtx.use

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface SelectGroupContext {
  group: ComputedRef<SelectGroupProps>
}

const groupCtx = createStrictContext<SelectGroupContext>('xh-select-group', '[xh] Select 分组标题必须用在 XhSelectGroup 内')

export const provideSelectGroup = groupCtx.provide

export const useSelectGroupContext = groupCtx.use

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface SelectTagContext {
  value: () => unknown
}

const tagCtx = createStrictContext<SelectTagContext>('xh-select-tag', '[xh] Select 标签子部件必须用在 XhSelectTag 内')

export const provideSelectTag = tagCtx.provide

export const useSelectTagContext = tagCtx.use
