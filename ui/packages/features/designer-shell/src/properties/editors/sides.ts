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
    // 外面给的问题落在哪一边：标出对应的框（四边相同时统一标在「全部」框上）
    for (const issue of context.issues) {
      const side = issue.path[0]
      if (typeof side === 'string' && (PROPERTY_SIDES as readonly string[]).includes(side))
        marked.add(linked ? all : sides.get(side as PropertySide)!)
    }
    // 就地报错的框，或有外面的问题落在它上面：标无效
    for (const box of boxes)
      box.field.toggleAttribute('invalid', box === local || marked.has(box))
  }
  // 就地报错或清除：记下出错的框、重绘无效标记，并交给字段行显示文案
  const report = (box: NumberBox | undefined, message: string | undefined): void => {
    local = message === undefined ? undefined : box
    paint()
    context.setLocalError(message)
  }
  // 按「四边相同」开关摆放：开着只放「全部」一个框，关掉放上右下左四个框，并重绘无效标记
  const layout = (): void => {
    link.checked = linked
    element.toggleAttribute('data-linked', linked)
    placeChildren(fields, linked ? [all.field] : PROPERTY_SIDES.map(side => sides.get(side)!.field))
    paint()
  }
  // 把值铺进各个框：四边相同时「全部」框显示上边的数
  const fill = (value: JsonValue | undefined): void => {
    const numbers = sidesOf(value)
    all.field.value = linked ? textOf(numbers.top) : ''
    // 四个边框始终铺好，关掉开关时直接可用
    for (const side of PROPERTY_SIDES)
      sides.get(side)!.field.value = textOf(numbers[side])
  }
  all.field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value, valueAsNumber } = (event as CustomEvent<{ value: string, valueAsNumber: number }>).detail
    all.field.value = value
    // 清空：清掉就地错误，值设为没有
    if (value.trim() === '') {
      report(undefined, undefined)
      write(undefined)
      return
    }
    // 输入到一半还算不出数：先不处理
    if (!Number.isFinite(valueAsNumber))
      return
    const message = numberProblem(control, valueAsNumber, context)
    report(all, message)
    // 通过约束才写入，四边取同一个数
    if (message === undefined)
      write(uniform(valueAsNumber))
  })
  // 四个边框改动后汇总：全空即清除；有空边或违反约束就就地报错、不派发；否则写出四边的对象
  const writeSides = (): void => {
    const texts = PROPERTY_SIDES.map(side => String(sides.get(side)!.field.value ?? '').trim())
    // 四边都没填：清除这个值
    if (texts.every(text => text === '')) {
      report(undefined, undefined)
      write(undefined)
      return
    }
    const value: Record<string, number> = {}
    // 逐边校验：缺边或违反约束就报错并停下，不写入
    for (const [index, side] of PROPERTY_SIDES.entries()) {
      const box = sides.get(side)!
      // 这一边没填：报「四边要填完整」
      if (texts[index] === '') {
        report(box, context.translations.sidesIncomplete)
        return
      }
      const number = Number(texts[index])
      // 输入到一半还算不出数：先不处理
      if (!Number.isFinite(number))
        return
      const message = numberProblem(control, number, context)
      // 违反约束：报在这一边的框上
      if (message !== undefined) {
        report(box, message)
        return
      }
      value[side] = number
    }
    report(undefined, undefined)
    write(value)
  }
  // 四个边框各自的输入都汇到 writeSides
  for (const box of sides.values()) {
    box.field.addEventListener('value-change', (event) => {
      event.stopPropagation()
      box.field.value = (event as ValueChange<string>).detail.value
      writeSides()
    })
  }
  // 切换「四边相同」：打开时若四边不同就按上边统一并写入，再重铺各框与布局并封口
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
  // 每轮刷新：文案、单位、只读，以及取值变化时重铺各框
  const update = (next: FieldContext): void => {
    context = next
    const t = next.translations
    setText(linkText, t.sidesLinked)
    // 文案与现有的不同才写
    if (all.field.getAttribute('aria-label') !== t.sides.all)
      all.field.setAttribute('aria-label', t.sides.all)
    // 四个边的标题
    for (const side of PROPERTY_SIDES) {
      setText(labels.get(side)!, t.sides[side])
    }
    const unit = control.unit === undefined ? '' : next.unitLabel(control.unit)
    // 各框同步单位与只读
    for (const box of boxes) {
      box.setUnit(unit)
      box.field.toggleAttribute('read-only', next.readonly)
    }
    link.toggleAttribute('read-only', next.readonly)
    link.toggleAttribute('disabled', next.mixed)
    placeholder(all.field, next, undefined)
    const value = next.mixed ? undefined : next.value
    // 第一次，或对象里的值变了：才考虑重铺各框
    if (first || !jsonEquals(value, seen)) {
      const echo = !first && jsonEquals(value, written)
      first = false
      seen = value
      // 自己写出去的回声不动，免得改开关、重写文字；外部改的值才重算开关（四边相同则开）并重铺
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
