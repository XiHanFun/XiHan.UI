/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 文字编辑器：库内 xh-text-field（可以多行）；描述写了 secret 时换成不显示明文的 xh-password-input。

import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { controlOf, placeholder, textOf } from './shared'

/** 文本：库内 xh-text-field（多行时是 textarea），清空即去掉这个值；密钥类改用密码框。 */
export function textEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const control = controlOf<'text'>(initial)
  // 密钥类文字用密码框
  if (control.secret)
    return secretEditor(initial)
  const input = createAuthoredElement(doc, control.multiline ? 'textarea' : 'input', { 'data-xh-part': 'input' })
  const field: ControlElement = createAuthoredElement(doc, 'xh-text-field', { 'data-xh-part': 'control', 'size': 'sm' }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [input])]),
  ])
  // 多行时随内容自增高，限制在 2 到 6 行
  if (control.multiline)
    field.autoSize = { minRows: 2, maxRows: 6 }
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    field.value = value
    context.setValue(value === '' ? undefined : value)
  })
  field.addEventListener('focusout', () => context.commit())
  // 每轮刷新：占位与文字
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, control.placeholder)
    const value = next.mixed ? '' : textOf(next.value)
    // 文字与控件里的不同才写
    if (field.value !== value)
      field.value = value
  }
  update(initial)
  return { element: field, update }
}

/** 密钥这类文字：库内 xh-password-input，缺省不显示明文，浏览器不代填也不记住。 */
function secretEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const control = controlOf<'text'>(initial)
  const field: ControlElement = createAuthoredElement(doc, 'xh-password-input', { 'data-xh-part': 'control', 'size': 'sm', 'auto-complete': 'off' }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }),
  ])
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    field.value = value
    context.setValue(value === '' ? undefined : value)
  })
  field.addEventListener('focusout', () => context.commit())
  // 每轮刷新：占位与文字
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, control.placeholder)
    const value = next.mixed ? '' : textOf(next.value)
    // 文字与控件里的不同才写
    if (field.value !== value)
      field.value = value
  }
  update(initial)
  return { element: field, update }
}
