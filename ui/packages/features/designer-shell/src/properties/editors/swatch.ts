/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 颜色预设编辑器：库内 xh-color-swatch-picker，可另带填任意颜色的颜色框与「不设」开关，整组按一组控件排。

import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { createAuthoredElement, setAttributes } from '@xihan-ui/web-components/authoring'
import { controlOf, placeholder, PROPERTIES_SCOPE } from './shared'

/** 色板上受控的格子与选中的颜色串。 */
interface SwatchControl extends HTMLElement {
  value?: string
  swatches?: { value: string, label?: string }[]
}

/**
 * 颜色预设：库内 xh-color-swatch-picker 一格一项，格子画选项的 color，选中写入选项的 value；
 * custom 为 true 时下面另有一个颜色框，填任意颜色，取值不在选项里时显示在这里、色板不选中任何一格；
 * 给了 none 时色板前多一颗 xh-toggle，取值没写时按下，按下即不写值。整组按一组控件排。
 */
export function swatchEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const control = controlOf<'swatch'>(initial)
  const picker: SwatchControl = createAuthoredElement(doc, 'xh-color-swatch-picker', { size: 'sm' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' })])
  picker.swatches = control.options.map(option => ({ value: option.color, ...(option.label === undefined ? {} : { label: option.label }) }))
  const custom: ControlElement | undefined = control.custom
    ? createAuthoredElement(doc, 'xh-color-field', { size: 'sm' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [
          createAuthoredElement(doc, 'span', { 'data-xh-part': 'swatch' }),
          createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' }),
        ])]),
      ])
    : undefined
  const none: ControlElement & { pressed?: boolean } | undefined = control.none === undefined
    ? undefined
    : createAuthoredElement(doc, 'xh-toggle', { 'size': 'sm', 'variant': 'outline', 'data-scope': PROPERTIES_SCOPE, 'data-part': 'swatch-none' }, [
        createAuthoredElement(doc, 'button', { 'type': 'button', 'data-xh-part': 'root' }, [control.none]),
      ])
  const element = createAuthoredElement(doc, 'div', { 'data-scope': PROPERTIES_SCOPE, 'data-part': 'swatch' }, [...none ? [none] : [], picker, ...custom ? [custom] : []])
  let context = initial
  none?.addEventListener('pressed-change', (event) => {
    event.stopPropagation()
    // 只认按下：松开不是一种取值，按下的状态等选了色板或颜色框才换
    if (!(event as CustomEvent<{ pressed: boolean }>).detail.pressed) {
      none.pressed = true
      return
    }
    none.pressed = true
    picker.value = ''
    // 有颜色框时清空它，免得与「不写」并存
    if (custom)
      custom.value = ''
    context.setValue(undefined)
    context.commit()
  })
  picker.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string | null>).detail
    const option = control.options.find(item => item.color === value)
    // 点到的色不在选项里：忽略
    if (!option)
      return
    picker.value = option.color
    // 选了预设色：颜色框清空
    if (custom)
      custom.value = ''
    context.setValue(option.value)
    context.commit()
  })
  custom?.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const { value } = (event as ValueChange<string>).detail
    custom.value = value
    // 颜色框被清空：不算一种取值，不写入
    if (value === '')
      return
    picker.value = ''
    context.setValue(value)
    context.commit()
  })
  // 每轮刷新：色板选中格、「不写」钮与颜色框
  const update = (next: FieldContext): void => {
    context = next
    const label = next.descriptor.label
    setAttributes(picker, { 'aria-label': label })
    picker.toggleAttribute('read-only', next.readonly)
    const option = next.mixed ? undefined : control.options.find(item => item.value === next.value)
    const color = option?.color ?? ''
    // 色板选中格与取值对应的选项色不同才写
    if (picker.value !== color)
      picker.value = color
    // 「不写」钮：取值没写时按下，只读时禁用
    if (none) {
      none.pressed = !next.mixed && next.value === undefined
      none.toggleAttribute('disabled', next.readonly)
    }
    // 颜色框：取值不在选项里时显示在这里
    if (custom) {
      setAttributes(custom, { 'aria-label': next.translations.customColor })
      custom.toggleAttribute('read-only', next.readonly)
      placeholder(custom, next, '#rrggbb')
      const text = !next.mixed && !option && typeof next.value === 'string' ? next.value : ''
      // 文字与框里不同才写
      if (custom.value !== text)
        custom.value = text
    }
  }
  update(initial)
  return { element, update, group: true }
}
