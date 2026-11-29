/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { WatermarkApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface WatermarkContext {
  api: ComputedRef<WatermarkApi>
}

const ctx = createStrictContext<WatermarkContext>('xh-watermark', '[xh] Watermark 部件必须用在 XhWatermarkRoot 内')

export const provideWatermark = ctx.provide

export const useWatermarkContext = ctx.use
