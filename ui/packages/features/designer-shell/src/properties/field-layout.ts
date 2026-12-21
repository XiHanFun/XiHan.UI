/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 属性行怎么排：数字、开关、颜色这类短控件一行放两条，其余一行一条；标题缺省在控件左边，占满整宽才看得清的控件标题在上面。
// 行上写 data-span 与 data-layout，列宽与对齐由样式定。

import type { PropertyDescriptor } from '@xihan-ui/designer-kit/properties'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { PROPERTIES_SCOPE } from './editors/shared'

/** 一行属性的排法：span 占半行还是整行，layout 标题在控件左边（inline）还是上面（stacked）。 */
export interface FieldLayout {
  readonly span: 'half' | 'full'
  readonly layout: 'inline' | 'stacked'
}

/** 控件从哪里来：builtin 是内建编辑方式，control 是宿主编辑器给的单个控件，group 是宿主编辑器给的一组控件。 */
export type FieldSource = 'builtin' | 'control' | 'group'

/** 控件短、一行放得下两条的编辑方式。 */
const HALF_KINDS: ReadonlySet<string> = new Set(['number', 'boolean', 'color'])

/** 控件是一块编辑区、要占满整宽的编辑方式：标题放在上面。 */
const STACKED_KINDS: ReadonlySet<string> = new Set(['json', 'options', 'treeOptions', 'filter'])

/** 按描述与控件的来源定排法；描述写了 span 就以它为准。 */
export function fieldLayoutOf(descriptor: Pick<PropertyDescriptor<{ readonly kind: string }>, 'control' | 'span'>, source: FieldSource): FieldLayout {
  const { kind } = descriptor.control
  const multiline = (descriptor.control as { readonly multiline?: boolean }).multiline === true
  const stacked = source === 'group' || (source === 'builtin' && (STACKED_KINDS.has(kind) || multiline))
  return {
    span: descriptor.span ?? (source === 'builtin' && HALF_KINDS.has(kind) ? 'half' : 'full'),
    layout: stacked ? 'stacked' : 'inline',
  }
}

/** 一行属性的元素与它的排法。 */
export interface LaidOutRow {
  readonly element: HTMLElement
  readonly layout: FieldLayout
}

/** 把一组行的排法写到元素上：相邻两条半行的并成一行，落单的半行占满整行，不留半截空位。 */
export function layoutFieldRows(rows: readonly LaidOutRow[]): void {
  let paired = false
  // 逐行定宽：paired 为 true 表示上一条半行在等这一条
  for (const [index, { element, layout }] of rows.entries()) {
    const half: boolean = layout.span === 'half' && (paired || rows[index + 1]?.layout.span === 'half')
    paired = half && !paired
    const span = half ? 'half' : 'full'
    // 与现有的不同才写
    if (element.dataset.span !== span)
      element.dataset.span = span
    // 同上
    if (element.dataset.layout !== layout.layout)
      element.dataset.layout = layout.layout
  }
}

/** 建一块与属性面板同样列宽的字段区：复合编辑器把自己的几个字段放进去，短的两条并排。 */
export function createFieldGrid(doc: Document, rows: readonly LaidOutRow[]): HTMLElement {
  layoutFieldRows(rows)
  return createAuthoredElement(doc, 'div', { 'data-scope': PROPERTIES_SCOPE, 'data-part': 'field-grid' }, rows.map(row => row.element))
}
