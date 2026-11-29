/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ColorSwatchPickerContext } from './use-color-swatch-picker'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ColorSwatchPickerContext>('xh-color-swatch-picker', '[xh] ColorSwatchPicker 部件必须用在 XhColorSwatchPickerRoot 内')

export const provideColorSwatchPicker = ctx.provide

export const useColorSwatchPickerContext = ctx.use
