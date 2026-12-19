/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表达式值：列表、记录与宿主数据的按需转换、深相等和文本化。
import { ExprDate } from './date'
import { compareNumbers, ExprNumber, numberFromJs, parseNumberText } from './decimal'
import { Fault } from './issues'

/** 表达式里的值。 */
export type ExprValue = null | boolean | string | ExprNumber | ExprDate | ExprList | ExprRecord

/** 值的类型名。 */
export type ExprValueType = 'null' | 'boolean' | 'number' | 'string' | 'date' | 'list' | 'record'

/** `toPlain` 的结果：只含 JSON 能表示的值。 */
export type PlainValue = null | boolean | number | string | PlainValue[] | { [key: string]: PlainValue }

/** 求值预算：按步计费、按层计深。 */
export interface Budget {
  charge: (steps: number) => Fault | undefined
  enter: () => Fault | undefined
  leave: () => void
}

const FORBIDDEN_NAMES: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype'])
const PLAIN_DEPTH_LIMIT = 64

/** 是否为禁止访问的成员名。 */
export function isForbiddenName(name: string): boolean {
  return FORBIDDEN_NAMES.has(name)
}

/** 读对象自有的数据属性：不存在、不可枚举或是访问器（getter / setter）都当作没有，从不触发 getter。 */
function readOwnData(source: object, key: string): { found: boolean, value: unknown } {
  const descriptor = Object.getOwnPropertyDescriptor(source, key)
  // 没有这个自有属性、不可枚举，或是访问器属性
  if (descriptor === undefined || !descriptor.enumerable || !('value' in descriptor))
    return { found: false, value: undefined }
  return { found: true, value: descriptor.value }
}

/** 列表的内部状态：宿主数组（或已转换的值数组）与元素是否已转换。 */
interface ListState {
  readonly items: readonly unknown[]
  readonly converted: boolean
}

const LIST_STATES = /* @__PURE__ */ new WeakMap<ExprList, ListState>()

/**
 * 只读列表。来自宿主的数组按需转换元素：只读自有、可枚举的数据属性，不触发 getter。
 * 越界读取得到 `null`。
 */
export class ExprList {
  private constructor(items: readonly unknown[], converted: boolean) {
    LIST_STATES.set(this, { items, converted })
    Object.freeze(this)
  }

  /** 由表达式值构造；元素不是表达式值时抛 `TypeError`。 */
  static of(items: readonly ExprValue[]): ExprList {
    // 逐个检查元素都是表达式值
    for (const item of items) {
      // 混进了不是表达式值的元素
      if (!isExprValue(item))
        throw new TypeError('ExprList.of 的元素必须是表达式值')
    }
    return createList(Object.freeze([...items]), true)
  }

  /** 元素个数。 */
  get length(): number {
    return LIST_STATES.get(this)!.items.length
  }

  /** 读第 `index` 个元素；越界得到 `null`，元素不可表示时抛 `TypeError`。 */
  at(index: number): ExprValue {
    const item = readItem(this, index)
    // 元素读不出来（宿主值不可表示）
    if (item instanceof Fault)
      throw new TypeError(`列表第 ${index} 个元素不是可表示的值`)
    return item
  }

  /** 转成表达式值数组。 */
  toArray(): ExprValue[] {
    return Array.from({ length: this.length }, (_, index) => this.at(index))
  }

  /** 按顺序逐个产出元素。 */
  * [Symbol.iterator](): IterableIterator<ExprValue> {
    for (let index = 0; index < this.length; index += 1)
      yield this.at(index)
  }
}

/** 新建列表：构造函数不对外，模块里经它新建，不经 static 块，类才能被摇掉。 */
function createList(items: readonly unknown[], converted: boolean): ExprList {
  return new (ExprList as unknown as new (items: readonly unknown[], converted: boolean) => ExprList)(items, converted)
}

/** 读列表元素：越界得到 `null`，宿主数组的元素按需转换。 */
function readItem(list: ExprList, index: number): ExprValue | Fault {
  const { items, converted } = LIST_STATES.get(list)!
  // 越界读取得到 `null`
  if (index < 0 || index >= items.length)
    return null
  // 已转换过的值数组直接取；宿主数组按需转换（只读自有数据属性）
  if (converted)
    return items[index] as ExprValue
  const { found, value } = readOwnData(items, String(index))
  return found ? fromHost(value) : null
}

/** 记录包着的宿主对象。 */
const RECORD_SOURCES = /* @__PURE__ */ new WeakMap<ExprRecord, object>()

/**
 * 只读记录，包着宿主的普通对象。只读自有、可枚举的数据属性：原型链、getter 与
 * `__proto__` / `constructor` / `prototype` 都读不到。
 */
export class ExprRecord {
  private constructor(source: object) {
    RECORD_SOURCES.set(this, source)
    Object.freeze(this)
  }

  /** 包装一个普通对象（原型是 `Object.prototype` 或 `null`）；其它对象抛 `TypeError`。 */
  static from(source: object): ExprRecord {
    // 只接受普通对象，数组与类实例不行
    if (!isPlainObject(source))
      throw new TypeError('ExprRecord.from 只接受普通对象')
    return new (ExprRecord as unknown as new (source: object) => ExprRecord)(source)
  }

  /** 是否有这个字段。 */
  has(key: string): boolean {
    return readField(this, key) !== undefined
  }

  /** 读字段；没有时得到 `null`，字段值不可表示时抛 `TypeError`。 */
  get(key: string): ExprValue {
    const value = readField(this, key)
    // 字段值不可表示
    if (value instanceof Fault)
      throw new TypeError(`字段 ${key} 不是可表示的值`)
    return value ?? null
  }

  /** 字段名，顺序与宿主对象的自有键顺序一致。 */
  keys(): string[] {
    return fieldKeys(this)
  }
}

/** 读记录字段：禁止访问的名字与不是自有数据属性的都当没有。 */
function readField(record: ExprRecord, key: string): ExprValue | Fault | undefined {
  // 禁止访问的名字当作没有这个字段
  if (isForbiddenName(key))
    return undefined
  const { found, value } = readOwnData(RECORD_SOURCES.get(record)!, key)
  return found ? fromHost(value) : undefined
}

/** 记录的字段名：宿主对象的自有可枚举数据属性，去掉禁止访问的名字。 */
function fieldKeys(record: ExprRecord): string[] {
  const source = RECORD_SOURCES.get(record)!
  return Object.keys(source).filter(key => !isForbiddenName(key) && readOwnData(source, key).found)
}

/** 原型是 `Object.prototype` 或 `null` 的对象；数组与类实例都不是。 */
export function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

/** 读列表元素，不可表示时返回故障。 */
export function listItem(list: ExprList, index: number): ExprValue | Fault {
  return readItem(list, index)
}

/** 读记录字段，没有时返回 `undefined`，不可表示时返回故障。 */
export function recordField(record: ExprRecord, key: string): ExprValue | Fault | undefined {
  return readField(record, key)
}

/** 由表达式值数组构造列表，不做校验。 */
export function listOf(items: ExprValue[]): ExprList {
  return createList(Object.freeze(items), true)
}

/** 把宿主值转换成表达式值；不可表示时返回故障。 */
export function fromHost(raw: unknown): ExprValue | Fault {
  // 空值与 undefined 都是 `null`
  if (raw === null || raw === undefined)
    return null
  // 按 JS 类型分派：布尔与字符串原样，数字与 bigint 转成十进制数，对象再细分
  switch (typeof raw) {
    case 'boolean':
    case 'string':
      return raw
    case 'number':
      return numberFromJs(raw)
    case 'bigint':
      return parseNumberText(raw.toString()) ?? new Fault('XH_EXPR_UNSUPPORTED_VALUE')
    case 'object':
      // 本来就是表达式值：原样返回
      if (raw instanceof ExprNumber || raw instanceof ExprDate || raw instanceof ExprList || raw instanceof ExprRecord)
        return raw
      // 数组：按需转换的列表，元素用到时才转
      if (Array.isArray(raw))
        return createList(raw, false)
      // 普通对象包成记录；日期、函数、类实例等不支持
      return isPlainObject(raw) ? ExprRecord.from(raw) : new Fault('XH_EXPR_UNSUPPORTED_VALUE')
    default:
      return new Fault('XH_EXPR_UNSUPPORTED_VALUE')
  }
}

/**
 * 把宿主值转换成表达式值：`undefined` 与 `null` 是 `null`，有限数字转成十进制数，
 * 数组与普通对象按需转换。`NaN`、`Infinity`、`Date`、函数、类实例等抛 `TypeError`。
 */
export function toExpressionValue(raw: unknown): ExprValue {
  const value = fromHost(raw)
  // 转换失败：把问题码作为异常信息抛出
  if (value instanceof Fault)
    throw new TypeError(value.code)
  return value
}

/** 判断一个值是不是表达式值。 */
export function isExprValue(value: unknown): value is ExprValue {
  return value === null
    || typeof value === 'boolean'
    || typeof value === 'string'
    || value instanceof ExprNumber
    || value instanceof ExprDate
    || value instanceof ExprList
    || value instanceof ExprRecord
}

/** 值的类型名。 */
export function typeOf(value: ExprValue): ExprValueType {
  // 按类型逐个判断，剩下的二选一：列表或记录
  if (value === null)
    return 'null'
  if (typeof value === 'boolean')
    return 'boolean'
  if (typeof value === 'string')
    return 'string'
  if (value instanceof ExprNumber)
    return 'number'
  if (value instanceof ExprDate)
    return 'date'
  return value instanceof ExprList ? 'list' : 'record'
}

/** 把表达式值递归转成普通 JS 值；`depth` 超过上限（含环）抛 `RangeError`。 */
function plainOf(value: ExprValue, depth: number): PlainValue {
  // 嵌套过深
  if (depth > PLAIN_DEPTH_LIMIT)
    throw new RangeError('toPlain 嵌套超过 64 层')
  // 空值、布尔、字符串原样
  if (value === null || typeof value === 'boolean' || typeof value === 'string')
    return value
  // 数字转成最接近的 JS 数字
  if (value instanceof ExprNumber)
    return value.toJs()
  // 日期转成规范文本
  if (value instanceof ExprDate)
    return value.toString()
  // 列表逐项转换
  if (value instanceof ExprList)
    return value.toArray().map(item => plainOf(item, depth + 1))
  // 记录逐字段转换
  const out: { [key: string]: PlainValue } = {}
  for (const key of value.keys())
    out[key] = plainOf(value.get(key), depth + 1)
  return out
}

/**
 * 转成 JSON 能表示的值：数字转成最接近的 JS 数字，日期转成规范文本，列表与记录深拷贝。
 * 嵌套超过 64 层（含环）抛 `RangeError`。
 */
export function toPlain(value: ExprValue): PlainValue {
  return plainOf(value, 0)
}

/** 标量的规范文本：`null` 是空串，布尔是 `true` / `false`；列表与记录返回类型不符故障。 */
export function toText(value: ExprValue): string | Fault {
  // 空值是空串
  if (value === null)
    return ''
  // 字符串原样
  if (typeof value === 'string')
    return value
  // 布尔写成 `true` / `false`
  if (typeof value === 'boolean')
    return value ? 'true' : 'false'
  // 数字与日期用规范文本；列表与记录没有文本形式
  if (value instanceof ExprNumber || value instanceof ExprDate)
    return value.toString()
  return new Fault('XH_EXPR_TYPE_MISMATCH', { actual: typeOf(value) })
}

/** 深相等：类型相同且值相同；列表逐项、记录按字段集合比较。按元素计步、按层计深。 */
export function valuesEqual(a: ExprValue, b: ExprValue, budget: Budget): boolean | Fault {
  // 同一个值（含相同的原始值）：相等
  if (a === b)
    return true
  // 有一边是空值或原始值（且不同一）：不相等
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object')
    return false
  // 数字按数值比较，`1.0` 与 `1` 相等
  if (a instanceof ExprNumber)
    return b instanceof ExprNumber && compareNumbers(a, b) === 0
  // 日期按时刻比较
  if (a instanceof ExprDate)
    return b instanceof ExprDate && a.epochMilliseconds === b.epochMilliseconds
  // 列表：长度一致才逐项比较
  if (a instanceof ExprList) {
    if (!(b instanceof ExprList) || a.length !== b.length)
      return false
    return compareChildren(budget, a.length, index => [listItem(a, index), listItem(b, index)])
  }
  // 剩下的只能是记录：对方也得是记录
  if (!(b instanceof ExprRecord))
    return false
  const keys = fieldKeys(a)
  const otherKeys = new Set(fieldKeys(b))
  // 字段名集合必须一致，再逐字段比较
  if (keys.length !== otherKeys.size || keys.some(key => !otherKeys.has(key)))
    return false
  return compareChildren(budget, keys.length, index => [readField(a, keys[index]!) ?? null, readField(b, keys[index]!) ?? null])
}

/** 逐个比较 `count` 对子项：每对计一步、整体计一层深；任何一对不等就停，返回 `false`，预算耗尽返回故障。 */
function compareChildren(budget: Budget, count: number, pick: (index: number) => [ExprValue | Fault, ExprValue | Fault]): boolean | Fault {
  const entered = budget.enter()
  // 嵌套深度超限
  if (entered)
    return entered
  // 无论成败离开时都要释放深度
  try {
    // 逐对比较
    for (let index = 0; index < count; index += 1) {
      const charged = budget.charge(1)
      // 步数用尽
      if (charged)
        return charged
      const [left, right] = pick(index)
      // 左子项读取失败
      if (left instanceof Fault)
        return left
      // 右子项读取失败
      if (right instanceof Fault)
        return right
      const equal = valuesEqual(left, right, budget)
      // 这一对不等（或比较出故障）：立即返回
      if (equal !== true)
        return equal
    }
    return true
  }
  finally {
    budget.leave()
  }
}
