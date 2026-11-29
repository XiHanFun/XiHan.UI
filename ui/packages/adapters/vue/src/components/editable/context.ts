/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { EditableContext } from './use-editable'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<EditableContext>('xh-editable', '[xh] Editable 部件必须用在 XhEditableRoot 内')

export const provideEditable = ctx.provide

export const useEditableContext = ctx.use
