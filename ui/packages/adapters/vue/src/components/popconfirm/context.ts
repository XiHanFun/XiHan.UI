/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PopconfirmContext } from './use-popconfirm'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<PopconfirmContext>('xh-popconfirm', '[xh] Popconfirm 部件必须用在 XhPopconfirmRoot 内')

export const providePopconfirm = ctx.provide

export const usePopconfirmContext = ctx.use
