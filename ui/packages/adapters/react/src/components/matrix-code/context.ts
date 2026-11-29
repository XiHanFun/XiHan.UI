/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MatrixCodeApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface MatrixCodeContext {
  api: MatrixCodeApi
}

const ctx = createStrictContext<MatrixCodeContext>('[xh] MatrixCode 部件必须用在 XhMatrixCode 内')

export const MatrixCodeProvider = ctx.context

export const useMatrixCodeContext = ctx.use
