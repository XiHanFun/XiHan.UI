/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SeparatorApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface SeparatorContext {
  api: SeparatorApi
}

const ctx = createStrictContext<SeparatorContext>('[xh] Separator 部件必须用在 XhSeparatorRoot 内')

export const SeparatorProvider = ctx.context

export const useSeparatorContext = ctx.use
