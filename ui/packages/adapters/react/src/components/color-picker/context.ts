/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ColorPickerContext } from './use-color-picker'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ColorPickerContext>('[xh] ColorPicker 部件必须用在 XhColorPickerRoot 内')
const tagCtx = createStrictContext<string>('[xh] ColorPicker 标签子部件必须用在 XhColorPickerTag 内')

export const ColorPickerProvider = ctx.context
export const ColorPickerTagProvider = tagCtx.context

export const useColorPickerContext = ctx.use

export const useColorPickerTagContext = tagCtx.use
