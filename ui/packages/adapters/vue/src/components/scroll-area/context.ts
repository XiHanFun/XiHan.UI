/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ScrollAreaScrollbarProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { ScrollAreaContext } from './use-scroll-area'
import { createStrictContext } from '../../runtime/strict-context'

/** 滚动条声明的轴向，供它内部的滑块复用同一份声明。 */
export interface ScrollAreaScrollbarContext {
  scrollbar: ComputedRef<ScrollAreaScrollbarProps>
}

const ctx = createStrictContext<ScrollAreaContext>('xh-scroll-area', '[xh] ScrollArea 部件必须用在 XhScrollAreaRoot 内')
const scrollbarCtx = createStrictContext<ScrollAreaScrollbarContext>('xh-scroll-area-scrollbar', '[xh] ScrollArea 滑块必须用在 XhScrollAreaScrollbar 内')

export const provideScrollArea = ctx.provide

export const useScrollAreaContext = ctx.use

export const provideScrollAreaScrollbar = scrollbarCtx.provide

export const useScrollAreaScrollbarContext = scrollbarCtx.use
