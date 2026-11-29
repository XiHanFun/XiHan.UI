/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { SignaturePadContext } from './use-signature-pad'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SignaturePadContext>('xh-signature-pad', '[xh] SignaturePad 部件必须用在 XhSignaturePadRoot 内')

export const provideSignaturePad = ctx.provide

export const useSignaturePadContext = ctx.use
