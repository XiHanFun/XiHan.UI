/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CartesianChartContext } from './use-cartesian-chart'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CartesianChartContext>('xh-cartesian-chart', '[xh] CartesianChart 部件必须用在 XhCartesianChartRoot 内')

export const provideCartesianChart = ctx.provide

export const useCartesianChartContext = ctx.use
