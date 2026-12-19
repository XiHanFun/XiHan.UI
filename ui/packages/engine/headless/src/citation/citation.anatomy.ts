/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery } from '@xihan-ui/core'
import { createAnatomy } from '@xihan-ui/core'

export const citationAnatomy = createAnatomy('citation', [
  'root',
  'text',
  'trigger',
  'positioner',
  'preview',
  'preview-header',
  'preview-title',
  'preview-meta',
  'quote',
  'preview-link',
  'close-trigger',
  'prev-trigger',
  'next-trigger',
  'preview-index',
  'list',
  'source',
  'source-link',
  'source-index',
  'source-title',
  'source-meta',
])

export const citationSourceQuery: ItemQuery = { scope: citationAnatomy.name, part: 'source-link' }
const parts = citationAnatomy.build()

/** 来源行的文字：优先取标题部件，没有标题部件就取整行文字，去掉首尾空白。 */
export function citationSourceText(source: HTMLElement): string {
  return (source.querySelector<HTMLElement>(parts['source-title'].selector)?.textContent ?? source.textContent ?? '').trim()
}
