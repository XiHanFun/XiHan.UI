/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FormatInputContext } from './use-format-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FormatInputContext>('xh-format-input', '[xh] FormatInput 部件必须用在 XhFormatInputRoot 内')

export const provideFormatInput = ctx.provide

export const useFormatInputContext = ctx.use
