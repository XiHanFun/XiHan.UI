/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PinInputContext } from './use-pin-input'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PinInputContext>('xh-pin-input', '[xh] PinInput 部件必须用在 XhPinInputRoot 内')

export const providePinInput = ctx.provide

export const usePinInputContext = ctx.use
