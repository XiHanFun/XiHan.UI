/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AlertContext } from './use-alert'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AlertContext>('xh-alert', '[xh] Alert 部件必须用在 XhAlertRoot 内')

export const provideAlert = ctx.provide

export const useAlertContext = ctx.use
