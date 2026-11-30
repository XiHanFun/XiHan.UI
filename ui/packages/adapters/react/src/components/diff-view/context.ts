/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { DiffViewContext } from './use-diff-view'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<DiffViewContext>('[xh] DiffView 部件必须用在 XhDiffViewRoot 内')

export const DiffViewProvider = ctx.context

export const useDiffViewContext = ctx.use
