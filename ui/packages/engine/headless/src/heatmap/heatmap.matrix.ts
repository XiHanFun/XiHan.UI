/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的矩阵形态：行列都由作者给，数据按 (row, column) 定位。

import type { HeatmapAxisInput, HeatmapGridOptions, HeatmapValue } from './heatmap.options'
import type { HeatmapCellStats, HeatmapPolarity, HeatmapScale } from './heatmap.scale'
import { isDateDatum } from './heatmap.options'
import { heatmapPlaceOf, heatmapScaleOfValues } from './heatmap.scale'

/** 归一化后的一条轴项。 */
export interface HeatmapAxisMeta {
  value: string
  label: string
  /** 在这条轴上排第几，0 起。 */
  index: number
}

/** 矩阵里的一格。 */
export interface HeatmapMatrixCellMeta {
  row: string
  column: string
  count: number
  level: number
  polarity: HeatmapPolarity | null
  percent: number
  rowIndex: number
  columnIndex: number
}

/** 一整张矩阵。 */
export interface HeatmapMatrixGrid {
  rows: HeatmapAxisMeta[]
  columns: HeatmapAxisMeta[]
  levels: number
  thresholds: number[]
  max: number
  total: number
  scale: HeatmapScale
  /**
   * 值为 0 的格子数；格子总数从 `cells.size` 读，两个数一比就是空白占比。
   * 数的只是 0，不是色阶的第 0 档——给了 `thresholds` 时两个数不相等。
   */
  emptyCount: number
  /** heatmapMatrixKey(row, column) → 格子。 */
  cells: Map<string, HeatmapMatrixCellMeta>
  /** 文档序的头一格与末一格；一格都没有时为 null。 */
  firstCell: HeatmapMatrixCellMeta | null
  lastCell: HeatmapMatrixCellMeta | null
}

/** 单元分隔符：拼行列身份用，作者写得出的标识里不会出现它。 */
const KEY_SEP = '\u001F'

/** 行列两个身份拼成查表用的键。 */
export function heatmapMatrixKey(row: string, column: string): string {
  return `${row}${KEY_SEP}${column}`
}

/** 归一化一条轴：只写身份的补上同名文本，身份为空串或重复的丢掉。 */
export function buildHeatmapAxis(input: readonly HeatmapAxisInput[] | undefined): HeatmapAxisMeta[] {
  const out: HeatmapAxisMeta[] = []
  const seen = new Set<string>()
  // 取每个条目的身份与文本（只写身份的以身份当文本）；身份不是字符串、为空串或已出现过的丢掉
  for (const item of input ?? []) {
    const value = typeof item === 'string' ? item : item.value
    if (typeof value !== 'string' || value === '' || seen.has(value))
      continue
    seen.add(value)
    const label = typeof item === 'string' ? item : (item.label ?? item.value)
    out.push({ value, label, index: out.length })
  }
  return out
}

/** 把矩阵数据摊成「行列键 → 值」；同一格出现多次即累加。 */
export function heatmapMatrixValuesOf(value: readonly HeatmapValue[] | undefined): Map<string, number> {
  const out = new Map<string, number>()
  // 只收按行列写的数据：日期形态的条目与行列不是字符串的条目跳过
  for (const item of value ?? []) {
    if (isDateDatum(item))
      continue
    if (typeof item.row !== 'string' || typeof item.column !== 'string')
      continue
    const amount = Number.isFinite(item.value) ? item.value : 0
    const key = heatmapMatrixKey(item.row, item.column)
    out.set(key, (out.get(key) ?? 0) + amount)
  }
  return out
}

/**
 * 生成矩阵网格。行列的身份与顺序全由作者给，组件一个都不猜；
 * 轴上没有的行列，数据里写了也不进网格、也不把标尺顶高。
 */
export function buildHeatmapMatrixGrid(options: HeatmapGridOptions = {}): HeatmapMatrixGrid {
  const rows = buildHeatmapAxis(options.rows)
  const columns = buildHeatmapAxis(options.columns)
  const values = heatmapMatrixValuesOf(options.value)

  const inGrid: number[] = []
  // 轴上的每一格都计入标尺，没有数据的当 0；轴外的数据不进来
  for (const row of rows) {
    for (const column of columns)
      inGrid.push(values.get(heatmapMatrixKey(row.value, column.value)) ?? 0)
  }
  const scale = heatmapScaleOfValues(options, inGrid)

  const cells = new Map<string, HeatmapMatrixCellMeta>()
  let firstCell: HeatmapMatrixCellMeta | null = null
  let lastCell: HeatmapMatrixCellMeta | null = null
  let emptyCount = 0
  // 按行优先逐格生成，首格与末格供 Home / End 使用
  for (const row of rows) {
    for (const column of columns) {
      const key = heatmapMatrixKey(row.value, column.value)
      const count = values.get(key) ?? 0
      const meta: HeatmapMatrixCellMeta = {
        row: row.value,
        column: column.value,
        count,
        ...heatmapPlaceOf(count, scale),
        rowIndex: row.index,
        columnIndex: column.index,
      }
      // 计数为 0 的算空格
      if (count === 0)
        emptyCount += 1
      cells.set(key, meta)
      firstCell ??= meta
      lastCell = meta
    }
  }

  return {
    rows,
    columns,
    levels: scale.levels,
    thresholds: scale.thresholds,
    max: scale.max,
    total: scale.total,
    scale,
    emptyCount,
    cells,
    firstCell,
    lastCell,
  }
}

/** 矩阵里一格的身份。 */
export interface HeatmapMatrixRef {
  row: string
  column: string
}

/** 单独查矩阵里一格的值与档位，不建整张网格。 */
export function heatmapMatrixStatsOf(options: HeatmapGridOptions, row: string, column: string): HeatmapCellStats {
  const rows = buildHeatmapAxis(options.rows)
  const columns = buildHeatmapAxis(options.columns)
  const values = heatmapMatrixValuesOf(options.value)
  const inGrid: number[] = []
  // 与建网格时同一口径：轴上每一格都计入标尺，没有数据的当 0
  for (const rowItem of rows) {
    for (const columnItem of columns)
      inGrid.push(values.get(heatmapMatrixKey(rowItem.value, columnItem.value)) ?? 0)
  }
  const scale = heatmapScaleOfValues(options, inGrid)
  const known = rows.some(item => item.value === row) && columns.some(item => item.value === column)
  // 行或列不在轴上：不属于网格，给空档
  if (!known)
    return { count: 0, level: 0, levels: scale.levels, polarity: null, percent: 0 }
  const count = values.get(heatmapMatrixKey(row, column)) ?? 0
  return { count, levels: scale.levels, ...heatmapPlaceOf(count, scale) }
}
