/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { WatermarkApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface WatermarkContext {
  api: WatermarkApi
}

const ctx = createStrictContext<WatermarkContext>('[xh] Watermark 部件必须用在 XhWatermarkRoot 内')

export const WatermarkProvider = ctx.context

export const useWatermarkContext = ctx.use
