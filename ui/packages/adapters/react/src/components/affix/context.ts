/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AffixContext } from './use-affix'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AffixContext>('[xh] Affix 部件必须用在 XhAffixRoot 内')

export const AffixProvider = ctx.context

export const useAffixContext = ctx.use
