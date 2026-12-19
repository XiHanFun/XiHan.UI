/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 热力图的键盘导航：按键翻成落点意图，再按日历、月历与矩阵三种形态各自求落点。

import type { Direction } from '@xihan-ui/core'
import type { HeatmapGrid } from './heatmap.calendar'
import type { HeatmapMatrixCellMeta, HeatmapMatrixGrid, HeatmapMatrixRef } from './heatmap.matrix'
import type { HeatmapMonthGrid } from './heatmap.month'
import { addHeatmapDays, HEATMAP_WEEK_LENGTH } from './heatmap.date'
import { heatmapMatrixKey } from './heatmap.matrix'

/**
 * 方向键与 Home/End 的落点意图，按两条轴命名而不按日历名词命名：
 * inline 是横着走一格，block 是竖着走一格。三种形态的按键映射一样，
 * 一格是「一周」还是「一天」还是「一列」由各自的落点函数解释。
 */
export type HeatmapNavIntent
  = | 'inline.prev'
    | 'inline.next'
    | 'block.prev'
    | 'block.next'
    | 'row.start'
    | 'row.end'
    | 'grid.start'
    | 'grid.end'

/** 只需要读键名与修饰键，形状放宽以便直接传 KeyboardEvent。 */
export interface HeatmapNavKeyEventLike {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

/** 日历形态四个方向键各走一步的天数：列是周（横），行是天（竖）。 */
const CALENDAR_STEP: Record<'inline.prev' | 'inline.next' | 'block.prev' | 'block.next', number> = {
  'inline.prev': -HEATMAP_WEEK_LENGTH,
  'inline.next': HEATMAP_WEEK_LENGTH,
  'block.prev': -1,
  'block.next': 1,
}

/** 月历形态两条轴对调：一行是一周（横着走一天），一列是一个星期几（竖着走一周）。 */
const MONTH_STEP: Record<'inline.prev' | 'inline.next' | 'block.prev' | 'block.next', number> = {
  'inline.prev': -1,
  'inline.next': 1,
  'block.prev': -HEATMAP_WEEK_LENGTH,
  'block.next': HEATMAP_WEEK_LENGTH,
}

/**
 * 按键 → 落点意图；不归网格管的键给 null（此时调用方绝不能 preventDefault）。
 * Ctrl/Meta 只配 Home/End 用，其余组合一律放行给宿主。
 */
export function heatmapNavIntentFromKey(event: HeatmapNavKeyEventLike, dir: Direction = 'ltr'): HeatmapNavIntent | null {
  // 带 Alt 或 Shift 的组合不归网格管，留给宿主
  if (event.altKey === true || event.shiftKey === true)
    return null
  const stepped = event.ctrlKey === true || event.metaKey === true
  // Home / End：配 Ctrl 或 Meta 去整张网格的首尾，单按去所在行的首尾
  if (event.key === 'Home')
    return stepped ? 'grid.start' : 'row.start'
  if (event.key === 'End')
    return stepped ? 'grid.end' : 'row.end'
  // 其余键不接受 Ctrl / Meta 组合
  if (stepped)
    return null
  // 上下键沿块方向走一步
  if (event.key === 'ArrowUp')
    return 'block.prev'
  if (event.key === 'ArrowDown')
    return 'block.next'
  // 横轴沿 inline 排开，视觉次序随书写方向翻转，左右键的语义跟着翻
  if (event.key === 'ArrowLeft')
    return dir === 'rtl' ? 'inline.next' : 'inline.prev'
  if (event.key === 'ArrowRight')
    return dir === 'rtl' ? 'inline.prev' : 'inline.next'
  return null
}

/** 从某一天走一步的落点；走出区间或起点不在网格里时给 null（焦点原地不动）。 */
export function heatmapNavTarget(grid: HeatmapGrid, from: string, intent: HeatmapNavIntent): string | null {
  // 整张网格的首尾：不看起点
  if (intent === 'grid.start')
    return grid.firstDate
  if (intent === 'grid.end')
    return grid.lastDate
  const at = grid.cells.get(from)
  // 起点不在网格里：无处可走
  if (!at)
    return null
  // 行首 / 行末：取起点所在那一行的第一格或最后一格
  if (intent === 'row.start' || intent === 'row.end') {
    const cells = grid.rows[at.weekDay]?.cells ?? []
    const target = intent === 'row.start' ? cells[0] : cells[cells.length - 1]
    return target?.date ?? null
  }
  const next = addHeatmapDays(from, CALENDAR_STEP[intent])
  return next != null && grid.cells.has(next) ? next : null
}

/**
 * 月历形态的落点：横着走一天、竖着走一周，两头都在整段区间上算，
 * 因此走到月末会自然落进下一块，不会困在一块里。
 */
export function heatmapMonthNavTarget(grid: HeatmapMonthGrid, from: string, intent: HeatmapNavIntent): string | null {
  // 整段区间的首尾：不看起点
  if (intent === 'grid.start')
    return grid.firstDate
  if (intent === 'grid.end')
    return grid.lastDate
  // 起点不在区间里：无处可走
  if (!grid.cells.has(from))
    return null
  // 行首 / 行末：取起点所在那一周行的第一格或最后一格
  if (intent === 'row.start' || intent === 'row.end') {
    const cells = grid.rowOf.get(from)?.cells ?? []
    const target = intent === 'row.start' ? cells[0] : cells[cells.length - 1]
    return target?.date ?? null
  }
  const next = addHeatmapDays(from, MONTH_STEP[intent])
  return next != null && grid.cells.has(next) ? next : null
}

/** 矩阵形态的落点：横着走一列、竖着走一行，走到边界给 null（焦点原地不动）。 */
export function heatmapMatrixNavTarget(
  grid: HeatmapMatrixGrid,
  from: HeatmapMatrixRef,
  intent: HeatmapNavIntent,
): HeatmapMatrixRef | null {
  const pick = (cell: HeatmapMatrixCellMeta | null): HeatmapMatrixRef | null =>
    cell ? { row: cell.row, column: cell.column } : null
  // 整张矩阵的首尾：不看起点
  if (intent === 'grid.start')
    return pick(grid.firstCell)
  if (intent === 'grid.end')
    return pick(grid.lastCell)
  const at = grid.cells.get(heatmapMatrixKey(from.row, from.column))
  // 起点不在矩阵里：无处可走
  if (!at)
    return null
  // 行首 / 行末：取起点所在行的第一列或最后一列
  if (intent === 'row.start' || intent === 'row.end') {
    const column = intent === 'row.start' ? grid.columns[0] : grid.columns[grid.columns.length - 1]
    return column ? { row: at.row, column: column.value } : null
  }
  const step = intent === 'inline.prev' || intent === 'block.prev' ? -1 : 1
  // 横向走一列；其余是纵向走一行
  if (intent === 'inline.prev' || intent === 'inline.next') {
    const column = grid.columns[at.columnIndex + step]
    return column ? { row: at.row, column: column.value } : null
  }
  const row = grid.rows[at.rowIndex + step]
  return row ? { row: row.value, column: at.column } : null
}
