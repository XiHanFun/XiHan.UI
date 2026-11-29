/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { InputGroupApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface InputGroupContext {
  api: ComputedRef<InputGroupApi>
}

const ctx = createStrictContext<InputGroupContext>('xh-input-group', '[xh] InputGroup 部件必须用在 XhInputGroupRoot 内')

export const provideInputGroup = ctx.provide

export const useInputGroupContext = ctx.use
