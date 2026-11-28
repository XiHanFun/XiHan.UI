/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 属性面板的内建编辑器：每种内建编辑方式用库内元素。多数是一个字段元素，放在 <xh-field> 里作为它的 control 部件，
// 标签、说明、错误、必填、只读与无效由字段接到控件真正可聚焦的部件上；四边（sides）是一组控件，整行按组排。
// 各编辑方式一种一个文件，放在 editors/ 下；这里按编辑方式登记。

import type { PropertyControl } from '@xihan-ui/designer-kit/properties'
import type { FieldContext, FieldInstance } from './editors/shared'
import { booleanEditor } from './editors/boolean'
import { colorEditor } from './editors/color'
import { dataFieldEditor } from './editors/data-field'
import { filterEditor } from './editors/filter'
import { formatEditor } from './editors/format'
import { jsonEditor } from './editors/json'
import { numberEditor } from './editors/number'
import { optionsEditor } from './editors/options'
import { selectEditor } from './editors/select'
import { sidesEditor } from './editors/sides'
import { swatchEditor } from './editors/swatch'
import { tagsEditor } from './editors/tags'
import { textEditor } from './editors/text'
import { treeOptionsEditor } from './editors/tree-options'

type FieldEditor = (context: FieldContext) => FieldInstance

const EDITORS: Readonly<Record<PropertyControl['kind'], FieldEditor>> = {
  text: textEditor,
  number: numberEditor,
  boolean: booleanEditor,
  select: selectEditor,
  tags: tagsEditor,
  color: colorEditor,
  json: jsonEditor,
  dataField: dataFieldEditor,
  sides: sidesEditor,
  format: formatEditor,
  filter: filterEditor,
  swatch: swatchEditor,
  options: optionsEditor,
  treeOptions: treeOptionsEditor,
}

/** 按编辑方式取内建编辑器；不是内建种类时为 undefined。 */
export function builtinEditor(kind: string): FieldEditor | undefined {
  return Object.hasOwn(EDITORS, kind) ? EDITORS[kind as PropertyControl['kind']] : undefined
}
