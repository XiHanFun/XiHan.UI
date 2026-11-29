/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { DialogContext } from './use-dialog'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DialogContext>('xh-dialog', '[xh] Dialog 部件必须用在 XhDialogRoot 内')

export const provideDialog = ctx.provide

export const useDialogContext = ctx.use
