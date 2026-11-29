/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CheckboxGroupItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { CheckboxGroupContext } from './use-checkbox-group'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 indicator / item-text 等子部件复用同一份声明。 */
export interface CheckboxGroupItemContext {
  item: ComputedRef<CheckboxGroupItemProps<unknown>>
}

const ctx = createStrictContext<CheckboxGroupContext>('xh-checkbox-group', '[xh] CheckboxGroup 部件必须用在 XhCheckboxGroupRoot 内')
const itemCtx = createStrictContext<CheckboxGroupItemContext>('xh-checkbox-group-item', '[xh] CheckboxGroup 条目子部件必须用在 XhCheckboxGroupItem 内')

export const provideCheckboxGroup = ctx.provide

export const useCheckboxGroupContext = ctx.use

export const provideCheckboxGroupItem = itemCtx.provide

export const useCheckboxGroupItemContext = itemCtx.use
