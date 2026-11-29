/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { BreadcrumbContext } from './use-breadcrumb'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<BreadcrumbContext>('[xh] Breadcrumb 部件必须用在 XhBreadcrumbRoot 内')

export const BreadcrumbProvider = ctx.context

export const useBreadcrumbContext = ctx.use
