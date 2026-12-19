/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ComputedRef, InjectionKey } from 'vue'
import type { HeatmapContext } from './use-heatmap'
import { inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<HeatmapContext>('xh-heatmap', '[xh] Heatmap 部件必须用在 XhHeatmapRoot 内')

/** 月块把自己的月份身份传给块内的行：一行由所属月份与月内周序定位。 */
const MONTH_KEY: InjectionKey<ComputedRef<string>> = Symbol.for('xh-heatmap-month')

/** 行把自己的行身份传给行内的格子：矩阵的一格由行与列定位。 */
const ROW_KEY: InjectionKey<ComputedRef<string | undefined>> = Symbol.for('xh-heatmap-row')

export const provideHeatmap = ctx.provide

export const useHeatmapContext = ctx.use

/** 月块把自己的月份身份提供给块内的行。 */
export function provideHeatmapMonth(month: ComputedRef<string>): void {
  provide(MONTH_KEY, month)
}

/** 未写在月块中时没有月份身份，行自行从 props 上查找。 */
export function useHeatmapMonth(): ComputedRef<string> | null {
  return inject(MONTH_KEY, null)
}

/** 行把自己的行身份提供给行内的格子（矩阵形态靠它定位行）。 */
export function provideHeatmapRow(row: ComputedRef<string | undefined>): void {
  provide(ROW_KEY, row)
}

/** 取所在行的身份；不在行内时为 null。 */
export function useHeatmapRow(): ComputedRef<string | undefined> | null {
  return inject(ROW_KEY, null)
}
