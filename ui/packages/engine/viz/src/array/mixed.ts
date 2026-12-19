/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 类型混杂的值：缺失判定、跨类型全序与身份编码，供排序、分组、去重与 in 匹配共用。

/** 字符串比较函数，返回负数、0 或正数；可直接传 `Intl.Collator` 的 `compare`。 */
export type StringCollator = (a: string, b: string) => number

/** 比较字符串时使用的排序规则；缺省按 UTF-16 码元。 */
export interface CollateOptions {
  readonly collate?: StringCollator
}

/**
 * 值是否缺失：null、undefined、NaN 与无效的 Date 是缺失值。
 * 空字符串、0 与 false 都不是缺失值。
 */
export function isMissing(value: unknown): boolean {
  // null 与 undefined 是缺失
  if (value === null || value === undefined)
    return true
  // 数值 NaN 也是缺失
  if (typeof value === 'number')
    return Number.isNaN(value)
  // 无效的 Date
  if (value instanceof Date)
    return Number.isNaN(value.getTime())
  return false
}

/** 类型的排序号：boolean 0、number 1、Date 2、string 3、其它 4。 */
function typeRank(value: unknown): number {
  // 按 typeof 分类，对象里只有 Date 单独成类
  switch (typeof value) {
    case 'boolean':
      return 0
    case 'number':
      return 1
    case 'string':
      return 3
    default:
      return value instanceof Date ? 2 : 4
  }
}

/** 取数的符号：-1、0、1。 */
function sign(n: number): -1 | 0 | 1 {
  return n < 0 ? -1 : n > 0 ? 1 : 0
}

/**
 * 比较两个值，返回 -1、0 或 1。
 * 缺失值大于一切非缺失值；不同类型按 boolean < number < Date < string < 其它排；
 * 同类型时数值按大小，Date 按时刻，字符串按 collate，布尔值 false < true，其它值相等。
 */
export function compareMixed(a: unknown, b: unknown, options: CollateOptions = {}): -1 | 0 | 1 {
  const am = isMissing(a)
  const bm = isMissing(b)
  // 有缺失值：缺失排在非缺失之后；两边都缺失视为相等
  if (am || bm)
    return am === bm ? 0 : am ? 1 : -1
  const ra = typeRank(a)
  const rb = typeRank(b)
  // 类型不同：按类型排序号定先后
  if (ra !== rb)
    return ra < rb ? -1 : 1
  // 同类型：按各自的规则比较
  switch (ra) {
    case 0:
      return a === b ? 0 : a ? 1 : -1
    case 1:
      return sign((a as number) - (b as number))
    case 2:
      return sign((a as Date).getTime() - (b as Date).getTime())
    case 3:
      // 配了 collate 就用它比字符串，否则按码元顺序
      if (options.collate)
        return sign(options.collate(a as string, b as string))
      return a === b ? 0 : (a as string) < (b as string) ? -1 : 1
    default:
      return 0
  }
}

/** 其它类型的值编码：bigint 加 n 后缀；其余尽量用 JSON，序列化失败（如循环引用）时退回 String。 */
function encodeOther(value: unknown): string {
  // bigint 不能 JSON 序列化，单独编码
  if (typeof value === 'bigint')
    return `#${value.toString()}n`
  // 序列化可能抛错
  try {
    return `?${JSON.stringify(value)}`
  }
  catch {
    return `?${String(value)}`
  }
}

/**
 * 值的身份编码：编码相同即视为同一个值。
 * 缺失值共用一个编码；-0 与 0 相同；Date 按时刻；字符串 '1' 与数值 1 不同。
 */
export function valueKey(value: unknown): string {
  // 缺失值共用一个编码
  if (isMissing(value))
    return '_'
  // 按类型加不同前缀，这样字符串 '1' 与数值 1 编码不同
  switch (typeof value) {
    case 'boolean':
      return value ? 'b1' : 'b0'
    case 'number':
      return `#${String(value)}`
    case 'string':
      return `$${value}`
    default:
      return value instanceof Date ? `@${value.getTime()}` : encodeOther(value)
  }
}

/** 一组身份编码合成的组合编码，次序不同即不同。 */
export function tupleKey(keys: readonly string[]): string {
  return JSON.stringify(keys)
}
