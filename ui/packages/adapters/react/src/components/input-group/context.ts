/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { InputGroupApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface InputGroupContext {
  api: InputGroupApi
}

const ctx = createStrictContext<InputGroupContext>('[xh] InputGroup 部件必须用在 XhInputGroupRoot 内')

export const InputGroupProvider = ctx.context

export const useInputGroupContext = ctx.use
