/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 导出 heatmap 模块的公共接口。

export { heatmapAnatomy, heatmapCellQuery } from './heatmap.anatomy'
export { buildHeatmapGrid, heatmapCountsOf, heatmapStatsOf } from './heatmap.calendar'
export type { HeatmapCellMeta, HeatmapGrid, HeatmapMonthMeta, HeatmapRowMeta } from './heatmap.calendar'
export { connectHeatmap, HEATMAP_LEGEND_TEXT } from './heatmap.connect'
export {
  addHeatmapDays,
  buildHeatmapWeekDays,
  formatHeatmapDate,
  HEATMAP_FIRST_DAY_OF_WEEK,
  HEATMAP_LOCALE,
  HEATMAP_WEEK_LENGTH,
  parseHeatmapDate,
} from './heatmap.date'
export type { HeatmapWeekDayMeta } from './heatmap.date'
export { heatmapCellKey, heatmapDetailsOf, sameHeatmapCell } from './heatmap.grid'
export type { HeatmapCellRef, HeatmapDatumDetails } from './heatmap.grid'
export { normalizeHeatmapNumber, normalizeHeatmapString } from './heatmap.input'
export { heatmapKeyboard } from './heatmap.keyboard'
export { heatmapActiveCell, heatmapActiveSource, heatmapActiveTip, heatmapGridOptions, heatmapMachine } from './heatmap.machine'
export type { HeatmapActiveContext, HeatmapActiveSource } from './heatmap.machine'
export {
  buildHeatmapAxis,
  buildHeatmapMatrixGrid,
  heatmapMatrixKey,
  heatmapMatrixStatsOf,
  heatmapMatrixValuesOf,
} from './heatmap.matrix'
export type { HeatmapAxisMeta, HeatmapMatrixCellMeta, HeatmapMatrixGrid, HeatmapMatrixRef } from './heatmap.matrix'
export { heatmapMeta } from './heatmap.meta'
export { buildHeatmapMonthGrid } from './heatmap.month'
export type { HeatmapMonthBlockMeta, HeatmapMonthGrid, HeatmapMonthWeekMeta } from './heatmap.month'
export { heatmapMatrixNavTarget, heatmapMonthNavTarget, heatmapNavIntentFromKey, heatmapNavTarget } from './heatmap.nav'
export type { HeatmapNavIntent, HeatmapNavKeyEventLike } from './heatmap.nav'
export type { HeatmapAxisInput, HeatmapDatum, HeatmapGridOptions, HeatmapMatrixDatum, HeatmapScaleMode, HeatmapValue, HeatmapVariant } from './heatmap.options'
export {
  buildHeatmapThresholds,
  HEATMAP_LEVELS,
  heatmapLegendEntries,
  heatmapLevelOf,
  heatmapLevelPercent,
  heatmapPlaceOf,
  heatmapScaleOf,
  heatmapScaleOfValues,
  normalizeHeatmapThresholds,
} from './heatmap.scale'
export type { HeatmapCellStats, HeatmapLegendEntry, HeatmapPolarity, HeatmapScale } from './heatmap.scale'
export { HEATMAP_STRUCTURE_TAKEOVER, heatmapStructure } from './heatmap.structure'
export type { HeatmapStructureOptions } from './heatmap.structure'
export { heatmapTipPlacement, resolveHeatmapTip, sameHeatmapTip } from './heatmap.tip'
export type { HeatmapBox, HeatmapTipRect } from './heatmap.tip'
export type {
  HeatmapActiveKeyChangeDetails,
  HeatmapApi,
  HeatmapCellProps,
  HeatmapColumnLabelProps,
  HeatmapLegendBound,
  HeatmapLegendItemProps,
  HeatmapLegendLabelProps,
  HeatmapMonthBlockProps,
  HeatmapMonthLabelProps,
  HeatmapPalette,
  HeatmapRowLabelProps,
  HeatmapRowProps,
  HeatmapSchema,
  HeatmapTranslations,
  HeatmapWeekDayProps,
} from './heatmap.types'
