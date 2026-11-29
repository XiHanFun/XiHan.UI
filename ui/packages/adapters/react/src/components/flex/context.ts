/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FlexApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface FlexContext {
  api: FlexApi
}

const ctx = createStrictContext<FlexContext>('[xh] Flex 部件必须用在 XhFlex 内')

export const FlexProvider = ctx.context

export const useFlexContext = ctx.use
