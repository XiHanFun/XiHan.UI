/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现：根的上下文，以及组与条件交给里面部件的路径。

import type { FilterPath } from '@xihan-ui/headless'
import type { FilterBuilderContext } from './use-filter-builder'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FilterBuilderContext>('[xh] FilterBuilder 部件必须用在 XhFilterBuilderRoot 内')
const groupCtx = createStrictContext<FilterPath>('[xh] 组头、条目、组尾与组的触发钮必须用在 XhFilterBuilderGroup 内')
const conditionCtx = createStrictContext<FilterPath>('[xh] 条件行里的部件必须用在 XhFilterBuilderCondition 内')

export const FilterBuilderProvider = ctx.context
export const FilterBuilderGroupProvider = groupCtx.context
export const FilterBuilderConditionProvider = conditionCtx.context

export const useFilterBuilderContext = ctx.use

/** 所在组的路径：组头、条目、组尾与组的触发钮用。 */
export const useFilterBuilderGroupContext = groupCtx.use

/** 所在条件的路径：条件行里的部件用。 */
export const useFilterBuilderConditionContext = conditionCtx.use
