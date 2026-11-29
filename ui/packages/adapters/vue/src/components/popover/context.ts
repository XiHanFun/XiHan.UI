/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PopoverContext } from './use-popover'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PopoverContext>('xh-popover', '[xh] Popover 部件必须用在 XhPopoverRoot 内')

export const providePopover = ctx.provide

export const usePopoverContext = ctx.use
