/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 选择编辑器：库内 xh-select 下拉，或选项少时的 xh-toggle-group 切换按钮组；字段元素的 value 用选项的下标串。

import type { JsonValue } from '@xihan-ui/core/json'
import type { PropertyControl, PropertyOption } from '@xihan-ui/designer-kit/properties'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { controlOf, placeholder } from './shared'

/** 取值在 options 里的下标（字段元素的 value 用下标串）；对不上的值略过。 */
function optionKeys(control: Extract<PropertyControl, { kind: 'select' }>, value: JsonValue | undefined): string[] {
  const values = control.multiple ? (Array.isArray(value) ? value : []) : value === undefined ? [] : [value]
  return values.flatMap((item) => {
    const index = control.options.findIndex(option => option.value === item)
    return index < 0 ? [] : [String(index)]
  })
}

/** appearance 为 toggle 时用切换按钮组，dropdown 时用下拉；auto 时单选且选项不超过 toggleLimit 才用切换按钮组。 */
export function selectEditor(initial: FieldContext): FieldInstance {
  const control = controlOf<'select'>(initial)
  const appearance = control.appearance ?? 'auto'
  // 切换按钮组：描述指定 toggle，或 auto 且单选、选项数不超过 toggleLimit
  if (appearance === 'toggle' || (appearance === 'auto' && !control.multiple && initial.toggleLimit > 0 && control.options.length <= initial.toggleLimit))
    return toggleEditor(initial)
  const doc = initial.ownerDocument
  const options: readonly PropertyOption[] = control.options
  const box: HTMLElement[] = [createAuthoredElement(doc, 'button', { 'data-xh-part': 'trigger', 'type': 'button' }, [
    createAuthoredElement(doc, 'span', { 'data-xh-part': 'value-text' }),
    createAuthoredElement(doc, 'span', { 'data-xh-part': 'indicator' }),
  ])]
  // 必填的没有清除钮
  if (!initial.descriptor.required)
    box.push(createAuthoredElement(doc, 'button', { 'data-xh-part': 'clear-trigger', 'type': 'button' }))
  const texts = options.map(() => createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-text' }))
  const items = options.map((_, index) => createAuthoredElement(doc, 'div', { 'data-xh-part': 'item', 'value': String(index) }, [
    texts[index]!,
    createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-indicator' }),
  ]))
  const field: ControlElement = createAuthoredElement(doc, 'xh-select', { 'data-xh-part': 'control', 'size': 'sm', 'multiple': control.multiple === true }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, box),
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'list' }, items)])]),
    ]),
  ])
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const keys = (event as ValueChange<string[]>).detail.value
    field.value = keys
    const values = keys.map(key => options[Number(key)]!.value)
    context.setValue(control.multiple ? (values.length === 0 ? undefined : values) : values[0])
    context.commit()
  })
  // 每轮刷新：选项文字与选中的下标
  const update = (next: FieldContext): void => {
    context = next
    options.forEach((option, index) => {
      const text = next.optionLabel(option)
      // 文字不同才写
      if (texts[index]!.textContent !== text)
        texts[index]!.textContent = text
    })
    placeholder(field, next, undefined)
    const keys = next.mixed ? [] : optionKeys(control, next.value)
    const current = Array.isArray(field.value) ? field.value as string[] : []
    // 选中的下标与控件里的不同才写
    if (current.length !== keys.length || current.some((key, index) => key !== keys[index]))
      field.value = keys
  }
  update(initial)
  return { element: field, update }
}

/** 切换按钮组形式的选择：一个选项一颗钮，单选或多选；控件的值是选项下标串。 */
function toggleEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const control = controlOf<'select'>(initial)
  const options: readonly PropertyOption[] = control.options
  const multiple = control.multiple === true
  const items = options.map((_, index) => createAuthoredElement(doc, 'button', { 'data-xh-part': 'item', 'type': 'button', 'value': String(index) }))
  const field: ControlElement = createAuthoredElement(doc, 'xh-toggle-group', { 'data-xh-part': 'control', 'size': 'sm', 'multiple': multiple }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, items),
  ])
  /** 单选时字段元素的 value 是一个下标串，没选时为空数组；多选时是下标串数组。 */
  const shown = (keys: readonly string[]): string | readonly string[] => (multiple ? keys : keys[0] ?? [])
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as CustomEvent<{ value: string | string[] | null }>).detail
    const keys = Array.isArray(value) ? value : value === null ? [] : [value]
    field.value = shown(keys)
    const values = keys.map(key => options[Number(key)]!.value)
    context.setValue(multiple ? (values.length === 0 ? undefined : values) : values[0])
    context.commit()
  })
  // 每轮刷新：选项文字与选中的下标
  const update = (next: FieldContext): void => {
    context = next
    options.forEach((option, index) => {
      const text = next.optionLabel(option)
      // 文字不同才写
      if (items[index]!.textContent !== text)
        items[index]!.textContent = text
    })
    const target = shown(next.mixed ? [] : optionKeys(control, next.value))
    // 选中的下标与控件里的不同才写
    if (JSON.stringify(field.value ?? []) !== JSON.stringify(target))
      field.value = target
  }
  update(initial)
  return { element: field, update }
}
