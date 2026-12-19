/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的月历形态：按自然月分块，每块是一张真正的月历。

import type { HeatmapCellMeta } from './heatmap.calendar'
import type { HeatmapWeekDayMeta } from './heatmap.date'
import type { HeatmapGridOptions } from './heatmap.options'
import type { HeatmapScale } from './heatmap.scale'
import { heatmapCountsOf } from './heatmap.calendar'
import {
  buildHeatmapWeekDays,
  dateFormatter,
  DAY_MS,
  formatHeatmapDate,
  HEATMAP_LOCALE,
  HEATMAP_WEEK_LENGTH,
  normalizeFirstDay,
  parseHeatmapDate,
  weekDayOf,
} from './heatmap.date'
import { heatmapPlaceOf, heatmapScaleOf } from './heatmap.scale'

/** 月历块里的一行，一行是这个月里的一周。 */
export interface HeatmapMonthWeekMeta {
  /** 所属月份，YYYY-MM。 */
  month: string
  /** 月内第几周，0 起。 */
  week: number
  /** 全网格连续行号，0 起；读屏报的行号按它给。 */
  rowIndex: number
  /** 行首空出的列数：这一周里排在首个格子之前的那几个星期几。 */
  offset: number
  /** 该行的格子，按星期几升序。 */
  cells: HeatmapCellMeta[]
}

/** 一个自然月占的那一块。 */
export interface HeatmapMonthBlockMeta {
  /** 月份身份，YYYY-MM。 */
  value: string
  /** 可见的短标题。 */
  label: string
  /** 长标题，给读屏念。 */
  long: string
  weeks: HeatmapMonthWeekMeta[]
}

/** 一整张月历网格。 */
export interface HeatmapMonthGrid {
  startDate: string
  endDate: string
  firstDayOfWeek: number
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
  /** 各个月块，按时间升序。 */
  blocks: HeatmapMonthBlockMeta[]
  /** 全部周行摊平，顺序即 rowIndex。 */
  weeks: HeatmapMonthWeekMeta[]
  weekDays: HeatmapWeekDayMeta[]
  /** 日期 → 格子；weekIndex 是月内周序，weekDay 是列序。 */
  cells: Map<string, HeatmapCellMeta>
  /** 日期 → 它所在的那一周行，Home/End 要用。 */
  rowOf: Map<string, HeatmapMonthWeekMeta>
  firstDate: string | null
  lastDate: string | null
}

/** 某个时间戳所在月份的身份串 YYYY-MM。 */
function monthValueOf(time: number): string {
  const at = new Date(time)
  return `${String(at.getUTCFullYear()).padStart(4, '0')}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`
}

/** 某个时间戳所在月份的下个月一号。 */
function nextMonthStart(time: number): number {
  const at = new Date(time)
  return Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1)
}

/**
 * 生成月历网格。
 *
 * 与日历形态用同一段区间、同一套分档，只是摊法不同：一个自然月一块，块内一行是一周、
 * 一列是一个星期几，1 号落在它真实的星期几上（行首空出的列数写在行的 offset 里）。
 * 区间只覆盖半个月时也只铺那半个月，不补区间外的日子。
 */
export function buildHeatmapMonthGrid(options: HeatmapGridOptions = {}): HeatmapMonthGrid {
  const locale = options.locale ?? HEATMAP_LOCALE
  const firstDayOfWeek = normalizeFirstDay(options.firstDayOfWeek)
  const counts = heatmapCountsOf(options.value)
  const scale = heatmapScaleOf(options, counts)
  const weekDays = buildHeatmapWeekDays(firstDayOfWeek, locale)
  const startTime = parseHeatmapDate(options.startDate)
  const endTime = parseHeatmapDate(options.endDate)

  const base = {
    firstDayOfWeek,
    levels: scale.levels,
    thresholds: scale.thresholds,
    max: scale.max,
    total: scale.total,
    scale,
    weekDays,
  }

  // 区间不成立（起止不合法或终点早于起点）：给空网格
  if (startTime == null || endTime == null || endTime < startTime) {
    return {
      ...base,
      startDate: '',
      endDate: '',
      emptyCount: 0,
      blocks: [],
      weeks: [],
      cells: new Map(),
      rowOf: new Map(),
      firstDate: null,
      lastDate: null,
    }
  }

  const shortMonth = dateFormatter(locale, { month: 'short' })
  const longMonth = dateFormatter(locale, { year: 'numeric', month: 'long' })

  const cells = new Map<string, HeatmapCellMeta>()
  const rowOf = new Map<string, HeatmapMonthWeekMeta>()
  const blocks: HeatmapMonthBlockMeta[] = []
  const weeks: HeatmapMonthWeekMeta[] = []
  let emptyCount = 0

  let cursor = startTime
  // 每轮铺一个自然月块：首块从起点起，末块到终点止，铺完跳到下个月 1 号
  while (cursor <= endTime) {
    const value = monthValueOf(cursor)
    const blockEnd = Math.min(nextMonthStart(cursor) - DAY_MS, endTime)
    // 块内的第 0 列：本块首个日子所在那一周的周首日，1 号因此落回它真实的星期几
    const blockGridStart = cursor - weekDayOf(cursor, firstDayOfWeek) * DAY_MS
    const block: HeatmapMonthBlockMeta = {
      value,
      label: shortMonth ? shortMonth.format(new Date(cursor)) : value,
      long: longMonth ? longMonth.format(new Date(cursor)) : value,
      weeks: [],
    }
    // 块内逐日铺：按所在的周归到周行
    for (let time = cursor; time <= blockEnd; time += DAY_MS) {
      const week = Math.floor(Math.round((time - blockGridStart) / DAY_MS) / HEATMAP_WEEK_LENGTH)
      const weekDay = weekDayOf(time, firstDayOfWeek)
      let row = block.weeks[block.weeks.length - 1]
      // 换了新的一周：另起一行，offset 记这一周第一格落在星期几
      if (!row || row.week !== week) {
        row = { month: value, week, rowIndex: weeks.length, offset: weekDay, cells: [] }
        block.weeks.push(row)
        weeks.push(row)
      }
      const date = formatHeatmapDate(time)
      const count = counts.get(date) ?? 0
      const meta: HeatmapCellMeta = {
        date,
        count,
        ...heatmapPlaceOf(count, scale),
        weekIndex: week,
        weekDay,
      }
      // 计数为 0 的算空格
      if (count === 0)
        emptyCount += 1
      row.cells.push(meta)
      cells.set(date, meta)
      rowOf.set(date, row)
    }
    blocks.push(block)
    cursor = nextMonthStart(cursor)
  }

  return {
    ...base,
    startDate: formatHeatmapDate(startTime),
    endDate: formatHeatmapDate(endTime),
    emptyCount,
    blocks,
    weeks,
    cells,
    rowOf,
    firstDate: formatHeatmapDate(startTime),
    lastDate: formatHeatmapDate(endTime),
  }
}
