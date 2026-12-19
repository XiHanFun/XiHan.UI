/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 格式编辑器：库内 xh-format-input，种类限在描述的 kinds，不是必填时可选「不设格式」。

import type { JsonValue } from '@xihan-ui/core/json'
import type { FieldContext, FieldInstance, ValueChange } from './shared'
import { isPlainObject, jsonEquals } from '@xihan-ui/core/json'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { controlOf } from './shared'

/** 格式输入上受控的格式说明与选项。 */
interface FormatControl extends HTMLElement {
  value?: JsonValue | null
  kinds?: readonly string[]
  clearable?: boolean
  mixed?: boolean
}

/** 格式：库内 xh-format-input，种类限在描述的 kinds；不是必填时可选「不设格式」，选它即清除。多个对象取值不同时种类显示「多个值」。 */
export function formatEditor(initial: FieldContext): FieldInstance {
  const control = controlOf<'format'>(initial)
  const field: FormatControl = createAuthoredElement(initial.ownerDocument, 'xh-format-input', { 'data-xh-part': 'control', 'size': 'sm' })
  // 描述限定了可选的格式种类才下发
  if (control.kinds !== undefined)
    field.kinds = control.kinds
  field.clearable = initial.descriptor.required !== true
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<JsonValue | null>).detail
    field.value = value
    context.setValue(value ?? undefined)
  })
  field.addEventListener('focusout', () => context.commit())
  // 每轮刷新：同步「多个值」状态与格式值
  const update = (next: FieldContext): void => {
    context = next
    // 多个对象取值不同：控件显示种类为「多个值」
    if (field.mixed !== next.mixed)
      field.mixed = next.mixed
    const value = !next.mixed && isPlainObject(next.value) ? next.value : null
    // 取值与控件里的不同才写；对象取值不是格式对象时当作未设格式
    if (field.value === undefined || !jsonEquals(field.value, value))
      field.value = value
  }
  update(initial)
  return { element: field, update }
}
