/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ImageViewerContext } from './use-image-viewer'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ImageViewerContext>('xh-image-viewer', '[xh] ImageViewer 部件必须用在 XhImageViewerRoot 内')

export const provideImageViewer = ctx.provide

export const useImageViewerContext = ctx.use
