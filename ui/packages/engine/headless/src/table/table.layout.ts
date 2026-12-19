/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 table.layout 相关实现：挂载后的版面实测。

import type { TableColumnBase, TableColumnPreference, TableLayout } from './table.types'
import { roundTo } from '../shared/number'
import { tableLeafColumns } from './table.columns'

/** 还没量过、或不需要量时的版面。 */
export const TABLE_EMPTY_LAYOUT: TableLayout = { columnWidths: {}, rowBoxes: {} }

/** 这张表要量什么：冻结列里有没写数字宽度的就量列宽，有合并或多级表头就量行位。 */
export interface TableLayoutNeeds {
  columns: boolean
  rows: boolean
}

/** 按 props 判定要不要实测：两样都不需要时整套观察都不挂，一张普通表格一点开销都没有。 */
export function tableLayoutNeeds(
  columns: readonly TableColumnBase[],
  preference: TableColumnPreference | undefined,
  hasCellSpan: boolean,
): TableLayoutNeeds {
  const leaves = tableLeafColumns(columns)
  const grouped = leaves.length !== columns.length || columns.some(column => !!column.children?.length)
  const needsColumns = leaves.some((column) => {
    const sticky = preference?.sticky?.[column.id] ?? column.sticky
    const width = preference?.widths?.[column.id] ?? column.width
    return !!sticky && typeof width !== 'number'
  })
  return { columns: needsColumns, rows: hasCellSpan || grouped }
}

/** 这个节点是不是直接归这张表：详情行里可以嵌另一张完整的表，它的行与列头不算。 */
function ownedBy(el: Element, root: HTMLElement): boolean {
  return el.closest('[data-scope="table"][data-part="root"]') === root
}

/**
 * 量一次版面。只在效应里调：渲染期不碰 DOM。
 * 列宽取列头的边框盒宽度（占位格不算）；行位按 aria-rowindex 记内容盒：上沿与下沿都扣掉画在行上的分隔线，
 * 纵向合并格从起点行的内容盒上沿一直铺到最后一行的内容盒下沿。只用差值，root 自己滚动不影响结果。
 */
export function measureTableLayout(root: HTMLElement, needs: TableLayoutNeeds): TableLayout {
  // 列宽与行位都不需要：不量
  if (!needs.columns && !needs.rows)
    return TABLE_EMPTY_LAYOUT
  const rootTop = root.getBoundingClientRect().top
  const columnWidths: Record<string, number> = {}
  // 需要列宽：取每个列头的边框盒宽
  if (needs.columns) {
    for (const el of root.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="column-header"]')) {
      // 不是本表自己的列头（比如嵌套表格里的），或是纵向合并的占位：跳过
      if (!ownedBy(el, root) || el.hasAttribute('data-covered'))
        continue
      const id = el.getAttribute('data-value')
      // 同一列只取先出现的
      if (id && !(id in columnWidths))
        columnWidths[id] = roundTo(el.getBoundingClientRect().width, 2)
    }
  }
  const rowBoxes: Record<number, { top: number, bottom: number }> = {}
  // 需要行位：按 aria-rowindex 记每一行内容盒的上下沿
  if (needs.rows) {
    const win = root.ownerDocument.defaultView
    // 逐个带行号的行
    for (const el of root.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="row"][aria-rowindex]')) {
      // 不是本表自己的行：跳过
      if (!ownedBy(el, root))
        continue
      const index = Number(el.getAttribute('aria-rowindex'))
      // aria-rowindex 不是数字：跳过
      if (!Number.isFinite(index))
        continue
      const rect = el.getBoundingClientRect()
      const style = win?.getComputedStyle(el)
      const borderTop = Number.parseFloat(style?.borderTopWidth ?? '') || 0
      const borderBottom = Number.parseFloat(style?.borderBottomWidth ?? '') || 0
      rowBoxes[index] = { top: roundTo(rect.top - rootTop + borderTop, 2), bottom: roundTo(rect.bottom - rootTop - borderBottom, 2) }
    }
  }
  return { columnWidths, rowBoxes }
}

/** 逐项比两份版面：值没变就不写 context，免得每一帧都重渲。 */
export function sameTableLayout(a: TableLayout, b: TableLayout | undefined): boolean {
  // 没有上一份：当作不同
  if (!b)
    return false
  // 同一个对象：相同
  if (a === b)
    return true
  const aw = Object.keys(a.columnWidths)
  const bw = Object.keys(b.columnWidths)
  // 列数或任一列宽不同
  if (aw.length !== bw.length || aw.some(key => a.columnWidths[key] !== b.columnWidths[key]))
    return false
  const ar = Object.keys(a.rowBoxes)
  const br = Object.keys(b.rowBoxes)
  // 行数不同
  if (ar.length !== br.length)
    return false
  return ar.every((key) => {
    const x = a.rowBoxes[Number(key)]!
    const y = b.rowBoxes[Number(key)]
    return !!y && x.top === y.top && x.bottom === y.bottom
  })
}
