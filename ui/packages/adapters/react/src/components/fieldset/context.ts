/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FieldsetContext } from './use-fieldset'
import { createContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FieldsetContext>('[xh] Fieldset 部件必须用在 XhFieldsetRoot 内')

/** 字段集外面那一层的作用域禁用：legend 里的控件不吃本组的禁用，恢复成它。 */
export const FieldsetOuterDisabled = createContext(false)

export const FieldsetProvider = ctx.context

export const useFieldsetContext = ctx.use
