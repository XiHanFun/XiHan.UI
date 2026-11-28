/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 数字编辑器：库内 xh-number-field，带约束的上下限、步长与单位，就地校验；四边与选项表也用这里的数字框与校验。

import type { JsonValue } from '@xihan-ui/core/json'
import type { PropertyNumberConstraints } from '@xihan-ui/designer-kit/properties'
import type { ControlElement, FieldContext, FieldInstance } from './shared'
import { jsonEquals } from '@xihan-ui/core/json'
import { createAuthoredElement, setText } from '@xihan-ui/web-components/authoring'
import { controlOf, placeholder, textOf } from './shared'

/** 一个数字框：库内 xh-number-field，带约束的上下限与步长，单位放在 suffix；给了 label 时它是框上方的标题。 */
export interface NumberBox {
  readonly field: ControlElement
  readonly input: HTMLElement
  /** 换单位文案，空串时撤掉 suffix。 */
  readonly setUnit: (unit: string) => void
}

export function numberBox(doc: Document, constraints: PropertyNumberConstraints, part: string | undefined, label?: HTMLElement): NumberBox {
  const input = createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' })
  const increment = createAuthoredElement(doc, 'button', { 'data-xh-part': 'increment-trigger', 'type': 'button' })
  const suffix = createAuthoredElement(doc, 'span', { 'data-xh-part': 'suffix' })
  const box = createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [
    createAuthoredElement(doc, 'button', { 'data-xh-part': 'decrement-trigger', 'type': 'button' }),
    input,
    increment,
  ])
  const field: ControlElement = createAuthoredElement(doc, 'xh-number-field', {
    'data-xh-part': part,
    'size': 'sm',
    'min': constraints.min,
    'max': constraints.max,
    'step': constraints.step ?? (constraints.integer ? 1 : undefined),
  }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, label ? [label, box] : [box])])
  const setUnit = (unit: string): void => {
    if (unit === '') {
      suffix.remove()
      return
    }
    setText(suffix, unit)
    if (suffix.parentElement !== box)
      box.insertBefore(suffix, increment)
  }
  return { field, input, setUnit }
}

/** 数字违反的约束，依次看整数、开区间下限、下限与上限；合法时为 undefined。 */
export function numberProblem(constraints: PropertyNumberConstraints, value: number, context: FieldContext): string | undefined {
  const t = context.translations
  const unit = constraints.unit === undefined ? '' : context.unitLabel(constraints.unit)
  const bound = (limit: number): string => (unit === '' ? String(limit) : `${limit} ${unit}`)
  if (constraints.integer && !Number.isInteger(value))
    return t.notInteger
  if (constraints.exclusiveMin !== undefined && value <= constraints.exclusiveMin)
    return t.notAboveMinimum(bound(constraints.exclusiveMin))
  if (constraints.min !== undefined && value < constraints.min)
    return t.belowMinimum(bound(constraints.min))
  if (constraints.max !== undefined && value > constraints.max)
    return t.aboveMaximum(bound(constraints.max))
  return undefined
}

/** 框里的文字与这个值一致：没有值时框里为空，有值时框里的数等于它。 */
export function showsNumber(field: ControlElement, value: JsonValue | undefined): boolean {
  const shown = typeof field.value === 'string' ? field.value.trim() : ''
  return value === undefined ? shown === '' : shown !== '' && Number(shown) === value
}

export function numberEditor(initial: FieldContext): FieldInstance {
  const control = controlOf<'number'>(initial)
  const { field, setUnit } = numberBox(initial.ownerDocument, control, 'control')
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value, valueAsNumber } = (event as CustomEvent<{ value: string, valueAsNumber: number }>).detail
    field.value = value
    if (value.trim() === '') {
      context.setLocalError(undefined)
      context.setValue(undefined)
      return
    }
    if (!Number.isFinite(valueAsNumber))
      return
    const message = numberProblem(control, valueAsNumber, context)
    context.setLocalError(message)
    if (message === undefined)
      context.setValue(valueAsNumber)
  })
  field.addEventListener('focusout', () => context.commit())
  // 上一次从对象里读到的值：没变就保留框里的文字（哪怕违反约束），变了才按新值重写
  let seen: JsonValue | undefined
  let first = true
  const update = (next: FieldContext): void => {
    context = next
    setUnit(control.unit === undefined ? '' : next.unitLabel(control.unit))
    placeholder(field, next, undefined)
    const target = next.mixed ? undefined : next.value
    if (!first && jsonEquals(target, seen))
      return
    first = false
    seen = target
    if (!showsNumber(field, target)) {
      field.value = textOf(target)
      next.setLocalError(undefined)
    }
  }
  update(initial)
  return { element: field, update }
}
