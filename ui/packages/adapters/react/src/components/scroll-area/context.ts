/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { Orientation } from '@xihan-ui/core'
import type { ScrollAreaContext } from './use-scroll-area'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ScrollAreaContext>('[xh] ScrollArea 部件必须用在 XhScrollAreaRoot 内')
/** 滚动条声明的轴向，供它内部的轨道、滑块与交叉口复用同一份声明。 */
const scrollbarCtx = createStrictContext<Orientation>('[xh] ScrollArea 滑块必须用在 XhScrollAreaScrollbar 内')

export const ScrollAreaProvider = ctx.context
export const ScrollAreaScrollbarProvider = scrollbarCtx.context

export const useScrollAreaContext = ctx.use

export const useScrollAreaScrollbarContext = scrollbarCtx.use
