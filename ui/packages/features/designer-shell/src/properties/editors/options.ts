/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 选项列表编辑器：库内 xh-field-array 的表格排布，一项一行，值、文字与禁用各一格；选项树也用这里的列、字段与改键的写法。

import type { JsonObject, JsonValue } from '@xihan-ui/core/json'
import type { PropertyEditorContext, PropertyOptionValueType } from '@xihan-ui/designer-kit/properties'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { isPlainObject, jsonEquals } from '@xihan-ui/core/json'
import { createAuthoredElement, setAttributes } from '@xihan-ui/web-components/authoring'
import { showsNumber } from './number'
import { controlOf, textOf } from './shared'

/** 字段数组上受控的行与表格排布。 */
interface FieldArrayControl extends HTMLElement {
  value?: unknown[]
  readonly items?: readonly { readonly key: string, readonly value: unknown }[]
  readonly updateComplete?: Promise<unknown>
  createItem?: () => unknown
  layout?: string
  reorderable?: boolean
  stickyActions?: boolean
  readOnly?: boolean
  columns?: readonly { readonly id: string, readonly label?: string, readonly width?: string | number, readonly minWidth?: string | number }[]
}

/** 字段数组一次增删换序的载荷。 */
type FieldArrayMutation
  = | { readonly type: 'insert', readonly index: number }
    | { readonly type: 'remove', readonly index: number }
    | { readonly type: 'move', readonly from: number, readonly to: number }
    | { readonly type: 'replace', readonly length: number }

/** 字段上受控的错误文案与校验态。 */
export interface FieldHost extends HTMLElement {
  errorText?: string
  invalid?: boolean
}

/** 选项表的三列，也是一项里这三格写的键。 */
const OPTION_COLUMNS = ['value', 'label', 'disabled'] as const

export type OptionColumn = (typeof OPTION_COLUMNS)[number]

/** 选项表的一行：每列一个字段，字段的控件是这一格的输入；不许禁用时没有禁用那一格。 */
interface OptionRow {
  readonly fields: Readonly<Partial<Record<OptionColumn, FieldHost>>>
  readonly controls: Readonly<Partial<Record<OptionColumn, ControlElement>>>
  /** 写上行 key 之后为 true。 */
  placed: boolean
}

/** 值与文字两列的最小宽：面板放不下时表格横向滚动，行号钉在起始侧、把手随行滚动。 */
export const OPTION_TEXT_MIN_WIDTH = '5rem'

/**
 * 一列的宽：文字与按文字写的值不窄过 OPTION_TEXT_MIN_WIDTH；数字、日期与日期时间的值不窄过字段的压缩底线，
 * 长一些的数、整个日期与时刻都放得下；禁用那一列按内容取宽，列头一行放得下。
 */
function optionColumnWidth(column: OptionColumn, valueType: PropertyOptionValueType): { width?: string, minWidth: string } {
  // 禁用那一列按内容取宽
  if (column === 'disabled')
    return { width: 'auto', minWidth: 'max-content' }
  // 数字、日期、日期时间的值格不窄过字段的压缩底线
  if (column === 'value' && valueType !== 'string' && valueType !== 'boolean')
    return { minWidth: 'var(--xh-control-min-w)' }
  return { minWidth: OPTION_TEXT_MIN_WIDTH }
}

/** 还不知道行 key 时格子内容的 slot：对不上任何格子，字段数组不把它当作者写的结构。 */
const PENDING_SLOT = 'designer-option-pending'

/** 选项里某个键的文字；不是对象、没有这个键时为空串。 */
export function optionText(item: JsonValue | undefined, key: 'value' | 'label'): string {
  return isPlainObject(item) ? textOf(item[key]) : ''
}

/** 改一项的一个键：value 清空、label 为空、disabled 为 false 时去掉这个键；这一项不是对象时换成只有这个键的对象。 */
export function withOptionKey(item: JsonValue | undefined, key: OptionColumn, value: string | number | boolean | undefined): JsonObject {
  const next: Record<string, JsonValue> = isPlainObject(item) ? { ...item } : {}
  // 清空的 value、空的 label、没勾的 disabled 都不写这个键
  if (value === undefined || (key === 'label' && value === '') || (key === 'disabled' && value === false))
    delete next[key]
  else
    next[key] = value
  return next
}

/** 布尔选项固定的两行：先 true 后 false，文字与禁用取值里同一个值的那一项。 */
function booleanOptions(value: JsonValue | undefined): JsonObject[] {
  const list = Array.isArray(value) ? value : []
  return [true, false].map(flag => (list.find(item => isPlainObject(item) && item.value === flag) as JsonObject | undefined) ?? { value: flag })
}

/** 问题落在一项的哪一格：值、文字、禁用三个键落在各自那一格（没有禁用那一列时落在值上），别的键与这一项本身落在值上。 */
function optionColumnOf(path: PropertyEditorContext['issues'][number]['path'], columns: readonly OptionColumn[]): OptionColumn {
  const key = path[1]
  return (key === 'label' || key === 'disabled') && columns.includes(key) ? key : 'value'
}

/**
 * 选项列表：库内 xh-field-array 的表格排布，一项一行，三格依次是值、文字与禁用（allowDisabled 为 false 时没有禁用这一列），
 * 行号、拖动、上移下移与删除把手、新增把手由它铺出。值格按 valueType 换控件：string 文本框，number 数字框（写回数值，清空即去掉 value），
 * date / datetime 日期框（到日 / 到分）；boolean 固定 true、false 两行，值格只读、显示「是 / 否」，不能增删换序，写回时两项都写、true 在前。
 * 每格是一个字段，控件以「列名 + 第几项」为名。值与文字边输入边写入、失焦封口；勾选禁用，以及增删与换序，各是一步。
 * 新增的一项只有空的 value（数字不带 value），新增后焦点落到它的值上。文字为空、不禁用时不写这两个键，别的键（tone、description）原样留着。
 * 里层的问题按路径标到格上：[i, "value"] 等落在那一格的字段上（aria-invalid 与错误文案由字段接到控件上），
 * 落在这一项别的键上或这一项本身的标在它的值上。多个对象取值不同时没有行，新增的一项整体写给这几个对象。
 */
export function optionsEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const optionsControl = controlOf<'options'>(initial)
  const columns: readonly OptionColumn[] = optionsControl.allowDisabled === false ? ['value', 'label'] : OPTION_COLUMNS
  const valueType = optionsControl.valueType ?? 'string'
  const fixed = valueType === 'boolean'
  /** 读到的值换成显示的各项：布尔固定两行，其余不是数组时没有行。 */
  const shownOf = (value: JsonValue | undefined): readonly JsonValue[] => (fixed ? booleanOptions(value) : Array.isArray(value) ? value : [])
  const array: FieldArrayControl = createAuthoredElement(doc, 'xh-field-array', { 'data-xh-part': 'control' })
  array.layout = 'table'
  // 布尔的两行不换序：拖动与上移下移把手收起
  array.reorderable = !fixed
  // 行尾把手随行一起横向滚动，只钉行号
  array.stickyActions = false
  array.createItem = () => ({})
  // 面板窄：格子用表格的紧凑内衬
  array.style.setProperty('--xh-field-array-cell-px', 'var(--xh-table-cell-px-sm)')
  array.style.setProperty('--xh-field-array-cell-py', 'var(--xh-table-cell-py-sm)')
  let context = initial
  /** 显示着的选项：最近一次读到或写出的值。 */
  let options: readonly JsonValue[] = []
  /** 一项一个令牌对象，交给字段数组作行数据：它按令牌跟踪行，换序时行内容跟着走。 */
  let tokens: object[] = []
  const rows = new Map<object, OptionRow>()
  /** 删掉的行已放进格子的内容：离场的替身克隆完、回到字段数组下面后再摘掉。 */
  const departing = new Set<HTMLElement>()
  // 字段数组每次增删子节点时，摘掉已回到它下面的离场格子
  new MutationObserver(() => {
    for (const node of departing) {
      // 还没回到字段数组下面（离场替身还在克隆）：留着等下一次变动
      if (node.parentElement !== array)
        continue
      node.remove()
      departing.delete(node)
    }
  }).observe(array, { childList: true })

  const write = (next: readonly JsonValue[]): void => {
    options = next
    context.setValue(next.length === 0 ? undefined : [...next])
  }
  // 按令牌找到是第几项，改它的一个键并写回；令牌已不在（行刚被删）就忽略
  const edit = (token: object, key: OptionColumn, value: string | number | boolean | undefined): void => {
    const index = tokens.indexOf(token)
    if (index >= 0)
      write(options.map((item, at) => (at === index ? withOptionKey(item, key, value) : item)))
  }

  /** 值格的控件：按值类型换，布尔是只读的文本框。 */
  const valueControl = (token: object): ControlElement => {
    // 数字值：数字框，写回数值
    if (valueType === 'number') {
      const control: ControlElement = createAuthoredElement(doc, 'xh-number-field', { slot: 'control', size: 'sm' })
      control.addEventListener('value-change', (event) => {
        event.stopPropagation()
        const { value, valueAsNumber } = (event as CustomEvent<{ value: string, valueAsNumber: number }>).detail
        control.value = value
        // 清空即去掉 value；输入到一半还算不出数时不写
        if (value.trim() === '')
          edit(token, 'value', undefined)
        else if (Number.isFinite(valueAsNumber))
          edit(token, 'value', valueAsNumber)
      })
      control.addEventListener('focusout', () => context.commit())
      return control
    }
    // 日期 / 日期时间值：日期框，写回 ISO 文本，清空即去掉 value
    if (valueType === 'date' || valueType === 'datetime') {
      const control: ControlElement = createAuthoredElement(doc, 'xh-date-field', { slot: 'control', size: 'sm', granularity: valueType === 'date' ? 'day' : 'minute' })
      control.addEventListener('value-change', (event) => {
        event.stopPropagation()
        const { value } = (event as ValueChange<string | null>).detail
        control.value = value
        edit(token, 'value', value ?? undefined)
      })
      control.addEventListener('focusout', () => context.commit())
      return control
    }
    const control: ControlElement = createAuthoredElement(doc, 'xh-text-field', { 'slot': 'control', 'size': 'sm', 'read-only': fixed })
    // 文字值：文本框，写回字符串；布尔值是只读的，不接输入事件
    if (!fixed) {
      control.addEventListener('value-change', (event) => {
        event.stopPropagation()
        const { value } = (event as ValueChange<string>).detail
        control.value = value
        edit(token, 'value', value)
      })
      control.addEventListener('focusout', () => context.commit())
    }
    return control
  }

  // 建一格：值格按值类型换控件，禁用列是勾选框，其余是文本框；格子先隐藏，对上字段数组的项后再显示
  const createCell = (token: object, column: OptionColumn): { field: FieldHost, control: ControlElement } => {
    const control: ControlElement = column === 'value' ? valueControl(token) : createAuthoredElement(doc, column === 'disabled' ? 'xh-checkbox' : 'xh-text-field', { slot: 'control', size: 'sm' })
    const field: FieldHost = createAuthoredElement(doc, 'xh-field', { slot: PENDING_SLOT, hidden: true }, [control])
    field.errorText = ''
    // 禁用勾选：写入后立即封口
    if (column === 'disabled') {
      control.addEventListener('checked-change', (event) => {
        event.stopPropagation()
        const { checked } = (event as CustomEvent<{ checked: boolean }>).detail
        control.checked = checked
        edit(token, column, checked)
        context.commit()
      })
    }
    else if (column === 'label') {
      control.addEventListener('value-change', (event) => {
        event.stopPropagation()
        const { value } = (event as ValueChange<string>).detail
        control.value = value
        edit(token, column, value)
      })
      control.addEventListener('focusout', () => context.commit())
    }
    array.append(field)
    return { field, control }
  }
  const createRow = (token: object): OptionRow => {
    const cells = columns.map(column => createCell(token, column))
    return {
      fields: Object.fromEntries(columns.map((column, index) => [column, cells[index]!.field])),
      controls: Object.fromEntries(columns.map((column, index) => [column, cells[index]!.control])),
      placed: false,
    }
  }

  /** 按令牌对上字段数组的 items，给还没写上 slot 的行写上；对不上时等它更新完再对一次。 */
  const place = (deferred: boolean): void => {
    const items = array.items ?? []
    // 令牌与字段数组里的项还没对上（它更新有延迟）
    if (items.length !== tokens.length || items.some((item, index) => item.value !== tokens[index])) {
      // 第一次对不上就等它更新完再来一次；再对不上就放弃，下次 reconcile 会重来
      if (!deferred)
        void array.updateComplete?.then(() => place(true))
      return
    }
    tokens.forEach((token, index) => {
      const row = rows.get(token)
      // 没有这行，或已经放好
      if (row === undefined || row.placed)
        return
      // 按「项 key + 列」写 slot，把格子放进字段数组对应的单元并显示
      for (const column of columns) {
        row.fields[column]!.setAttribute('slot', `item-cell:${items[index]!.key}:${column}`)
        row.fields[column]!.hidden = false
      }
      row.placed = true
    })
  }

  /** 按这一项与这一轮的上下文刷新一行：格里的值、控件的名字、只读，以及落在这一项的问题。 */
  const paint = (row: OptionRow, index: number): void => {
    const item = options[index]
    const t = context.translations
    const issues = context.issues.filter(issue => issue.path[0] === index)
    // 刷新这一行的每一格：名字、只读、落在这一格的问题
    for (const column of columns) {
      const control = row.controls[column]!
      setAttributes(control, { 'aria-label': t.optionCell(t.optionColumns[column], index + 1) })
      control.toggleAttribute('read-only', context.readonly || (fixed && column === 'value'))
      const message = issues.find(issue => optionColumnOf(issue.path, columns) === column)?.message
      const field = row.fields[column]!
      // 错误文案与无效状态变了才写
      if (field.errorText !== (message ?? ''))
        field.errorText = message ?? ''
      if (field.invalid !== (message !== undefined))
        field.invalid = message !== undefined
    }
    const checkbox = row.controls.disabled
    const checked = isPlainObject(item) && item.disabled === true
    // 勾选状态不同才写
    if (checkbox && checkbox.checked !== checked)
      checkbox.checked = checked
    const label = optionText(item, 'label')
    // 文字不同才写，避免打断正在输入
    if (row.controls.label!.value !== label)
      row.controls.label!.value = label
    const valueField = row.controls.value!
    const value = isPlainObject(item) ? item.value : undefined
    if (valueType === 'number') {
      // 框里的数与取值一致就不重写（哪怕写法不同，如 1.50），没有取值时框里为空
      if (!showsNumber(valueField, typeof value === 'number' ? value : undefined))
        valueField.value = typeof value === 'number' ? textOf(value) : ''
    }
    else if (valueType === 'date' || valueType === 'datetime') {
      const iso = typeof value === 'string' && value !== '' ? value : null
      // 日期与框里不同才写
      if (valueField.value !== iso)
        valueField.value = iso
    }
    else {
      const text = fixed ? (typeof value === 'boolean' ? t.optionBoolean[value ? 'true' : 'false'] : '') : optionText(item, 'value')
      // 文字与框里不同才写
      if (valueField.value !== text)
        valueField.value = text
    }
  }

  /** 按显示着的选项对行：令牌按位置截短或补齐，删掉的行连格子一起摘掉，新的行建好格子，再交给字段数组。 */
  const reconcile = (): void => {
    // 项数变了：令牌按位置截短，或补上新令牌
    if (tokens.length !== options.length)
      tokens = [...tokens.slice(0, options.length), ...Array.from({ length: Math.max(0, options.length - tokens.length) }, () => ({}))]
    const alive = new Set(tokens)
    // 令牌已不在的行：摘掉它的格子
    for (const [token, row] of rows) {
      if (alive.has(token))
        continue
      for (const field of Object.values(row.fields)) {
        // 行已放进字段数组且还连着文档：交给离场替身，观察器之后再摘；否则直接摘
        if (row.placed && array.isConnected)
          departing.add(field)
        else
          field.remove()
      }
      rows.delete(token)
    }
    tokens.forEach((token, index) => {
      let row = rows.get(token)
      // 新令牌：建行
      if (row === undefined) {
        row = createRow(token)
        rows.set(token, row)
      }
      paint(row, index)
    })
    // 令牌数组换了才交给字段数组
    if (array.value !== tokens)
      array.value = tokens
    place(false)
  }

  array.addEventListener('value-change', (event) => {
    // 只处理字段数组自己的变更，格子里控件冒上来的同名事件不算
    if (event.target !== array)
      return
    event.stopPropagation()
    const { value, mutation } = (event as CustomEvent<{ value: object[], mutation?: FieldArrayMutation }>).detail
    // 没有变更说明或只是整体替换：不是用户的增删换序，不处理
    if (mutation === undefined || mutation.type === 'replace')
      return
    const next = [...options]
    // 新增的一项：数字没有空值可写，不带 value；其余写空串，待填
    if (mutation.type === 'insert')
      next.splice(mutation.index, 0, valueType === 'number' ? {} : { value: '' })
    else if (mutation.type === 'remove')
      next.splice(mutation.index, 1)
    else
      next.splice(mutation.to, 0, ...next.splice(mutation.from, 1))
    // 令牌沿用字段数组给的新次序
    tokens = value
    write(next)
    reconcile()
    context.commit()
    // 新增的一项：行建好后把焦点放进它的值控件
    if (mutation.type === 'insert') {
      const row = rows.get(tokens[mutation.index]!)
      void array.updateComplete?.then(() => row?.controls.value!.querySelector<HTMLElement>('input, [role="spinbutton"]')?.focus())
    }
  })

  // 每轮刷新：列定义、只读、选项行
  const update = (next: FieldContext): void => {
    context = next
    const t = next.translations
    // 列标题（随语言变）与现有的不同才重建列定义
    if (array.columns === undefined || array.columns.some(column => column.label !== t.optionColumns[column.id as OptionColumn]))
      array.columns = columns.map(id => ({ id, label: t.optionColumns[id], ...optionColumnWidth(id, valueType) }))
    // 布尔的两行不能增删：新增与删除把手按只读铺成按不动
    array.readOnly = next.readonly || fixed
    const value = shownOf(next.mixed ? undefined : next.value)
    // 取值变了：重新对行；没变只刷新各行内容
    if (!jsonEquals(value, options)) {
      options = value
      reconcile()
      return
    }
    tokens.forEach((token, index) => paint(rows.get(token)!, index))
  }
  update(initial)
  return { element: array, update, nestedIssues: true }
}
