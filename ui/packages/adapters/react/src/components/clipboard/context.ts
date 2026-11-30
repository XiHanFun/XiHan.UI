/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ClipboardContext } from './use-clipboard'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ClipboardContext>('[xh] Clipboard 部件必须用在 XhClipboardRoot 内')

export const ClipboardProvider = ctx.context

export const useClipboardContext = ctx.use
