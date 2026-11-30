/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RatingContext } from './use-rating'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<RatingContext>('[xh] Rating 部件必须用在 XhRatingRoot 内')

export const RatingProvider = ctx.context

export const useRatingContext = ctx.use
