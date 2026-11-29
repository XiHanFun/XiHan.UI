/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { LoadingBarContext } from './use-loading-bar'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<LoadingBarContext>('[xh] LoadingBar 部件必须用在 XhLoadingBarRoot 内')

export const LoadingBarProvider = ctx.context

export const useLoadingBarContext = ctx.use
