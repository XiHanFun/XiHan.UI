/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { HeatmapGridOptions } from './heatmap.options'
import type { HeatmapCellStats, HeatmapPolarity } from './heatmap.scale'
import { heatmapStatsOf } from './heatmap.calendar'
import { parseHeatmapDate } from './heatmap.date'
import { buildHeatmapAxis, heatmapMatrixKey, heatmapMatrixStatsOf } from './heatmap.matrix'
import { heatmapValueFormat, isDateDatum } from './heatmap.options'

// 热力图的纯数学与纯格式化：把一段日期区间摊成「周列 × 星期行」的网格，把计数分成档位，
// 再把方向键翻成落点。不碰 DOM、不认识状态机，也不引日期库——日期一律是 ISO 的 YYYY-MM-DD 串。
// 分档交给图表引擎的分档比例尺：档数给定时有数据的那几档等宽分开，给了分界时按分界分档。
//
// 各部分分在同目录的几份文件里：入参与数据写法（heatmap.options）、日期解析与格式化（heatmap.date）、
// 阈值与色阶（heatmap.scale）、日历网格（heatmap.calendar）、月历（heatmap.month）、矩阵（heatmap.matrix）、
// 键盘落点（heatmap.nav）与详情条几何（heatmap.tip）。这里只留三种形态共用的那一处出口。

// ── 一格的身份与它的全部数据（三种形态共用一处出口）──

/** 定位一格：日期形态给 date，矩阵形态给 row 与 column。 */
export interface HeatmapCellRef {
  date?: string
  row?: string
  column?: string
}

/** 一格的全部数据：身份、原始值、档位，以及档位在色阶上的位置。 */
export interface HeatmapDatumDetails {
  /** 联动用的键：日期形态是 ISO 日期，矩阵形态是 `heatmapMatrixKey(row, column)`。 */
  key: string
  /** ISO 日期；矩阵形态下是空串。 */
  date: string
  /** 行身份；日期形态下是空串。 */
  row: string
  /** 列身份；日期形态下是空串。 */
  column: string
  /** 原始值：日期形态是当天计数，矩阵形态是该格的值。 */
  count: number
  /** 0 到 levels-1；0 表示这一格没有数据（发散色阶里是恰在中点上）。 */
  level: number
  /** 发散色阶下落在中点的哪一侧；顺序色阶与恰在中点上为 null。 */
  polarity: HeatmapPolarity | null
  /** 在色阶上的位置，0-100：分档时是档位的位置，连续色阶是数值的确切位置。 */
  percent: number
  /** 按 format 与 locale 写好的数值。 */
  formatted: { value: string }
}

/** 一格的身份摊成一个串，用来判「还是不是同一格」。 */
export function heatmapCellKey(ref: HeatmapCellRef): string {
  return ref.date != null && ref.date !== ''
    ? ref.date
    : heatmapMatrixKey(ref.row ?? '', ref.column ?? '')
}

/** 两个身份是不是同一格。 */
export function sameHeatmapCell(a: HeatmapCellRef | null | undefined, b: HeatmapCellRef | null | undefined): boolean {
  // 任一边为空：只有两边都空才算同一格
  if (a == null || b == null)
    return a == null && b == null
  return a.date === b.date && a.row === b.row && a.column === b.column
}

/**
 * 由一格的身份与取值拼出详情：没有 date 即矩阵形态，键取行列合成的那个串。
 * 连接层已经查到取值时直接调它，不再回头查一遍。
 */
export function heatmapDatumDetails(
  ref: HeatmapCellRef,
  stats: Pick<HeatmapCellStats, 'count' | 'level' | 'polarity' | 'percent'>,
  format: (value: number) => string,
): HeatmapDatumDetails {
  const matrix = ref.date === undefined
  const date = matrix ? '' : (ref.date ?? '')
  const row = matrix ? (ref.row ?? '') : ''
  const column = matrix ? (ref.column ?? '') : ''
  return {
    key: matrix ? heatmapMatrixKey(row, column) : date,
    date,
    row,
    column,
    count: stats.count,
    level: stats.level,
    polarity: stats.polarity,
    percent: stats.percent,
    formatted: { value: format(stats.count) },
  }
}

/**
 * 一格的全部数据。三种形态收在这一处：机器与连接层都调它，
 * 悬停与聚焦看到的数字因此不会各算各的。
 */
export function heatmapDetailsOf(options: HeatmapGridOptions, ref: HeatmapCellRef): HeatmapDatumDetails {
  const format = heatmapValueFormat(options)
  // 矩阵形态按行列查，其余形态按日期查
  if ((options.variant ?? 'calendar') === 'matrix') {
    const row = ref.row ?? ''
    const column = ref.column ?? ''
    return heatmapDatumDetails({ row, column }, heatmapMatrixStatsOf(options, row, column), format)
  }
  const date = ref.date ?? ''
  return heatmapDatumDetails({ date }, heatmapStatsOf(options, date), format)
}

/**
 * 网格里有没有至少一条数据：日期形态看区间内，矩阵形态看行列上。写了 0 的条目也算数据，
 * 区间不合法或行列为空时一条都落不进来。
 */
export function heatmapHasData(options: HeatmapGridOptions): boolean {
  const items = options.value ?? []
  // 矩阵形态：行列都在轴上的数据才算
  if ((options.variant ?? 'calendar') === 'matrix') {
    const rows = new Set(buildHeatmapAxis(options.rows).map(item => item.value))
    const columns = new Set(buildHeatmapAxis(options.columns).map(item => item.value))
    return items.some(item => !isDateDatum(item) && rows.has(item.row) && columns.has(item.column))
  }
  const startTime = parseHeatmapDate(options.startDate)
  const endTime = parseHeatmapDate(options.endDate)
  // 区间不合法：没有任何一天能落进来
  if (startTime == null || endTime == null)
    return false
  return items.some((item) => {
    // 按行列写的数据不属于日期形态
    if (!isDateDatum(item))
      return false
    const time = parseHeatmapDate(item.date)
    return time != null && time >= startTime && time <= endTime
  })
}
