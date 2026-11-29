/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ExpressionInputItem } from '@xihan-ui/headless'
import type { ExpressionInputContext } from './use-expression-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ExpressionInputContext>('[xh] ExpressionInput 部件必须用在 XhExpressionInputRoot 内')
const itemCtx = createStrictContext<ExpressionInputItem>('[xh] ExpressionInput 条目部件必须用在 XhExpressionInputItem 内')

export const ExpressionInputProvider = ctx.context
export const ExpressionInputItemProvider = itemCtx.context

export const useExpressionInputContext = ctx.use

export const useExpressionInputItemContext = itemCtx.use
