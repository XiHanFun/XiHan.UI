/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CarouselContext } from './use-carousel'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CarouselContext>('xh-carousel', '[xh] Carousel 部件必须用在 XhCarouselRoot 内')

export const provideCarousel = ctx.provide

export const useCarouselContext = ctx.use
