/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { VirtualizerContext } from './use-virtualizer'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<VirtualizerContext>('xh-virtualizer', '[xh] Virtualizer 部件必须用在 XhVirtualizerRoot 内')

export const provideVirtualizer = ctx.provide

export const useVirtualizerContext = ctx.use
