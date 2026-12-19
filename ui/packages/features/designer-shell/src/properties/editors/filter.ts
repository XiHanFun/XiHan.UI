/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 条件树编辑器：库内 xh-filter-builder，字段取描述或面板的字段树，新建的条件与组可以按前缀取树里没用过的 id。

import type { JsonValue } from '@xihan-ui/core/json'
import type { DataField } from '@xihan-ui/designer-kit'
import type { FilterField, FilterParameter } from '@xihan-ui/viz'
import type { FieldContext, FieldInstance, ValueChange } from './shared'
import { isPlainObject, jsonEquals } from '@xihan-ui/core/json'
import { createIdAllocator, listFilterFields } from '@xihan-ui/designer-kit'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { controlOf } from './shared'

/** 条件编辑器上受控的条件树与选项。 */
interface FilterControl extends HTMLElement {
  value?: JsonValue
  readonly currentValue?: JsonValue | null
  fields?: readonly FilterField[]
  parameters?: readonly FilterParameter[]
  maxDepth?: number
  createId?: (kind: 'condition' | 'group') => string
  translations?: { readonly empty?: string }
}

/** 空的条件树：没写取值或多个对象取值不同时显示它。 */
const EMPTY_FILTER: JsonValue = { logic: 'and', conditions: [] }

/** 条件树里已有的 id：新节点按前缀取未用的号。 */
function filterIds(node: JsonValue | null | undefined, out: string[] = []): string[] {
  // 不是对象的节点没有 id 可收
  if (!isPlainObject(node))
    return out
  // 收下这个节点的 id
  if (typeof node.id === 'string')
    out.push(node.id)
  // 有子条件就递归往下收
  if (Array.isArray(node.conditions)) {
    for (const child of node.conditions)
      filterIds(child, out)
  }
  return out
}

/** 条件编辑器的字段：描述写了 fields 就用它，没写时由面板的字段树按 listFilterFields 列出值字段。 */
export function filterFieldsOf(control: { readonly fields?: readonly FilterField[] }, panel: readonly DataField[] | undefined): readonly FilterField[] {
  return control.fields ?? (panel === undefined ? [] : listFilterFields(panel))
}

/**
 * 条件树：库内 xh-filter-builder，参数与嵌套层数取描述；一次增删改就是一步，写入即封口。
 * ids 为 true 时新建的条件与组按 c1、g1 这样取树里没用过的 id。多个对象取值不同时显示空树，空态写「多个值」，
 * 在上面加的条件整体写给这几个对象。
 */
export function filterEditor(initial: FieldContext): FieldInstance {
  const control = controlOf<'filter'>(initial)
  const field: FilterControl = createAuthoredElement(initial.ownerDocument, 'xh-filter-builder', { 'data-xh-part': 'control', 'size': 'sm' })
  // 描述里给了的参数、最大嵌套层数才交给条件树
  if (control.parameters !== undefined)
    field.parameters = control.parameters
  if (control.maxDepth !== undefined)
    field.maxDepth = control.maxDepth
  // ids 为 true：新建的条件与组按 c、g 前缀取树里没用过的 id
  if (control.ids === true)
    field.createId = kind => createIdAllocator(kind === 'condition' ? 'c' : 'g', filterIds(field.currentValue)).next()
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<JsonValue>).detail
    field.value = value
    context.setValue(value)
    context.commit()
  })
  let source: readonly DataField[] | undefined
  let fields: readonly FilterField[] | undefined
  // 每轮刷新：字段清单、多个值时的空态文案、条件树的值
  const update = (next: FieldContext): void => {
    context = next
    // 字段树没换时沿用上一份清单
    if (fields === undefined || (control.fields === undefined && next.dataFields !== source)) {
      source = next.dataFields
      fields = filterFieldsOf(control, source)
      field.fields = fields
    }
    const empty = next.mixed ? next.translations.mixed : undefined
    // 多个值时空树的空态写「多个值」，否则恢复缺省文案
    if (field.translations?.empty !== empty)
      field.translations = empty === undefined ? undefined : { empty }
    const value = !next.mixed && isPlainObject(next.value) ? next.value : EMPTY_FILTER
    // 取值与控件里的不同才写；对象取值不是条件树时显示空树
    if (field.value === undefined || !jsonEquals(field.value, value))
      field.value = value
  }
  update(initial)
  return { element: field, update }
}
