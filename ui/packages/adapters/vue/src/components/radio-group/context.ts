/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { RadioGroupItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { RadioGroupContext } from './use-radio-group'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text / indicator 等子部件复用同一份声明。 */
export interface RadioGroupItemContext {
  item: ComputedRef<RadioGroupItemProps<unknown>>
}

const ctx = createStrictContext<RadioGroupContext>('xh-radio-group', '[xh] RadioGroup 部件必须用在 XhRadioGroupRoot 内')
const itemCtx = createStrictContext<RadioGroupItemContext>('xh-radio-group-item', '[xh] RadioGroup 条目子部件必须用在 XhRadioGroupItem 内')

export const provideRadioGroup = ctx.provide

export const useRadioGroupContext = ctx.use

export const provideRadioGroupItem = itemCtx.provide

export const useRadioGroupItemContext = itemCtx.use
