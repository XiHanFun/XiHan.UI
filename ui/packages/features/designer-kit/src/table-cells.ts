/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 带合并单元格的表格网格：检查越界、重叠与留空，算出合并、拆分、增删行列之后的几何；只给结果，编辑操作由各设计器自己生成。

/** 表格的行数与列数。 */
export interface TableSize {
  readonly rows: number
  readonly columns: number
}

/** 一个单元格：左上角所在的行与列（从 0 起）和跨越的行数、列数（至少 1）。 */
export interface TableCell {
  readonly id: string
  readonly row: number
  readonly column: number
  readonly rowSpan: number
  readonly columnSpan: number
}

/** 表格的方向：行或列。 */
export type TableAxis = 'row' | 'column'

/**
 * 表格网格的问题：
 * - `invalid-size`：行数或列数不是非负安全整数；
 * - `invalid-cell`：单元格的位置不是非负安全整数，或跨度不是正安全整数；
 * - `out-of-bounds`：单元格伸出表格；
 * - `overlap`：单元格与先出现的单元格重叠，报在后出现的那个上；
 * - `gap`：这个位置没有被任何单元格覆盖，按行优先依次报出。
 */
export type TableCellIssue
  = | { readonly code: 'invalid-size' }
    | { readonly code: 'invalid-cell' | 'out-of-bounds' | 'overlap', readonly id: string }
    | { readonly code: 'gap', readonly row: number, readonly column: number }

/** 合并的结果：成功时左上角的单元格扩成整个矩形，其余所选单元格并入它；失败时给出原因。 */
export type TableMergePlan
  = | { readonly ok: true, readonly anchor: string, readonly rowSpan: number, readonly columnSpan: number, readonly absorbed: readonly string[] }
    | { readonly ok: false, readonly code: 'unknown-cell', readonly id: string }
    | { readonly ok: false, readonly code: 'too-few-cells' | 'not-rectangle' }

/** 一个新单元格的位置，跨度都是 1。 */
export interface TableCellPosition {
  readonly row: number
  readonly column: number
}

/** 增删一行（列）之后的网格：新尺寸、位置或跨度变了的单元格（新几何）、要新建的单元格与要删除的单元格。 */
export interface TableLinePlan {
  readonly size: TableSize
  readonly updates: readonly TableCell[]
  readonly added: readonly TableCellPosition[]
  readonly removed: readonly string[]
}

interface AxisKeys {
  readonly position: 'row' | 'column'
  readonly span: 'rowSpan' | 'columnSpan'
  readonly count: 'rows' | 'columns'
}

const AXES: Readonly<Record<TableAxis, AxisKeys>> = {
  row: { position: 'row', span: 'rowSpan', count: 'rows' },
  column: { position: 'column', span: 'columnSpan', count: 'columns' },
}

/** 是不是非负的安全整数。 */
function isCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0
}

/** 单元格的行列、跨度是否都合法：行列非负、跨度不小于 1，都是安全整数。 */
function isValidCell(cell: TableCell): boolean {
  return isCount(cell.row) && isCount(cell.column) && Number.isSafeInteger(cell.rowSpan) && cell.rowSpan >= 1 && Number.isSafeInteger(cell.columnSpan) && cell.columnSpan >= 1
}

/** 取单元格五个标准字段的冻结拷贝，多余字段不带。 */
function freezeCell(cell: TableCell): TableCell {
  return Object.freeze({ id: cell.id, row: cell.row, column: cell.column, rowSpan: cell.rowSpan, columnSpan: cell.columnSpan })
}

/** 检查单元格是否都落在表格内、互不重叠且铺满整张表格，返回全部问题；没有问题时为空数组。 */
export function checkTableCells(size: TableSize, cells: readonly TableCell[]): readonly TableCellIssue[] {
  // 表格尺寸本身不合法：只报这一条，不再检查单元格
  if (!isCount(size.rows) || !isCount(size.columns))
    return Object.freeze([Object.freeze({ code: 'invalid-size' })])
  // owner 记录每个格子被哪个单元格占着，null 表示还没人占
  const owner: (string | null)[] = Array.from<string | null>({ length: size.rows * size.columns }).fill(null)
  const issues: TableCellIssue[] = []
  // 逐个单元格检查：先合法性、再是否越界、再占格子
  for (const cell of cells) {
    // 行列或跨度不是合法整数：跳过，不参与占位
    if (!isValidCell(cell)) {
      issues.push(Object.freeze({ code: 'invalid-cell', id: cell.id }))
      continue
    }
    // 超出表格边界：跳过，不参与占位
    if (cell.row + cell.rowSpan > size.rows || cell.column + cell.columnSpan > size.columns) {
      issues.push(Object.freeze({ code: 'out-of-bounds', id: cell.id }))
      continue
    }
    let overlapped = false
    // 把单元格覆盖的每个格子标上主人；格子已有主人说明重叠
    for (let row = cell.row; row < cell.row + cell.rowSpan; row += 1) {
      // 横向走过这个单元格覆盖的每一列
      for (let column = cell.column; column < cell.column + cell.columnSpan; column += 1) {
        const index = row * size.columns + column
        // 格子没人占就记下主人；已有主人说明发生了重叠
        if (owner[index] === null)
          owner[index] = cell.id
        else
          overlapped = true
      }
    }
    // 重叠的单元格只报一次
    if (overlapped)
      issues.push(Object.freeze({ code: 'overlap', id: cell.id }))
  }
  owner.forEach((id, index) => {
    // 最后仍没人占的格子是缺口，按行列报出
    if (id === null)
      issues.push(Object.freeze({ code: 'gap', row: Math.floor(index / size.columns), column: index % size.columns }))
  })
  return Object.freeze(issues)
}

/**
 * 合并所选单元格：所选单元格必须至少两个、恰好拼成一个矩形，且矩形里没有未选的单元格。
 * 成功时左上角的单元格是 `anchor`，`absorbed` 按 `cells` 里的顺序列出其余所选单元格。
 */
export function planCellMerge(cells: readonly TableCell[], ids: readonly string[]): TableMergePlan {
  const chosen = new Set(ids)
  // 所选的 id 必须都存在
  for (const id of chosen) {
    // 所选 id 里有表里不存在的单元格
    if (!cells.some(cell => cell.id === id))
      return Object.freeze({ ok: false, code: 'unknown-cell', id })
  }
  // 少于两个无法合并
  if (chosen.size < 2)
    return Object.freeze({ ok: false, code: 'too-few-cells' })
  // 算所选单元格的包围矩形（top、left 含，bottom、right 不含）与所选面积
  const selected = cells.filter(cell => chosen.has(cell.id))
  const top = Math.min(...selected.map(cell => cell.row))
  const left = Math.min(...selected.map(cell => cell.column))
  const bottom = Math.max(...selected.map(cell => cell.row + cell.rowSpan))
  const right = Math.max(...selected.map(cell => cell.column + cell.columnSpan))
  const area = selected.reduce((sum, cell) => sum + cell.rowSpan * cell.columnSpan, 0)
  const anchor = selected.find(cell => cell.row === top && cell.column === left)
  const intrudes = cells.some(cell => !chosen.has(cell.id)
    && cell.row < bottom && cell.row + cell.rowSpan > top && cell.column < right && cell.column + cell.columnSpan > left)
  // 能合并要同时满足：包围矩形左上角恰有一个所选单元格（锚点）、所选面积正好填满包围矩形（没有空洞、没有重叠）、矩形内没有未选的单元格；任一不满足都是 not-rectangle
  if (anchor === undefined || area !== (bottom - top) * (right - left) || intrudes)
    return Object.freeze({ ok: false, code: 'not-rectangle' })
  return Object.freeze({
    ok: true,
    anchor: anchor.id,
    rowSpan: bottom - top,
    columnSpan: right - left,
    absorbed: Object.freeze(selected.filter(cell => cell !== anchor).map(cell => cell.id)),
  })
}

/** 拆分一个单元格：它的跨度还原成 1，返回空出来、要补上新单元格的位置（行优先）；本来就是 1 × 1 时为空数组。 */
export function planCellSplit(cell: TableCell): readonly TableCellPosition[] {
  const positions: TableCellPosition[] = []
  // 行优先列出这个单元格覆盖的所有格子
  for (let row = cell.row; row < cell.row + cell.rowSpan; row += 1) {
    // 横向走过覆盖的每一列
    for (let column = cell.column; column < cell.column + cell.columnSpan; column += 1) {
      // 左上角那一格留给原单元格，不算空出来的位置
      if (row !== cell.row || column !== cell.column)
        positions.push(Object.freeze({ row, column }))
    }
  }
  return Object.freeze(positions)
}

/** 检查行（列）线的下标：必须是 0 到 max 的整数。 */
function lineIndex(at: number, max: number, what: string): void {
  if (!Number.isSafeInteger(at) || at < 0 || at > max)
    throw new RangeError(`[designer-kit] table line ${what} must be an integer from 0 to ${max}, got ${at}`)
}

/**
 * 在第 `at` 行（列）之前插入一整行（列），`at` 等于行（列）数时追加在末尾。
 * 跨过插入位置的单元格加长，其后的单元格后移，没被加长单元格覆盖的位置补上新单元格。`at` 越界时抛 `RangeError`。
 */
export function planTableLineInsert(size: TableSize, cells: readonly TableCell[], axis: TableAxis, at: number): TableLinePlan {
  // keys 是插入方向（行或列）的字段名，other 是垂直方向的
  const keys = AXES[axis]
  const other = AXES[axis === 'row' ? 'column' : 'row']
  lineIndex(at, size[keys.count], 'at')
  // updates 是要改动的已有单元格；covered 是被加长的单元格在垂直方向上盖住的位置
  const updates: TableCell[] = []
  const covered = new Set<number>()
  // 逐个已有单元格看它与插入线的关系
  for (const cell of cells) {
    const position = cell[keys.position]
    if (position >= at) {
      // 在插入线之后（含）：整体后移一格
      updates.push(freezeCell({ ...cell, [keys.position]: position + 1 }))
    }
    else if (at < position + cell[keys.span]) {
      // 跨过插入线：加长一格；它盖住的垂直位置不用再补新单元格；在插入线之前的单元格不动
      updates.push(freezeCell({ ...cell, [keys.span]: cell[keys.span] + 1 }))
      // 记下被加长的单元格在垂直方向上占的每条线
      for (let offset = 0; offset < cell[other.span]; offset += 1)
        covered.add(cell[other.position] + offset)
    }
  }
  // 垂直方向上没被加长单元格盖住的位置，各补一个新单元格
  const added: TableCellPosition[] = []
  // 逐条垂直方向的线检查
  for (let line = 0; line < size[other.count]; line += 1) {
    if (!covered.has(line))
      added.push(Object.freeze(axis === 'row' ? { row: at, column: line } : { row: line, column: at }))
  }
  return Object.freeze({
    size: Object.freeze({ ...size, [keys.count]: size[keys.count] + 1 }),
    updates: Object.freeze(updates),
    added: Object.freeze(added),
    removed: Object.freeze([]),
  })
}

/**
 * 删除第 `at` 行（列）：只占这一行（列）的单元格删除，跨过它的单元格缩短，其后的单元格前移。
 * 表格只剩一行（列）或 `at` 越界时抛 `RangeError`。
 */
export function planTableLineRemove(size: TableSize, cells: readonly TableCell[], axis: TableAxis, at: number): TableLinePlan {
  const keys = AXES[axis]
  const count = size[keys.count]
  // 只剩一行（列）时不能再删
  if (count <= 1)
    throw new RangeError(`[designer-kit] cannot remove the only ${axis} of a table`)
  lineIndex(at, count - 1, 'at')
  const updates: TableCell[] = []
  const removed: string[] = []
  // 逐个已有单元格看它与被删行（列）的关系
  for (const cell of cells) {
    const position = cell[keys.position]
    const span = cell[keys.span]
    // 按单元格与被删行（列）的关系分三种：只占这一行（列）、跨过它、在它之后
    if (position === at && span === 1)
      // 只占这一行（列）：整个删除
      removed.push(cell.id)
    else if (position <= at && at < position + span)
      // 跨过这一行（列）：缩短一格
      updates.push(freezeCell({ ...cell, [keys.span]: span - 1 }))
    else if (position > at)
      // 在这一行（列）之后：前移一格；在之前的单元格不动
      updates.push(freezeCell({ ...cell, [keys.position]: position - 1 }))
  }
  return Object.freeze({
    size: Object.freeze({ ...size, [keys.count]: count - 1 }),
    updates: Object.freeze(updates),
    added: Object.freeze([]),
    removed: Object.freeze(removed),
  })
}
