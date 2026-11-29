/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TypographyApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface TypographyContext {
  api: ComputedRef<TypographyApi>
}

const ctx = createStrictContext<TypographyContext>('xh-typography', '[xh] Typography 部件必须用在 XhTypographyRoot 内')

export const provideTypography = ctx.provide

export const useTypographyContext = ctx.use
