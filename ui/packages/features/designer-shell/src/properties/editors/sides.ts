/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 四边编辑器：「四边相同」开关加一个数字框，关掉时换成上、右、下、左四个，整组按一组控件排。

import type { JsonValue } from '@xihan-ui/core/json'
import type { PropertySide } from '@xihan-ui/designer-kit/properties'
import type { NumberBox } from './number'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { isPlainObject, jsonEquals } from '@xihan-ui/core/json'
import { PROPERTY_SIDES } from '@xihan-ui/designer-kit/properties'
import { createAuthoredElement, setText } from '@xihan-ui/web-components/authoring'
import { placeChildren } from '../../internal/dom'
import { numberBox, numberProblem } from './number'
import { controlOf, placeholder, PROPERTIES_SCOPE, textOf } from './shared'

/** 取值里四边各自的数字，不是数字的边为 undefined。 */
function sidesOf(value: JsonValue | undefined): Readonly<Record<PropertySide, number | undefined>> {
  const sides = isPlainObject(value) ? value : {}
  return Object.fromEntries(PROPERTY_SIDES.map(side => [side, typeof sides[side] === 'number' ? sides[side] : undefined])) as Record<PropertySide, number | undefined>
}

/**
 * 四边：「四边相同」开关加一个数字框，关掉时换成上、右、下、左四个，各自带标题；四边都按描述的数值约束校验，
 * 有边没填或违反约束时就地报错、不派发。取值不同时开关禁用，只能四边一起改。
 */
export function sidesEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const control = controlOf<'sides'>(initial)
  const linkText = createAuthoredElement(doc, 'span', { 'data-xh-part': 'text' })
  const link: ControlElement = createAuthoredElement(doc, 'xh-switch', { size: 'sm' }, [
    createAuthoredElement(doc, 'label', { 'data-xh-part': 'label' }, [
      createAuthoredElement(doc, 'button', { 'data-xh-part': 'root', 'type': 'button' }, [createAuthoredElement(doc, 'span', { 'data-xh-part': 'thumb' })]),
      linkText,
    ]),
  ])
  const all = numberBox(doc, control, undefined)
  const labels = new Map<PropertySide, HTMLElement>()
  const sides = new Map<PropertySide, NumberBox>(PROPERTY_SIDES.map((side) => {
    const label = createAuthoredElement(doc, 'label', { 'data-xh-part': 'label' })
    labels.set(side, label)
    return [side, numberBox(doc, control, undefined, label)]
  }))
  const boxes = [all, ...sides.values()]
  const fields = createAuthoredElement(doc, 'div', { 'data-scope': PROPERTIES_SCOPE, 'data-part': 'sides-fields' })
  const element = createAuthoredElement(doc, 'div', { 'data-scope': PROPERTIES_SCOPE, 'data-part': 'sides' }, [link, fields])
  let context = initial
  let linked = true
  // 自己最近一次写出的值：对象里的值等于它时是自己写入的回声，不改开关、不重写框里的文字
  let written: JsonValue | undefined
  let seen: JsonValue | undefined
  let first = true
  const write = (value: JsonValue | undefined): void => {
    written = value
    context.setValue(value)
  }
  const uniform = (value: number): JsonValue => Object.fromEntries(PROPERTY_SIDES.map(side => [side, value]))
  // 自己就地发现错误的那个框
  let local: NumberBox | undefined
  // 标出无效的框：就地发现错误的那个，加上外面的问题落在的那一边（四边相同时是那一个框）
  const paint = (): void => {
    const marked = new Set<NumberBox>()
    for (const issue of context.issues) {
      const side = issue.path[0]
      if (typeof side === 'string' && (PROPERTY_SIDES as readonly string[]).includes(side))
        marked.add(linked ? all : sides.get(side as PropertySide)!)
    }
    for (const box of boxes)
      box.field.toggleAttribute('invalid', box === local || marked.has(box))
  }
  const report = (box: NumberBox | undefined, message: string | undefined): void => {
    local = message === undefined ? undefined : box
    paint()
    context.setLocalError(message)
  }
  const layout = (): void => {
    link.checked = linked
    element.toggleAttribute('data-linked', linked)
    placeChildren(fields, linked ? [all.field] : PROPERTY_SIDES.map(side => sides.get(side)!.field))
    paint()
  }
  const fill = (value: JsonValue | undefined): void => {
    const numbers = sidesOf(value)
    all.field.value = linked ? textOf(numbers.top) : ''
    for (const side of PROPERTY_SIDES)
      sides.get(side)!.field.value = textOf(numbers[side])
  }
  all.field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value, valueAsNumber } = (event as CustomEvent<{ value: string, valueAsNumber: number }>).detail
    all.field.value = value
    if (value.trim() === '') {
      report(undefined, undefined)
      write(undefined)
      return
    }
    if (!Number.isFinite(valueAsNumber))
      return
    const message = numberProblem(control, valueAsNumber, context)
    report(all, message)
    if (message === undefined)
      write(uniform(valueAsNumber))
  })
  const writeSides = (): void => {
    const texts = PROPERTY_SIDES.map(side => String(sides.get(side)!.field.value ?? '').trim())
    if (texts.every(text => text === '')) {
      report(undefined, undefined)
      write(undefined)
      return
    }
    const value: Record<string, number> = {}
    for (const [index, side] of PROPERTY_SIDES.entries()) {
      const box = sides.get(side)!
      if (texts[index] === '') {
        report(box, context.translations.sidesIncomplete)
        return
      }
      const number = Number(texts[index])
      if (!Number.isFinite(number))
        return
      const message = numberProblem(control, number, context)
      if (message !== undefined) {
        report(box, message)
        return
      }
      value[side] = number
    }
    report(undefined, undefined)
    write(value)
  }
  for (const box of sides.values()) {
    box.field.addEventListener('value-change', (event) => {
      event.stopPropagation()
      box.field.value = (event as ValueChange<string>).detail.value
      writeSides()
    })
  }
  link.addEventListener('checked-change', (event) => {
    linked = (event as CustomEvent<{ checked: boolean }>).detail.checked
    report(undefined, undefined)
    let value = context.value
    const numbers = sidesOf(value)
    // 打开开关时四边不同就按上边统一
    if (linked && numbers.top !== undefined && PROPERTY_SIDES.some(side => numbers[side] !== numbers.top)) {
      value = uniform(numbers.top)
      write(value)
    }
    fill(value)
    layout()
    context.commit()
  })
  element.addEventListener('focusout', () => context.commit())
  const update = (next: FieldContext): void => {
    context = next
    const t = next.translations
    setText(linkText, t.sidesLinked)
    if (all.field.getAttribute('aria-label') !== t.sides.all)
      all.field.setAttribute('aria-label', t.sides.all)
    for (const side of PROPERTY_SIDES) {
      setText(labels.get(side)!, t.sides[side])
    }
    const unit = control.unit === undefined ? '' : next.unitLabel(control.unit)
    for (const box of boxes) {
      box.setUnit(unit)
      box.field.toggleAttribute('read-only', next.readonly)
    }
    link.toggleAttribute('read-only', next.readonly)
    link.toggleAttribute('disabled', next.mixed)
    placeholder(all.field, next, undefined)
    const value = next.mixed ? undefined : next.value
    if (first || !jsonEquals(value, seen)) {
      const echo = !first && jsonEquals(value, written)
      first = false
      seen = value
      if (!echo) {
        const numbers = sidesOf(value)
        linked = next.mixed || PROPERTY_SIDES.every(side => numbers[side] === numbers.top)
        fill(value)
        report(undefined, undefined)
      }
    }
    layout()
  }
  update(initial)
  return { element, update, group: true }
}
