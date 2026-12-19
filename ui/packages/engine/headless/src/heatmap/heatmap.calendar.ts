/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的日历网格：日期数据摊成「日期 → 计数」，再铺成「周列 × 星期行」的连续网格。

import type { HeatmapWeekDayMeta } from './heatmap.date'
import type { HeatmapGridOptions, HeatmapValue } from './heatmap.options'
import type { HeatmapCellStats, HeatmapPolarity, HeatmapScale } from './heatmap.scale'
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
import { isDateDatum } from './heatmap.options'
import { heatmapPlaceOf, heatmapScaleOf } from './heatmap.scale'

/** 网格里的一格，一格就是一天。 */
export interface HeatmapCellMeta {
  date: string
  count: number
  /** 0 到 levels-1；0 表示当天没有数据（发散色阶里是恰在中点上）。 */
  level: number
  /** 发散色阶下落在中点的哪一侧；顺序色阶与恰在中点上为 null。 */
  polarity: HeatmapPolarity | null
  /** 在色阶上的位置，0-100：分档时是档位的位置，连续色阶是数值的确切位置。 */
  percent: number
  /** 第几列，0 起；一列是一周。 */
  weekIndex: number
  /** 第几行，0 起；行序相对周首日。 */
  weekDay: number
}

/** 一个星期几占的那一行。 */
export interface HeatmapRowMeta {
  weekDay: number
  /** 行首空出的列数：区间起点不在周首日时，排在它前面的几行要往后错一列。 */
  offset: number
  /** 该行的格子，按周次升序。 */
  cells: HeatmapCellMeta[]
}

/** 一个月在列方向上占的那一段。 */
export interface HeatmapMonthMeta {
  /** 月份身份，YYYY-MM。 */
  value: string
  /** 可见文本。 */
  label: string
  /** 起始列。 */
  weekIndex: number
  /** 占几列。 */
  weeks: number
}

/** 一整张网格。 */
export interface HeatmapGrid {
  /** 区间起点；日期非法或区间倒置时是空串。 */
  startDate: string
  endDate: string
  /** 列数（周数）。 */
  weekCount: number
  firstDayOfWeek: number
  levels: number
  thresholds: number[]
  max: number
  total: number
  /** 这张网格用的档位标尺：色阶、中点与满档一端。 */
  scale: HeatmapScale
  /**
   * 值为 0 的格子数：没有数据的日子与写了 0 的日子都算。
   * 格子总数从 `cells.size` 读，两个数一比就是空白占比。
   * 数的只是 0，不是色阶的第 0 档——给了 `thresholds` 时第 0 档还会收进
   * 低于首个下界的那些非零值，两个数不相等。
   */
  emptyCount: number
  /** 七行，行序相对周首日；每行的格子可能为空（区间不足一周时）。 */
  rows: HeatmapRowMeta[]
  months: HeatmapMonthMeta[]
  weekDays: HeatmapWeekDayMeta[]
  /** 日期 → 格子，按日期取格用它。 */
  cells: Map<string, HeatmapCellMeta>
  /** 文档序的头一格与末一格；一格都没有时为 null。 */
  firstDate: string | null
  lastDate: string | null
}

/**
 * 把数据摊成「日期 → 计数」；同一天出现多次即累加，日期串不合法的条目丢掉。
 * 按行列写的那一种数据不属于日期形态，一并跳过。
 */
export function heatmapCountsOf(value: readonly HeatmapValue[] | undefined): Map<string, number> {
  const out = new Map<string, number>()
  // 跳过按行列写的数据与日期不合法的条目，其余按日期累加
  for (const item of value ?? []) {
    if (!isDateDatum(item))
      continue
    if (parseHeatmapDate(item.date) == null)
      continue
    // 计数不是有限数时按 0 算
    const count = Number.isFinite(item.count) ? item.count : 0
    out.set(item.date, (out.get(item.date) ?? 0) + count)
  }
  return out
}

/**
 * 单独查一天的计数与档位，不建整张网格：焦点回调只要这两个数。
 * 区间外的日期一律给 0 档 0 计数，与网格里查不到那一格的取值一致。
 */
export function heatmapStatsOf(options: HeatmapGridOptions, date: string): HeatmapCellStats {
  const counts = heatmapCountsOf(options.value)
  const scale = heatmapScaleOf(options, counts)
  const time = parseHeatmapDate(date)
  const startTime = parseHeatmapDate(options.startDate)
  const endTime = parseHeatmapDate(options.endDate)
  const outside = time == null
    || startTime == null
    || endTime == null
    || time < startTime
    || time > endTime
  // 日期不合法或落在区间外：不属于网格，给空档
  if (outside)
    return { count: 0, level: 0, levels: scale.levels, polarity: null, percent: 0 }
  const count = counts.get(date) ?? 0
  return { count, levels: scale.levels, ...heatmapPlaceOf(count, scale) }
}

/**
 * 生成整张网格。
 *
 * 行是星期几（七行恒在），列是周次。区间起点不在周首日时，排在它前面的那几行没有第 0 列的格子，
 * 行自己带一个 offset 说明要往后错几列——不铺占位格，读屏里就不会多出几个没有日期的空格。
 *
 * 起止日期非法、或终点早于起点时给一张空网格（档位标尺仍按数据算好）。
 */
export function buildHeatmapGrid(options: HeatmapGridOptions = {}): HeatmapGrid {
  const locale = options.locale ?? HEATMAP_LOCALE
  const firstDayOfWeek = normalizeFirstDay(options.firstDayOfWeek)
  const counts = heatmapCountsOf(options.value)
  const scale = heatmapScaleOf(options, counts)
  const weekDays = buildHeatmapWeekDays(firstDayOfWeek, locale)
  const startTime = parseHeatmapDate(options.startDate)
  const endTime = parseHeatmapDate(options.endDate)

  // 区间不成立（起止不合法或终点早于起点）：给空网格
  if (startTime == null || endTime == null || endTime < startTime) {
    return {
      startDate: '',
      endDate: '',
      weekCount: 0,
      firstDayOfWeek,
      levels: scale.levels,
      thresholds: scale.thresholds,
      max: scale.max,
      total: scale.total,
      scale,
      emptyCount: 0,
      rows: [],
      months: [],
      weekDays,
      cells: new Map(),
      firstDate: null,
      lastDate: null,
    }
  }

  const startWeekDay = weekDayOf(startTime, firstDayOfWeek)
  // 第 0 列的列首：起点所在那一周的周首日，它本身可能早于起点
  const gridStart = startTime - startWeekDay * DAY_MS
  const weekCount = Math.ceil((Math.round((endTime - gridStart) / DAY_MS) + 1) / HEATMAP_WEEK_LENGTH)

  const cells = new Map<string, HeatmapCellMeta>()
  const rows: HeatmapRowMeta[] = []
  let emptyCount = 0
  // 按星期几一行一行生成，每行内从 offset 列起往右排
  for (let weekDay = 0; weekDay < HEATMAP_WEEK_LENGTH; weekDay++) {
    // 排在起点星期之前的那几行，第 0 列那一天早于起点，整行往后错一列
    const offset = weekDay < startWeekDay ? 1 : 0
    const rowCells: HeatmapCellMeta[] = []
    // 沿周次往右排，直到越过区间终点
    for (let weekIndex = offset; weekIndex < weekCount; weekIndex++) {
      const time = gridStart + (weekIndex * HEATMAP_WEEK_LENGTH + weekDay) * DAY_MS
      // 同一行越往右日期越晚，一旦越过终点这一行就排完了
      if (time > endTime)
        break
      const date = formatHeatmapDate(time)
      const count = counts.get(date) ?? 0
      const meta: HeatmapCellMeta = { date, count, ...heatmapPlaceOf(count, scale), weekIndex, weekDay }
      // 计数为 0 的算空格，累计进 emptyCount
      if (count === 0)
        emptyCount += 1
      rowCells.push(meta)
      cells.set(date, meta)
    }
    rows.push({ weekDay, offset, cells: rowCells })
  }

  const months: HeatmapMonthMeta[] = []
  // 按列归月：连着同月的列并成一段，供月份名横跨这些列
  for (let weekIndex = 0; weekIndex < weekCount; weekIndex++) {
    // 一列归哪个月：取这一列里落在区间内的末一天所在的月，连着同月的列并成一段。
    // 取末一天而不是头一天，一列跨两个月时就归后一个月，月份名因此落在
    // 「这个月头一天所在的那一列」上；取头一天会让 1 号不在周首日的月份整体晚一列
    const columnEnd = Math.min(
      gridStart + (weekIndex * HEATMAP_WEEK_LENGTH + HEATMAP_WEEK_LENGTH - 1) * DAY_MS,
      endTime,
    )
    // 第 0 列改按区间首日所在的月归：只有这一列可能只露出上个月末尾那几天，
    // 跟着末一天走会让整段区间的头一个月一个名字都不出（近 365 天这类起点常落在月末）
    const at = new Date(weekIndex === 0 ? startTime : columnEnd)
    const value = `${String(at.getUTCFullYear()).padStart(4, '0')}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`
    const last = months[months.length - 1]
    // 与上一列同月：并进上一段，不另起一个月份名
    if (last && last.value === value) {
      last.weeks += 1
      continue
    }
    const formatter = dateFormatter(locale, { month: 'short' })
    months.push({
      value,
      label: formatter ? formatter.format(at) : String(at.getUTCMonth() + 1),
      weekIndex,
      weeks: 1,
    })
  }

  const filled = rows.filter(row => row.cells.length > 0)
  const lastRow = filled[filled.length - 1]

  return {
    startDate: formatHeatmapDate(startTime),
    endDate: formatHeatmapDate(endTime),
    weekCount,
    firstDayOfWeek,
    levels: scale.levels,
    thresholds: scale.thresholds,
    max: scale.max,
    total: scale.total,
    scale,
    emptyCount,
    rows,
    months,
    weekDays,
    cells,
    firstDate: filled[0]?.cells[0]?.date ?? null,
    lastDate: lastRow ? (lastRow.cells[lastRow.cells.length - 1]?.date ?? null) : null,
  }
}
