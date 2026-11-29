/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { ApprovalContext } from './use-approval'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ApprovalContext>('[xh] Approval 部件必须用在 XhApprovalRoot 内')

export const ApprovalProvider = ctx.context

export const useApprovalContext = ctx.use
