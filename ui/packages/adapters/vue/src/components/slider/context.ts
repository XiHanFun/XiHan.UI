/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ComputedRef } from 'vue'
import type { SliderContext } from './use-slider'
import { createStrictContext } from '../../runtime/strict-context'

/** 拇指声明的下标，供它内部的隐藏输入复用同一份声明。 */
export interface SliderThumbContext {
  index: ComputedRef<number>
}

const ctx = createStrictContext<SliderContext>('xh-slider', '[xh] Slider 部件必须用在 XhSliderRoot 内')
const thumbCtx = createStrictContext<SliderThumbContext>('xh-slider-thumb', '[xh] Slider 隐藏输入必须用在 XhSliderThumb 内')

export const provideSlider = ctx.provide

export const useSliderContext = ctx.use

export const provideSliderThumb = thumbCtx.provide

export const useSliderThumbContext = thumbCtx.use
