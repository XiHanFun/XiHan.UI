/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// JSON 编辑器：多行文本框里写 JSON，写法不对时就地报错、不派发，框里保留输入。

import type { JsonValue } from '@xihan-ui/core/json'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { jsonEquals } from '@xihan-ui/core/json'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { placeholder } from './shared'

export function jsonEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const field: ControlElement = createAuthoredElement(doc, 'xh-text-field', { 'data-xh-part': 'control', 'size': 'sm', 'data-json': '' }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [createAuthoredElement(doc, 'textarea', { 'data-xh-part': 'input', 'spellcheck': 'false' })])]),
  ])
  field.autoSize = { minRows: 3, maxRows: 10 }
  const format = (value: JsonValue | undefined): string => value === undefined ? '' : JSON.stringify(value, null, 2)
  const parse = (text: string): { ok: true, value: JsonValue | undefined } | { ok: false } => {
    if (text.trim() === '')
      return { ok: true, value: undefined }
    try {
      return { ok: true, value: JSON.parse(text) as JsonValue }
    }
    catch {
      return { ok: false }
    }
  }
  let context = initial
  // 上一次从对象里读到的值：没变就保留框里的文字（哪怕还不是合法 JSON），变了才按新值重写
  let seen: JsonValue | undefined = initial.mixed ? undefined : initial.value
  field.value = format(seen)
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    field.value = value
    const parsed = parse(value)
    if (parsed.ok) {
      context.setLocalError(undefined)
      context.setValue(parsed.value)
    }
    else {
      context.setLocalError(context.translations.invalidJson)
    }
  })
  field.addEventListener('focusout', () => context.commit())
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, undefined)
    const value = next.mixed ? undefined : next.value
    if (!jsonEquals(value, seen)) {
      seen = value
      const shown = parse(typeof field.value === 'string' ? field.value : '')
      if (!shown.ok || !jsonEquals(shown.value, value)) {
        field.value = format(value)
        next.setLocalError(undefined)
      }
    }
  }
  update(initial)
  return { element: field, update }
}
