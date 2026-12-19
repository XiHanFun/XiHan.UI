/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 开关编辑器：库内 xh-switch，各对象取值不同时标上 data-mixed。

import type { ControlElement, FieldContext, FieldInstance } from './shared'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'

/** 开关编辑器：切换时把新值写进上下文并提交 */
export function booleanEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const field: ControlElement = createAuthoredElement(doc, 'xh-switch', { 'data-xh-part': 'control', 'size': 'sm' }, [
    createAuthoredElement(doc, 'button', { 'data-xh-part': 'root', 'type': 'button' }, [createAuthoredElement(doc, 'span', { 'data-xh-part': 'thumb' })]),
  ])
  let context = initial
  field.addEventListener('checked-change', (event) => {
    const { checked } = (event as CustomEvent<{ checked: boolean }>).detail
    field.checked = checked
    context.setValue(checked)
    context.commit()
  })
  // 刷新：记下最新上下文；多个对象取值不一致（mixed）时显示为关并标上 data-mixed
  const update = (next: FieldContext): void => {
    context = next
    const checked = !next.mixed && next.value === true
    // 勾选状态变了才写
    if (field.checked !== checked)
      field.checked = checked
    field.toggleAttribute('data-mixed', next.mixed)
  }
  update(initial)
  return { element: field, update }
}
