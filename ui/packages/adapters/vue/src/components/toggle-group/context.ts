/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ToggleGroupContext } from './use-toggle-group'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<ToggleGroupContext>('xh-toggle-group', '[xh] ToggleGroup 部件必须用在 XhToggleGroupRoot 内')

export const provideToggleGroup = ctx.provide

export const useToggleGroupContext = ctx.use
