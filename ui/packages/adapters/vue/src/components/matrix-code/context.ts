/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { MatrixCodeApi } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface MatrixCodeContext {
  api: ComputedRef<MatrixCodeApi>
}

const ctx = createStrictContext<MatrixCodeContext>('xh-matrix-code', '[xh] MatrixCode 部件必须用在 XhMatrixCode 内')

export const provideMatrixCode = ctx.provide

export const useMatrixCodeContext = ctx.use
