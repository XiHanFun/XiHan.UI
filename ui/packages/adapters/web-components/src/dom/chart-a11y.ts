/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 图表家族的无障碍等价物：一句摘要加一张数据表，追加在 root 末尾、视觉隐藏，七个图表元素共用这一份。

import type { Spreader } from './spread'
import { createGeneratedElement, generatedChildren } from './generated-nodes'

/** 各图表 connect 共有的那一部分：摘要、数据表与它们的属性。 */
export interface ChartA11yApi {
  readonly summary: string
  readonly tableCaption: string
  readonly table: {
    readonly columns: readonly { readonly label: string }[]
    readonly rows: readonly { readonly cells: readonly { readonly text: string }[] }[]
  }
  getSummaryProps: () => Record<string, unknown>
  getTableRegionProps: () => Record<string, unknown>
  getTableProps: () => Record<string, unknown>
}

/** 一行表格按位置复用单元格，文字变了才写；表头一行全是列头，数据行的首格是行头。 */
function syncTableRow(tr: Element, texts: readonly string[], scope: 'col' | 'row'): void {
  const doc = tr.ownerDocument
  while (tr.children.length > texts.length)
    tr.lastElementChild!.remove()
  texts.forEach((text, c) => {
    const tag = scope === 'col' || c === 0 ? 'th' : 'td'
    let cell = tr.children[c] as HTMLTableCellElement | undefined
    if (!cell || cell.localName !== tag) {
      const next = doc.createElement(tag)
      if (tag === 'th')
        next.scope = scope
      if (cell)
        cell.replaceWith(next)
      else
        tr.append(next)
      cell = next
    }
    if (cell.textContent !== text)
      cell.textContent = text
  })
}

/** 一个图表元素一份：记着上一次写进去的数据表，没变就不动。 */
export class ChartA11yPainter {
  #table: unknown = null
  #tableHost: Element | null = null

  /** 摘要与数据表追加在 root 末尾，视觉隐藏：无障碍等价物始终存在。 */
  paint(root: HTMLElement, api: ChartA11yApi, spreader: Spreader): void {
    const doc = root.ownerDocument
    // 摘要之后是数据表的隐藏区域，表格放在区域里：视觉隐藏写在表格上收不住它的高度
    let [summary, region] = generatedChildren(root) as HTMLElement[]
    if (!summary || !region || region.firstElementChild?.localName !== 'table') {
      for (const node of generatedChildren(root)) node.remove()
      summary = root.appendChild(createGeneratedElement(doc, 'p'))
      region = root.appendChild(createGeneratedElement(doc, 'div'))
      region.appendChild(doc.createElement('table'))
      this.#table = null
    }
    const table = region.firstElementChild as HTMLElement
    spreader.spread(summary, api.getSummaryProps())
    if (summary.textContent !== api.summary)
      summary.textContent = api.summary
    spreader.spread(region, api.getTableRegionProps())
    spreader.spread(table, api.getTableProps())
    if (this.#table === api.table && this.#tableHost === table)
      return
    this.#table = api.table
    this.#tableHost = table
    // 表格按位置复用行与单元格，文字变了才写：流式追加时只有末尾几行在变，整张表不重建，读屏的浏览缓冲不被整个换掉
    let [caption, head, body] = [...table.children] as HTMLElement[]
    if (table.children.length !== 3 || !caption || !head || !body) {
      caption = doc.createElement('caption')
      head = doc.createElement('thead')
      body = doc.createElement('tbody')
      table.replaceChildren(caption, head, body)
    }
    if (caption.textContent !== api.tableCaption)
      caption.textContent = api.tableCaption
    syncTableRow(head.firstElementChild ?? head.appendChild(doc.createElement('tr')), api.table.columns.map(column => column.label), 'col')
    const rows = api.table.rows
    while (body.children.length > rows.length)
      body.lastElementChild!.remove()
    rows.forEach((row, i) => syncTableRow(body.children[i] ?? body.appendChild(doc.createElement('tr')), row.cells.map(cell => cell.text), 'row'))
  }
}
