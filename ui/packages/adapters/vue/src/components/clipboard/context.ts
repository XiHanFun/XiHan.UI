/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ClipboardContext } from './use-clipboard'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ClipboardContext>('xh-clipboard', '[xh] Clipboard 部件必须用在 XhClipboardRoot 内')

export const provideClipboard = ctx.provide

export const useClipboardContext = ctx.use
