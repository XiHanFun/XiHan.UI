/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FieldArrayItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { FieldArrayContext } from './use-field-array'
import { createStrictContext } from '../../runtime/strict-context'

/** 行声明的下标，供 item-content / item-action 与三个操作按钮复用同一份声明。 */
export interface FieldArrayItemContext {
  item: ComputedRef<FieldArrayItemProps>
}

const ctx = createStrictContext<FieldArrayContext>('xh-field-array', '[xh] FieldArray 部件必须用在 XhFieldArrayRoot 内')
const itemCtx = createStrictContext<FieldArrayItemContext>('xh-field-array-item', '[xh] FieldArray 行内部件必须用在 XhFieldArrayItem 内')

export const provideFieldArray = ctx.provide

export const useFieldArrayContext = ctx.use

export const provideFieldArrayItem = itemCtx.provide

export const useFieldArrayItemContext = itemCtx.use
