/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FieldArrayItemProps } from '@xihan-ui/headless'
import type { FieldArrayContext } from './use-field-array'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FieldArrayContext>('[xh] FieldArray 部件必须用在 XhFieldArrayRoot 内')
/** 行声明的下标，供 item-content / item-action 与三个操作按钮复用同一份声明。 */
const itemCtx = createStrictContext<FieldArrayItemProps>('[xh] FieldArray 行内部件必须用在 XhFieldArrayItem 内')

export const FieldArrayProvider = ctx.context
export const FieldArrayItemProvider = itemCtx.context

export const useFieldArrayContext = ctx.use

export const useFieldArrayItemContext = itemCtx.use
