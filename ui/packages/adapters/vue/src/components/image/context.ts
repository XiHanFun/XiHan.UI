/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ImageContext } from './use-image'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ImageContext>('xh-image', '[xh] Image 部件必须用在 XhImageRoot 内')

export const provideImage = ctx.provide

export const useImageContext = ctx.use
