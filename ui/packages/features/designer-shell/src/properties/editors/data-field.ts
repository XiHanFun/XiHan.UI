/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 绑定字段编辑器：有字段树时是可搜索的树选择，没有时是直接写字段路径的文本框。

import type { JsonValue } from '@xihan-ui/core/json'
import type { DataField, DataFieldKind } from '@xihan-ui/designer-kit'
import type { PropertyControl } from '@xihan-ui/designer-kit/properties'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { formatJsonPath, isJsonPathText, jsonEquals } from '@xihan-ui/core/json'
import { listDataFields } from '@xihan-ui/designer-kit'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { controlOf, placeholder, textOf } from './shared'

/** 树选择上受控的数据、值与展开集合。 */
interface TreeSelectControl extends ControlElement {
  collection?: TreeSelectItem[]
  expandedValue?: string[]
}

/** 树选择的一个节点。 */
interface TreeSelectItem {
  value: string
  label: string
  description?: string
  disabled?: boolean
  children?: TreeSelectItem[]
}

/**
 * 字段树换成树选择的节点：按 listDataFields 列出起点之下的字段，kinds 里的种类可选；
 * 不可选的 object 留作禁用的分支，没有可选后代的字段不列。branches 收集所有分支的值。
 */
function dataFieldItems(fields: readonly DataField[], control: Extract<PropertyControl, { kind: 'dataField' }>, branches: string[]): TreeSelectItem[] {
  interface Draft {
    readonly item: TreeSelectItem
    readonly selectable: boolean
    readonly children: Draft[]
  }
  const kinds: readonly DataFieldKind[] | undefined = control.kinds
  const drafts = new Map<string, Draft>()
  const roots: Draft[] = []
  // 字段按先序列出：父字段总排在子字段前，挂到父草稿时它已登记
  for (const entry of listDataFields(fields, control.base === undefined ? {} : { base: control.base })) {
    const label = entry.field.label ?? entry.field.name
    const draft: Draft = {
      item: { value: entry.text, label, ...(label === entry.text ? {} : { description: entry.text }) },
      selectable: kinds === undefined || kinds.includes(entry.field.kind),
      children: [],
    }
    drafts.set(entry.text, draft)
    const parent = entry.path.length > 1 ? drafts.get(formatJsonPath(entry.path.slice(0, -1))) : undefined
    // 有父字段就挂到它下面，否则是起点之下的第一层
    if (parent)
      parent.children.push(draft)
    else
      roots.push(draft)
  }
  const build = (level: readonly Draft[]): TreeSelectItem[] => level.flatMap((draft) => {
    const children = build(draft.children)
    // 自己不可选、下面也没有可选后代：整枝不列
    if (!draft.selectable && children.length === 0)
      return []
    // 下面有可列的字段：登记成分支，供展开状态记忆用
    if (children.length > 0)
      branches.push(draft.item.value)
    return [{ ...draft.item, ...(draft.selectable ? {} : { disabled: true }), ...(children.length > 0 ? { children } : {}) }]
  })
  return build(roots)
}

/** 绑定字段的字段树：描述里写了 fields 就用它，没写时用面板给的；都没有时为 undefined。 */
export function dataFieldsOf(control: { readonly kind: string, readonly fields?: readonly DataField[] }, panel: readonly DataField[] | undefined): readonly DataField[] | undefined {
  return control.fields ?? panel
}

/** 绑定字段：有字段树时是可搜索的树选择，分支起初都展开；没有时是输入路径的文本框。 */
export function dataFieldEditor(initial: FieldContext): FieldInstance {
  const control = controlOf<'dataField'>(initial)
  // 没有字段树可用：退成输入路径的文本框
  if (dataFieldsOf(control, initial.dataFields) === undefined)
    return dataPathEditor(initial)
  const field: TreeSelectControl = createAuthoredElement(initial.ownerDocument, 'xh-tree-select', {
    'data-xh-part': 'control',
    'size': 'sm',
    'searchable': true,
    'clearable': initial.descriptor.required !== true,
  })
  let context = initial
  let fields: readonly DataField[] | undefined
  let branches: string[] = []
  const collapsed = new Set<string>()
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const [value] = (event as ValueChange<string[]>).detail.value
    field.value = value === undefined ? [] : [value]
    context.setValue(value)
    context.commit()
  })
  field.addEventListener('expanded-value-change', (event) => {
    event.stopPropagation()
    const open = (event as ValueChange<string[]>).detail.value
    field.expandedValue = open
    // 展开集合里没有的分支记为用户收起过的，有的移出收起集；字段树重建后按它还原
    for (const branch of branches) {
      if (open.includes(branch))
        collapsed.delete(branch)
      else
        collapsed.add(branch)
    }
  })
  // 每轮刷新：字段树换了才重建树节点并还原展开，再同步占位与选中值
  const update = (next: FieldContext): void => {
    context = next
    const source = dataFieldsOf(control, next.dataFields)
    // 字段树换了（引用不同）才重建，沿用用户收起过的分支
    if (source !== fields) {
      fields = source
      branches = []
      field.collection = dataFieldItems(fields ?? [], control, branches)
      field.expandedValue = branches.filter(branch => !collapsed.has(branch))
    }
    placeholder(field, next, undefined)
    const value = !next.mixed && typeof next.value === 'string' && next.value !== '' ? [next.value] : []
    // 起初就写 value，树选择从一开始就是受控的
    const current = Array.isArray(field.value) ? field.value as string[] : undefined
    // 选中值与控件里的不同才写
    if (current === undefined || current.length !== value.length || current[0] !== value[0])
      field.value = value
  }
  update(initial)
  return { element: field, update }
}

/** 没有字段树时的绑定字段：文本框里直接写字段路径，写法不对时就地报错、不派发，框里保留输入。 */
function dataPathEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const field: ControlElement = createAuthoredElement(doc, 'xh-text-field', { 'data-xh-part': 'control', 'size': 'sm' }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [createAuthoredElement(doc, 'input', { 'data-xh-part': 'input', 'spellcheck': 'false' })]),
    ]),
  ])
  let context = initial
  // 上一次从对象里读到的值：没变就保留框里的文字（哪怕写法不对），变了才按新值重写
  let seen: JsonValue | undefined = initial.mixed ? undefined : initial.value
  field.value = textOf(seen)
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    field.value = value
    const text = value.trim()
    // 路径写法不对：就地报错、不写入对象，框里保留输入
    if (text !== '' && !isJsonPathText(text)) {
      context.setLocalError(context.translations.invalidDataField)
      return
    }
    context.setLocalError(undefined)
    context.setValue(text === '' ? undefined : text)
  })
  field.addEventListener('focusout', () => context.commit())
  // 每轮刷新：对象里的值没变就保留框里的文字，变了才按新值重写
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, undefined)
    const value = next.mixed ? undefined : next.value
    // 对象里的值与上次一致：保留框里正在输入的文字（哪怕写法不对）
    if (jsonEquals(value, seen))
      return
    seen = value
    const shown = typeof field.value === 'string' ? field.value.trim() : ''
    // 框里的文字与新值不一致才重写，并清掉就地错误
    if (shown !== textOf(value)) {
      field.value = textOf(value)
      next.setLocalError(undefined)
    }
  }
  update(initial)
  return { element: field, update }
}
