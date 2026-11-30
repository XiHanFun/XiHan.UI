/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ToolbarContext } from './use-toolbar'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ToolbarContext>('xh-toolbar', '[xh] Toolbar 部件必须用在 XhToolbarRoot 内')

export const provideToolbar = ctx.provide

export const useToolbarContext = ctx.use
