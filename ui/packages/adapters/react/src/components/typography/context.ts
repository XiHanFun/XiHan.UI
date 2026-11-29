/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TypographyApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface TypographyContext {
  api: TypographyApi
}

const ctx = createStrictContext<TypographyContext>('[xh] Typography 部件必须用在 XhTypographyRoot 内')

export const TypographyProvider = ctx.context

export const useTypographyContext = ctx.use
