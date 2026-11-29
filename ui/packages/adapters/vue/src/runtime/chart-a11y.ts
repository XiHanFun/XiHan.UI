/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 图表家族的无障碍等价物：一句摘要加一张数据表，由根自动生成、视觉隐藏，七个图表共用这一份。

import type { VNode } from 'vue'
import { h } from 'vue'

/** 各图表 connect 共有的那一部分：摘要、数据表与它们的属性。 */
export interface ChartA11yApi {
  readonly summary: string
  readonly tableCaption: string
  readonly table: {
    readonly columns: readonly { readonly id: string, readonly label: string }[]
    readonly rows: readonly { readonly cells: readonly { readonly text: string }[] }[]
  }
  getSummaryProps: () => Record<string, unknown>
  getTableRegionProps: () => Record<string, unknown>
  getTableProps: () => Record<string, unknown>
}

/** 摘要与数据表：首列是行头，其余是数据格。 */
export function renderChartA11y(api: ChartA11yApi): VNode[] {
  const { columns, rows } = api.table
  return [
    h('p', api.getSummaryProps(), api.summary),
    // 视觉隐藏落在包着表格的区域上，表格在里面照常排版：隐藏写在表格上收不住它的高度
    h('div', api.getTableRegionProps(), [
      h('table', api.getTableProps(), [
        h('caption', api.tableCaption),
        h('thead', [h('tr', columns.map(column => h('th', { key: column.id, scope: 'col' }, column.label)))]),
        h('tbody', rows.map((row, i) => h('tr', { key: i }, row.cells.map((cell, c) =>
          c === 0 ? h('th', { key: c, scope: 'row' }, cell.text) : h('td', { key: c }, cell.text))))),
      ]),
    ]),
  ]
}
