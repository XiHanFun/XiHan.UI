/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { AnchorContext } from './use-anchor'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AnchorContext>('[xh] Anchor 部件必须用在 XhAnchorRoot 内')

export const AnchorProvider = ctx.context

export const useAnchorContext = ctx.use
