/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimerContext } from './use-timer'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TimerContext>('xh-timer', '[xh] Timer 部件必须用在 XhTimerRoot 内')

export const provideTimer = ctx.provide

export const useTimerContext = ctx.use
