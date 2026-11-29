/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { LogContext } from './use-log'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<LogContext>('[xh] Log 部件必须用在 XhLogRoot 内')

export const LogProvider = ctx.context

export const useLogContext = ctx.use
