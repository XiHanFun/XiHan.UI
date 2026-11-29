/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FlexApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface FlexContext {
  api: ComputedRef<FlexApi>
}

const ctx = createStrictContext<FlexContext>('xh-flex', '[xh] Flex 部件必须用在 XhFlex 内')

export const provideFlex = ctx.provide

export const useFlexContext = ctx.use
