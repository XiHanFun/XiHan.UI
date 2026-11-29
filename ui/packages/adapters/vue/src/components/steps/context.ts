/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { StepsItemProps } from '@xihan-ui/headless'
import type { StepsContext } from './use-steps'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<StepsContext>('xh-steps', '[xh] Steps 部件必须用在 XhStepsRoot 内')
/** 条目身份下传给 trigger/indicator/title/description/separator，用 getter 以跟随 value/disabled 变更。 */
const itemCtx = createStrictContext<() => StepsItemProps>('xh-steps-item', '[xh] Steps 条目部件必须用在 XhStepsItem 内')

export const provideSteps = ctx.provide

export const useStepsContext = ctx.use

export const provideStepsItem = itemCtx.provide

export const useStepsItemContext = itemCtx.use
