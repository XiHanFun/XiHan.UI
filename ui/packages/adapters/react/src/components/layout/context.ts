/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { LayoutContext } from './use-layout'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<LayoutContext>('[xh] Layout 部件必须用在 XhLayoutRoot 内')

export const LayoutProvider = ctx.context

export const useLayoutContext = ctx.use
