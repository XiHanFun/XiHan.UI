/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SliderContext } from './use-slider'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SliderContext>('[xh] Slider 部件必须用在 XhSliderRoot 内')
/** 拇指声明的下标，供它内部的值气泡与隐藏输入复用同一份声明。 */
const thumbCtx = createStrictContext<number>('[xh] Slider 隐藏输入必须用在 XhSliderThumb 内')

export const SliderProvider = ctx.context
export const SliderThumbProvider = thumbCtx.context

export const useSliderContext = ctx.use

export const useSliderThumbContext = thumbCtx.use
