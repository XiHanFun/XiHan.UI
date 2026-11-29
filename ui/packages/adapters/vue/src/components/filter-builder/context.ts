/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现：根的上下文，以及组与条件交给里面部件的路径。

import type { FilterPath } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { FilterBuilderContext } from './use-filter-builder'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FilterBuilderContext>('xh-filter-builder', '[xh] FilterBuilder 部件必须用在 XhFilterBuilderRoot 内')
const groupCtx = createStrictContext<ComputedRef<FilterPath>>('xh-filter-builder-group', '[xh] 组头、条目、组尾与组的触发钮必须用在 XhFilterBuilderGroup 内')
const conditionCtx = createStrictContext<ComputedRef<FilterPath>>('xh-filter-builder-condition', '[xh] 条件行里的部件必须用在 XhFilterBuilderCondition 内')

export const provideFilterBuilder = ctx.provide

export const useFilterBuilderContext = ctx.use

/** 组把自己的路径交给组头、条目、组尾与里面的触发钮。 */
export const provideFilterBuilderGroup = groupCtx.provide

export const useFilterBuilderGroupContext = groupCtx.use

/** 条件把自己的路径交给行里的部件。 */
export const provideFilterBuilderCondition = conditionCtx.provide

export const useFilterBuilderConditionContext = conditionCtx.use
