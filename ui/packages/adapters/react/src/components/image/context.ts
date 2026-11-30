/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ImageContext } from './use-image'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ImageContext>('[xh] Image 部件必须用在 XhImageRoot 内')

export const ImageProvider = ctx.context

export const useImageContext = ctx.use
