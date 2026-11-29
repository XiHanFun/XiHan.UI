/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { RadioGroupItemProps } from '@xihan-ui/headless'
import type { RadioGroupContext } from './use-radio-group'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<RadioGroupContext>('[xh] RadioGroup 部件必须用在 XhRadioGroupRoot 内')
/** 条目声明的值与禁用，供 item-text 复用同一份声明。 */
const itemCtx = createStrictContext<RadioGroupItemProps<unknown>>('[xh] RadioGroup 条目子部件必须用在 XhRadioGroupItem 内')

export const RadioGroupProvider = ctx.context
export const RadioGroupItemProvider = itemCtx.context

export const useRadioGroupContext = ctx.use

export const useRadioGroupItemContext = itemCtx.use
