/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { PageHeaderApi } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface PageHeaderContext {
  api: PageHeaderApi
}

const ctx = createStrictContext<PageHeaderContext>('[xh] PageHeader 部件必须用在 XhPageHeaderRoot 内')

export const PageHeaderProvider = ctx.context

export const usePageHeaderContext = ctx.use
