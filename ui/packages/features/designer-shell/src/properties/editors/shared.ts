/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 内建编辑器共用的：属性面板的 data-scope，编辑器拿到的上下文与交回的实例，库内字段元素上受控的值，以及取编辑方式、转文字与写占位的小工具。

import type { JsonValue } from '@xihan-ui/core/json'
import type { DataField } from '@xihan-ui/designer-kit'
import type { PropertyControl, PropertyDescriptor, PropertyEditorContext, PropertyOption } from '@xihan-ui/designer-kit/properties'
import type { DesignerPropertiesTranslations } from '../../translations'

/** 属性面板生成的部件都带这个 data-scope，样式只认它。 */
export const PROPERTIES_SCOPE = 'designer-properties'

/** 内建编辑器在通用上下文之外拿到的东西。 */
export interface FieldContext extends PropertyEditorContext<PropertyDescriptor<{ readonly kind: string }>, unknown> {
  readonly ownerDocument: Document
  /** 各对象取值不同。 */
  readonly mixed: boolean
  /** 面板的文案：取值不同时的占位、编辑框自己发现的错误。 */
  readonly translations: DesignerPropertiesTranslations
  readonly optionLabel: (option: PropertyOption) => string
  readonly unitLabel: (unit: string) => string
  /** select 的 appearance 为 auto、单选且选项不超过它时改用切换按钮组；0 不用。 */
  readonly toggleLimit: number
  /** 面板给的字段树：dataField 的描述没写 fields 时用它；两处都没有时 dataField 是输入路径的文本框。 */
  readonly dataFields: readonly DataField[] | undefined
  /** 报告编辑框自己发现的错误（如文字不是 JSON），undefined 表示没有。 */
  readonly setLocalError: (message: string | undefined) => void
}

/**
 * 内建编辑器实例：element 是放进字段的 control 部件；group 为 true 时它是一组控件，整行按组排、不进字段。
 * nestedIssues 为 true 时编辑器自己把里层的问题标到子项上，行下不重复。
 */
export interface FieldInstance {
  readonly element: HTMLElement
  readonly update: (context: FieldContext) => void
  readonly group?: boolean
  readonly nestedIssues?: boolean
}

/** 库内字段元素上受控的值。 */
export interface ControlElement extends HTMLElement {
  value?: unknown
  checked?: boolean
  autoSize?: unknown
}

export type ValueChange<T> = CustomEvent<{ value: T }>

/** 取描述里的编辑方式，按种类收窄类型。 */
export function controlOf<K extends PropertyControl['kind']>(context: FieldContext): Extract<PropertyControl, { kind: K }> {
  return context.descriptor.control as Extract<PropertyControl, { kind: K }>
}

/** 值换成框里的文字：没有值是空串，字符串原样，其余转成 JSON 文本。 */
export function textOf(value: JsonValue | undefined): string {
  if (value === undefined || value === null)
    return ''
  return typeof value === 'string' ? value : JSON.stringify(value)
}

/** 取值不同时把占位换成「多个值」，否则用编辑方式自己的占位。 */
export function placeholder(field: HTMLElement, context: FieldContext, own: string | undefined): void {
  const text = context.mixed ? context.translations.mixed : own
  // 没有占位文字：撤掉属性；有且与现有不同才写
  if (text === undefined)
    field.removeAttribute('placeholder')
  else if (field.getAttribute('placeholder') !== text)
    field.setAttribute('placeholder', text)
}
