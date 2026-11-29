/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 图表家族的无障碍等价物：一句摘要加一张数据表，由根自动生成、视觉隐藏，七个图表共用这一份。

import type { ReactNode } from 'react'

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
export function ChartA11y({ api }: { api: ChartA11yApi }): ReactNode {
  const { columns, rows } = api.table
  return (
    <>
      <p {...api.getSummaryProps()}>{api.summary}</p>
      {/* 视觉隐藏落在包着表格的区域上，表格在里面照常排版：隐藏写在表格上收不住它的高度 */}
      <div {...api.getTableRegionProps()}>
        <table {...api.getTableProps()}>
          <caption>{api.tableCaption}</caption>
          <thead>
            <tr>{columns.map(column => <th key={column.id} scope="col">{column.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              // 数据表的行没有稳定身份，次序即身份
              <tr key={i}>
                {row.cells.map((cell, c) => c === 0
                  ? <th key={c} scope="row">{cell.text}</th>
                  : <td key={c}>{cell.text}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
