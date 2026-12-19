/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery } from '@xihan-ui/core'
import { createAnatomy } from '@xihan-ui/core'

export const gridListAnatomy = createAnatomy('grid-list', [
  'root',
  'label',
  'row',
  'row-selection-indicator',
  'row-content',
  'row-text',
  'row-description',
  'row-actions',
  'row-action',
  'empty',
  'loading',
])

const parts = gridListAnatomy.build()
export const gridListRowQuery: ItemQuery = { scope: gridListAnatomy.name, part: 'row' }
/** 列表动效认的条目：行。 */
export const GRID_LIST_ROW_SELECTOR = parts.row.selector

/** 行的文字：优先取 row-text 部件的文字，没有就取整行文字，去掉首尾空白（供连打检索用）。 */
export function gridListRowText(row: HTMLElement): string {
  return (row.querySelector<HTMLElement>(parts['row-text'].selector)?.textContent ?? row.textContent ?? '').trim()
}
