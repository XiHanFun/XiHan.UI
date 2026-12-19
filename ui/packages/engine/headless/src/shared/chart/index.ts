/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 导出 shared/chart 模块的公共接口：各图表组件共用的内核。

export { trackChartCanvas } from './canvas'
export type { ChartCanvasFrame, ChartCanvasHost, ChartCanvasOptions, ChartCanvasSchema } from './canvas'
export type { ChartSprites } from './canvas-sprite'
export type { ChartPaint, ChartStyleReader } from './canvas-style'
export { labelBox, placeWithoutOverlap, settleColumn } from './labels'
export type { ChartLabelBox } from './labels'

export { chartLegendPressHandlers, moveChartLegendFocus } from './legend'
export {
  chartActiveSource,
  chartBaseActions,
  chartBaseContext,
  chartBaseRefs,
  chartBaseTransitions,
  chartPlotNameAttrs,
  notifyChartActive,
  readChartPlotName,
  sameChartDatum,
  sameChartKey,
  sameChartSize,
  trackChartViewport,
} from './machine-base'
export type { ChartBaseAction, ChartBaseComputed, ChartBaseContext, ChartBaseEvent, ChartBaseProps, ChartBaseRefs, ChartBaseSchema, ChartBaseTransition, ChartOffset, ChartPlotName, ChartViewportSchema } from './machine-base'
export { chartMarkPath, chartSequentialStop } from './marks'
export { CHART_ESTIMATING_MEASURER, createCanvasMeasurer } from './measure'
export { memoizeLast } from './memo'
export { CHART_METRIC_SLOTS, CHART_METRICS, chartHitSize, readChartMetrics, sameChartMetrics } from './metrics'
export { chartNavIntentFromKey, chartPageSize } from './nav'
export type { ChartNavIntent, ChartNavKeyEventLike, ChartNavLayout } from './nav'
export { CHART_PATTERN_COUNT, chartPatternFill, chartPatternId, chartPatterns } from './patterns'
export type { ChartPattern } from './patterns'
export { CHART_DRAG_SLOP, chartClickPointerType } from './pointer'
export { assignChartSeries, CHART_SLOT_COUNT } from './series'
export type { ChartSeriesAssignment, ChartSeriesIdentity, ChartSeriesIdentityInput, ChartSpecIssue } from './series'
export { buildChartSummary } from './summary'
export type { ChartSummaryFormat } from './summary'
export { placeChartTooltip, retainChartTooltip } from './tooltip'
export type { ChartTipPlacement } from './tooltip'
export { advanceChartTransition, CHART_ANIMATION_MARK_LIMIT, syncChartTransition } from './transition'
export type { ChartFrame, ChartNumbers, ChartShown, ChartTransitionOptions, ChartTransitionRun, ChartTransitionState } from './transition'
export { CHART_TRANSLATIONS, defaultChartDatumLabel, defaultChartSummary, resolveChartTranslations } from './translations'
export type {
  ChartA11yModel,
  ChartActiveKeyChangeDetails,
  ChartActiveSource,
  ChartCommonProps,
  ChartDatumDetails,
  ChartDatumRef,
  ChartHiddenSeriesChangeDetails,
  ChartHover,
  ChartKey,
  ChartMark,
  ChartMetrics,
  ChartPalette,
  ChartRow,
  ChartSize,
  ChartSummary,
  ChartSummaryPoint,
  ChartSummarySeries,
  ChartTranslations,
} from './types'
export { chartNumber } from './values'
export type { NumberFormatSpec } from '@xihan-ui/viz'
// 列式数据仓：大数据的图表数据由它承载，从 viz 转发，适配器与应用不必另装依赖
export { createColumnStore, isColumnSource } from '@xihan-ui/viz/columns'
export type { ColumnRow, ColumnSource, ColumnStore, ColumnStoreOptions, ColumnValue } from '@xihan-ui/viz/columns'
