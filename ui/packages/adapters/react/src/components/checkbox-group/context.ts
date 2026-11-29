/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CheckboxGroupItemProps } from '@xihan-ui/headless'
import type { CheckboxGroupContext } from './use-checkbox-group'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CheckboxGroupContext>('[xh] CheckboxGroup 部件必须用在 XhCheckboxGroupRoot 内')
/** 条目声明的值与禁用，供 indicator / item-text 复用同一份声明。 */
const itemCtx = createStrictContext<CheckboxGroupItemProps<unknown>>('[xh] CheckboxGroup 条目子部件必须用在 XhCheckboxGroupItem 内')

export const CheckboxGroupProvider = ctx.context
export const CheckboxGroupItemProvider = itemCtx.context

export const useCheckboxGroupContext = ctx.use

export const useCheckboxGroupItemContext = itemCtx.use
