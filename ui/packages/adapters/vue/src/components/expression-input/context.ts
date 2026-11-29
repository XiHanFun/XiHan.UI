/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ExpressionInputItem } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { ExpressionInputContext } from './use-expression-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ExpressionInputContext>('xh-expression-input', '[xh] ExpressionInput 部件必须用在 XhExpressionInputRoot 内')
/** 当前补全条目，交给 prefix / text 等条目子部件；条目从候选里消失时为 undefined。 */
const itemCtx = createStrictContext<ComputedRef<ExpressionInputItem | undefined>>('xh-expression-input-item', '[xh] ExpressionInput 条目部件必须用在 XhExpressionInputItem 内')

export const provideExpressionInput = ctx.provide

export const useExpressionInputContext = ctx.use

export const provideExpressionInputItem = itemCtx.provide

export const useExpressionInputItemContext = itemCtx.use
