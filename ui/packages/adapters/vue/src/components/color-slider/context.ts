/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ColorSliderContext } from './use-color-slider'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ColorSliderContext>('xh-color-slider', '[xh] ColorSlider 部件必须用在 XhColorSliderRoot 内')

export const provideColorSlider = ctx.provide

export const useColorSliderContext = ctx.use
