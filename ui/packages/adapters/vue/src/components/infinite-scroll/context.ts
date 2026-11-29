/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { InfiniteScrollContext } from './use-infinite-scroll'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<InfiniteScrollContext>('xh-infinite-scroll', '[xh] InfiniteScroll 部件必须用在 XhInfiniteScrollRoot 内')

export const provideInfiniteScroll = ctx.provide

export const useInfiniteScrollContext = ctx.use
