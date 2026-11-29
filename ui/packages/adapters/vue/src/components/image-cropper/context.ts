/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ImageCropperContext } from './use-image-cropper'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ImageCropperContext>('xh-image-cropper', '[xh] ImageCropper 部件必须用在 XhImageCropperRoot 内')

export const provideImageCropper = ctx.provide

export const useImageCropperContext = ctx.use
