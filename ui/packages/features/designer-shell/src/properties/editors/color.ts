/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 颜色编辑器：库内 xh-color-field，不是必填时带清空钮。

import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { placeholder } from './shared'

/** 颜色编辑器：输入变化时写值并提交，清空时写入 undefined */
export function colorEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const box: HTMLElement[] = [createAuthoredElement(doc, 'span', { 'data-xh-part': 'swatch' }), createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' })]
  // 必填项没有清除钮
  if (!initial.descriptor.required)
    box.push(createAuthoredElement(doc, 'button', { 'data-xh-part': 'clear-trigger', 'type': 'button' }))
  const field: ControlElement = createAuthoredElement(doc, 'xh-color-field', { 'data-xh-part': 'control', 'size': 'sm' }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, box)]),
  ])
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    field.value = value
    context.setValue(value === '' ? undefined : value)
    context.commit()
  })
  // 刷新：记下最新上下文与占位文字；多个对象取值不一致（mixed）或不是字符串时显示为空
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, '#rrggbb')
    const value = !next.mixed && typeof next.value === 'string' ? next.value : ''
    // 值变了才写
    if (field.value !== value)
      field.value = value
  }
  update(initial)
  return { element: field, update }
}
