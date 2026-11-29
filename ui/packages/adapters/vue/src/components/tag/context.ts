/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TagContext } from './use-tag'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TagContext>('xh-tag', '[xh] Tag 部件必须用在 XhTagRoot 内')

export const provideTag = ctx.provide

export const useTagContext = ctx.use
