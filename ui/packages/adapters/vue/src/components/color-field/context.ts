/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ColorFieldContext } from './use-color-field'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ColorFieldContext>('xh-color-field', '[xh] ColorField 部件必须用在 XhColorFieldRoot 内')

export const provideColorField = ctx.provide

export const useColorFieldContext = ctx.use
