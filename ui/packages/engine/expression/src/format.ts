/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 值的格式化：数字、百分比、日期与人民币大写，数字一律按十进制精确舍入。

import type { RoundingMode } from './decimal'
import { ExprDate, formatDate } from './date'
import { ExprNumber, multiply, numberFromInteger, parseNumberText, roundToPlaces } from './decimal'
import { Fault } from './issues'

/** 舍入方式：四舍五入（缺省）、四舍六入五成双、向下、向上、截断。 */
export type FormatRounding = 'half-up' | 'half-even' | 'floor' | 'ceil' | 'down'

/**
 * 数字格式：
 * - `decimals`：固定小数位，不足补 0；
 * - 或 `minDecimals` / `maxDecimals`：舍入到最多 `maxDecimals` 位，再去掉末尾的 0，至少保留 `minDecimals` 位；
 * - 都不给时按规范文本输出、不舍入。
 */
export interface NumberFormatSpec {
  readonly kind: 'number'
  readonly decimals?: number
  readonly minDecimals?: number
  readonly maxDecimals?: number
  /** 是否每三位加千分位，缺省不加。 */
  readonly grouping?: boolean
  readonly rounding?: FormatRounding
}

/** 百分比：先乘 100，再按数字格式输出并接上 `%`。 */
export interface PercentFormatSpec extends Omit<NumberFormatSpec, 'kind'> {
  readonly kind: 'percent'
}

/** 日期：按模式输出，占位符见 `FORMAT_DATE`。 */
export interface DateFormatSpec {
  readonly kind: 'date'
  readonly pattern: string
}

/** 人民币大写：舍入到分，用「元」不用「圆」，整数金额以「整」结尾。 */
export interface RmbUpperFormatSpec {
  readonly kind: 'rmb-upper'
  readonly rounding?: FormatRounding
}

/**
 * 数字字形，只接受整数：
 * - `roman-upper` / `roman-lower`：罗马数字，1 至 3999；
 * - `cn-lower` / `cn-upper`：中文小写（一、十、百）与大写（壹、拾、佰）数字，绝对值小于一亿亿，负数前加「负」。
 */
export interface NumeralFormatSpec {
  readonly kind: 'numeral'
  readonly style: NumeralStyle
}

/** 数字字形的样式。 */
export type NumeralStyle = 'roman-upper' | 'roman-lower' | 'cn-lower' | 'cn-upper'

/** 格式说明。 */
export type FormatSpec = NumberFormatSpec | PercentFormatSpec | DateFormatSpec | RmbUpperFormatSpec | NumeralFormatSpec

/** 格式化选项。 */
export interface FormatOptions {
  /** 区域：只决定小数点与千分位符号，数字始终是 ASCII 数字；缺省用 `.` 与 `,`。 */
  readonly locale?: string
  /** 时区：`UTC`、`±HH:mm` 或 IANA 名称，只作用于带偏移的日期文本、JS 数字（毫秒时间戳）与 `Date`。 */
  readonly timeZone?: string
}

/**
 * 值格式化器：签名与 {@link formatValue} 相同。设计器把格式化作为注入项时用它声明类型，宿主直接传 `formatValue`；
 * 格式说明或值不合法时抛 `TypeError`，message 是问题码。
 */
export type ValueFormatter = (value: unknown, spec: FormatSpec, options: FormatOptions) => string

/** 全部格式种类。 */
export const FORMAT_KINDS: readonly FormatSpec['kind'][] = /* @__PURE__ */ Object.freeze(['number', 'percent', 'date', 'rmb-upper', 'numeral'] as const)

/** 全部舍入方式，第一个是缺省。 */
export const FORMAT_ROUNDINGS: readonly FormatRounding[] = /* @__PURE__ */ Object.freeze(['half-up', 'half-even', 'floor', 'ceil', 'down'] as const)

/** 小数位数（`decimals`、`minDecimals`、`maxDecimals`）的上限，下限是 0。 */
export const FORMAT_DECIMALS_LIMIT = 34

/** 全部数字字形样式。 */
export const NUMERAL_STYLES: readonly NumeralStyle[] = /* @__PURE__ */ Object.freeze(['roman-upper', 'roman-lower', 'cn-lower', 'cn-upper'] as const)

const ROUNDINGS: ReadonlySet<string> = /* @__PURE__ */ new Set(FORMAT_ROUNDINGS)
const UPPER_DIGITS = '零壹贰叁肆伍陆柒捌玖'
const UPPER_UNITS = ['', '拾', '佰', '仟']
const LOWER_DIGITS = '零一二三四五六七八九'
const LOWER_UNITS = ['', '十', '百', '千']
const UPPER_SECTIONS = ['', '万', '亿', '万亿']
const NUMERALS: ReadonlySet<string> = /* @__PURE__ */ new Set(NUMERAL_STYLES)
const ROMAN: readonly (readonly [number, string])[] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
const ROMAN_LIMIT = 3999
const UPPER_LIMIT = /* @__PURE__ */ ExprNumber.parse('1e16')!
const HUNDRED = /* @__PURE__ */ numberFromInteger(100)
const OFFSET_ZONE = /^([+-])(\d{2}):?(\d{2})$/
const INSTANT_TEXT = /(?:Z|[+-]\d{2}:?\d{2})$/

/** 格式说明不合法：抛 `TypeError`，message 是问题码。 */
function invalidSpec(): never {
  throw new TypeError('XH_EXPR_FORMAT_INVALID_SPEC')
}

/** 待格式化的值不合法：抛 `TypeError`，message 是问题码。 */
function invalidValue(): never {
  throw new TypeError('XH_EXPR_FORMAT_INVALID_VALUE')
}

/** 读小数位选项：没给得 `undefined`，给了必须是 0 到上限的整数，否则按格式说明不合法抛错。 */
function decimalsOption(value: unknown): number | undefined {
  // 没给这个选项
  if (value === undefined)
    return undefined
  return Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= FORMAT_DECIMALS_LIMIT ? value as number : invalidSpec()
}

/** 读舍入方式选项：没给用缺省的四舍五入，给了必须是已知方式，否则抛错。 */
function roundingOption(value: unknown): RoundingMode {
  // 没给：缺省四舍五入
  if (value === undefined)
    return 'half-up'
  return typeof value === 'string' && ROUNDINGS.has(value) ? value as RoundingMode : invalidSpec()
}

/** 把待格式化的值转成十进制数：接受十进制数、JS 数字、bigint 与数字文本，其余按值不合法抛错。 */
function toNumber(value: unknown): ExprNumber {
  // 本来就是十进制数
  if (value instanceof ExprNumber)
    return value
  // JS 数字：非有限数无法转换
  if (typeof value === 'number')
    return ExprNumber.fromJs(value) ?? invalidValue()
  // bigint 与字符串：按十进制文本解析，解析不了或超范围都算值不合法
  if (typeof value === 'bigint' || typeof value === 'string') {
    const parsed = parseNumberText(String(value))
    return parsed instanceof ExprNumber ? parsed : invalidValue()
  }
  return invalidValue()
}

/** 按指定位数和方式舍入，失败（超出范围）按值不合法抛错。 */
function rounded(value: ExprNumber, places: number, mode: RoundingMode): ExprNumber {
  const result = roundToPlaces(value, places, mode)
  return result instanceof Fault ? invalidValue() : result
}

/** 取区域对应的小数点与千分位符号；没给区域用 `.` 与 `,`，区域不合法按格式说明不合法抛错。 */
function separators(locale: string | undefined): { decimal: string, group: string } {
  // 没给区域：用缺省符号
  if (locale === undefined)
    return { decimal: '.', group: ',' }
  let parts: Intl.NumberFormatPart[]
  // 让 Intl 按区域排一个带小数与千分位的数，从中取出两个符号
  try {
    parts = new Intl.NumberFormat(locale, { useGrouping: true }).formatToParts(12345.6)
  }
  catch {
    return invalidSpec()
  }
  return {
    decimal: parts.find(part => part.type === 'decimal')?.value ?? '.',
    group: parts.find(part => part.type === 'group')?.value ?? ',',
  }
}

/** 把整数位数字串从右往左每三位插一个分隔符。 */
function groupDigits(digits: string, group: string): string {
  let out = ''
  // 距末尾的位数是 3 的倍数且不在开头：此处插分隔符
  for (let index = 0; index < digits.length; index += 1) {
    if (index > 0 && (digits.length - index) % 3 === 0)
      out += group
    out += digits[index]
  }
  return out
}

/** 把数字按数字格式输出：先校验选项，再舍入、补零、加千分位。 */
function formatNumberText(value: ExprNumber, spec: Omit<NumberFormatSpec, 'kind'>, locale: string | undefined): string {
  const decimals = decimalsOption(spec.decimals)
  const minDecimals = decimalsOption(spec.minDecimals)
  const maxDecimals = decimalsOption(spec.maxDecimals)
  const mode = roundingOption(spec.rounding)
  // 千分位开关必须是布尔
  if (spec.grouping !== undefined && typeof spec.grouping !== 'boolean')
    invalidSpec()
  // 固定小数位与最小 / 最大小数位互斥
  if (decimals !== undefined && (minDecimals !== undefined || maxDecimals !== undefined))
    invalidSpec()
  // 最小小数位不能大于最大小数位
  if (minDecimals !== undefined && maxDecimals !== undefined && minDecimals > maxDecimals)
    invalidSpec()
  // 舍入到固定位数或最大位数；两者都没给就不舍入
  const places = decimals ?? maxDecimals
  const result = places === undefined ? value : rounded(value, places, mode)
  const text = result.toString()
  const negative = text.startsWith('-')
  const [integerPart = '0', fractionPart = ''] = (negative ? text.slice(1) : text).split('.')
  // 补零到固定位数或最小位数
  const pad = decimals ?? minDecimals ?? 0
  const fraction = fractionPart.padEnd(pad, '0')
  const { decimal, group } = separators(locale)
  const integer = spec.grouping === true ? groupDigits(integerPart, group) : integerPart
  return `${negative ? '-' : ''}${integer}${fraction === '' ? '' : decimal + fraction}`
}

/** 把一节（0–9999）转成中文：按千百十个逐位输出，数字之间夹着零时补一个「零」，末尾的零不输出。 */
function sectionText(section: number, numerals: string, units: readonly string[]): string {
  const digits = String(section).padStart(4, '0')
  let out = ''
  let zero = false
  // 从千位到个位逐位处理
  for (let index = 0; index < 4; index += 1) {
    const digit = Number(digits[index])
    // 这一位是零：先记「刚遇零」，只有前面已有输出才需要补零
    if (digit === 0) {
      zero = out !== ''
      continue
    }
    // 前面有零而当前位非零：补一个「零」再写这位
    if (zero)
      out += numerals[0]
    zero = false
    out += numerals[digit]! + units[3 - index]!
  }
  return out
}

/** 把整数串转成中文数字：每四位一节，高位到低位输出，节后接万、亿等节单位。 */
function integerChinese(integer: string, numerals: string, units: readonly string[]): string {
  const sections: number[] = []
  // 从低位往高位每四位切一节，放到数组开头，保持高位在前
  for (let end = integer.length; end > 0; end -= 4)
    sections.unshift(Number(integer.slice(Math.max(0, end - 4), end)))
  let out = ''
  let gap = false
  sections.forEach((section, position) => {
    const unit = UPPER_SECTIONS[sections.length - 1 - position]!
    // 整节为零：只记「有空档」，不输出
    if (section === 0) {
      gap = out !== ''
      return
    }
    // 已有输出且（中间隔了零节，或本节不足千位）：补一个「零」，如「一万零五」
    if (out !== '' && (gap || section < 1000))
      out += numerals[0]
    gap = false
    out += sectionText(section, numerals, units) + unit
  })
  return out
}

/** 要求值是整数，不是整数按值不合法抛错。 */
function wholeNumber(value: ExprNumber): string {
  return value.isInteger ? value.toString() : invalidValue()
}

/** 转成罗马数字，仅支持 1–3999 的整数；超出范围抛 `XH_EXPR_FORMAT_OUT_OF_RANGE`。 */
function roman(value: ExprNumber, lower: boolean): string {
  const text = wholeNumber(value)
  // 非正数或超过 3999
  if (value.sign <= 0 || text.length > 4 || Number(text) > ROMAN_LIMIT)
    throw new TypeError('XH_EXPR_FORMAT_OUT_OF_RANGE')
  let rest = Number(text)
  let out = ''
  // 按面值从大到小贪心拼写
  for (const [amount, symbol] of ROMAN) {
    while (rest >= amount) {
      out += symbol
      rest -= amount
    }
  }
  return lower ? out.toLowerCase() : out
}

/** 转成中文数字，绝对值须小于一亿亿，负数前加「负」。 */
function chineseNumeral(value: ExprNumber, upper: boolean): string {
  const text = wholeNumber(value)
  const negative = value.sign < 0
  const digits = negative ? text.slice(1) : text
  // 绝对值达到上限：越界
  if (ExprNumber.parse(digits)!.compare(UPPER_LIMIT) >= 0)
    throw new TypeError('XH_EXPR_FORMAT_OUT_OF_RANGE')
  // 零直接输出「零」
  if (digits === '0')
    return '零'
  let out = upper ? integerChinese(digits, UPPER_DIGITS, UPPER_UNITS) : integerChinese(digits, LOWER_DIGITS, LOWER_UNITS)
  // 中文小写的 10–19 读作「十几」，省掉开头的「一」（「一十二」→「十二」）
  if (!upper && out.startsWith('一十'))
    out = out.slice(1)
  return negative ? `负${out}` : out
}

/** 按数字字形样式输出：先校验样式，再分派到罗马数字或中文数字。 */
function numeral(value: ExprNumber, spec: NumeralFormatSpec): string {
  // 样式不是已知字符串
  if (typeof spec.style !== 'string' || !NUMERALS.has(spec.style))
    invalidSpec()
  // 按样式分派
  switch (spec.style) {
    case 'roman-upper':
      return roman(value, false)
    case 'roman-lower':
      return roman(value, true)
    case 'cn-lower':
      return chineseNumeral(value, false)
    case 'cn-upper':
      return chineseNumeral(value, true)
  }
}

/** 人民币大写：舍入到分，整数部分接「元」，再接角、分；没有角分时以「整」结尾。 */
function rmbUpper(value: ExprNumber, spec: RmbUpperFormatSpec): string {
  const amount = rounded(value, 2, roundingOption(spec.rounding))
  const negative = amount.sign < 0
  const text = negative ? amount.toString().slice(1) : amount.toString()
  // 绝对值达到上限：越界
  if (ExprNumber.parse(text)!.compare(UPPER_LIMIT) >= 0)
    throw new TypeError('XH_EXPR_FORMAT_OUT_OF_RANGE')
  const [integerPart = '0', fractionPart = ''] = text.split('.')
  const jiao = Number(fractionPart[0] ?? '0')
  const fen = Number(fractionPart[1] ?? '0')
  const hasInteger = integerPart !== '0'
  let out = hasInteger ? `${integerChinese(integerPart, UPPER_DIGITS, UPPER_UNITS)}元` : ''
  // 角分都为 0：有整数部分以「整」收尾，否则是「零元整」
  if (jiao === 0 && fen === 0)
    out = hasInteger ? `${out}整` : '零元整'
  // 只有分没有角：整数部分非零时补一个「零」（「壹元零伍分」）
  else if (jiao === 0)
    out += `${hasInteger ? '零' : ''}${UPPER_DIGITS[fen]}分`
  // 有角：写角，分不为 0 再写分
  else
    out += `${UPPER_DIGITS[jiao]}角${fen === 0 ? '' : `${UPPER_DIGITS[fen]}分`}`
  // 负数前加「负」，「零元整」不加
  return negative && out !== '零元整' ? `负${out}` : out
}

/** 把毫秒时间戳换算成指定时区的墙钟时间：固定偏移直接加减，IANA 时区名交给 `Intl` 拆分；时区名不合法按格式说明不合法抛错。 */
function zoneParts(epochMilliseconds: number, timeZone: string | undefined): ExprDate {
  const offset = timeZone === undefined || timeZone === 'UTC' ? 0 : fixedOffset(timeZone)
  // 是固定偏移（缺省与 `UTC` 偏移为 0）：直接平移时间戳
  if (offset !== null)
    return ExprDate.fromEpochMilliseconds(epochMilliseconds + offset) ?? invalidValue()
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    }).formatToParts(new Date(epochMilliseconds))
  }
  catch {
    return invalidSpec()
  }
  const read = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find(part => part.type === type)?.value)
  // 毫秒部分自己算，`Intl` 拆出的各部分不含毫秒
  const millisecond = ((epochMilliseconds % 1000) + 1000) % 1000
  return ExprDate.fromParts(read('year'), read('month'), read('day'), read('hour'), read('minute'), read('second'), millisecond) ?? invalidValue()
}

/** 解析 `±HH:mm` 形式的时区为偏移毫秒；不是这种形式返回 `null`（交给 IANA 名称处理）。 */
function fixedOffset(timeZone: string): number | null {
  const match = OFFSET_ZONE.exec(timeZone)
  // 不是固定偏移写法
  if (match === null)
    return null
  const [, sign, hours = '0', minutes = '0'] = match
  const total = (Number(hours) * 60 + Number(minutes)) * 60_000
  return sign === '-' ? -total : total
}

/** 带 `Z` 或偏移的日期文本才表示一个绝对时刻：返回它的毫秒时间戳；没带偏移或解析失败返回 `null`。 */
function instantOf(text: string): number | null {
  // 没有 `Z` / 偏移：是墙钟时间，不是绝对时刻
  if (!INSTANT_TEXT.test(text))
    return null
  const epoch = Date.parse(text)
  return Number.isFinite(epoch) ? epoch : null
}

/** 把任意日期输入统一成 `ExprDate`；不认识的类型或不合法的值按值不合法抛错。 */
function toDate(value: unknown, timeZone: string | undefined): ExprDate {
  // 本来就是日期
  if (value instanceof ExprDate)
    return value
  // `Date` 对象：无效日期（时间戳为 NaN）不合法，有效则按时区换算
  if (value instanceof Date)
    return Number.isFinite(value.getTime()) ? zoneParts(value.getTime(), timeZone) : invalidValue()
  // 数字当毫秒时间戳，同样按时区换算
  if (typeof value === 'number')
    return Number.isFinite(value) ? zoneParts(value, timeZone) : invalidValue()
  // 文本：给了时区且文本带偏移，按绝对时刻换算到该时区
  if (typeof value === 'string') {
    const instant = timeZone === undefined ? null : instantOf(value)
    // 否则按墙钟时间直接解析，偏移（若有）被丢弃
    if (instant !== null)
      return zoneParts(instant, timeZone)
    return ExprDate.parse(value) ?? invalidValue()
  }
  return invalidValue()
}

/**
 * 按格式说明把值转成文本；`null` 与 `undefined` 得到空串。
 * 数字类接受 `ExprNumber`、有限的 JS 数字、`bigint` 与十进制文本，按十进制精确舍入；
 * 日期类接受 `ExprDate`、日期文本、毫秒时间戳与 `Date`：不带偏移的文本按墙钟时间原样输出，
 * 带偏移的文本在给了 `timeZone` 时换算到该时区，时间戳与 `Date` 换算到 `timeZone`（缺省 UTC）。
 * 格式说明不合法抛 `TypeError('XH_EXPR_FORMAT_INVALID_SPEC')`，值不合法抛 `TypeError('XH_EXPR_FORMAT_INVALID_VALUE')`，
 * 数字字形只接受整数；人民币大写与中文数字的绝对值达到一亿亿、罗马数字不在 1 至 3999 之间时抛 `TypeError('XH_EXPR_FORMAT_OUT_OF_RANGE')`。
 */
export function formatValue(value: unknown, spec: FormatSpec, options: FormatOptions = {}): string {
  // 格式说明不是对象
  if (typeof spec !== 'object' || spec === null)
    invalidSpec()
  // 值为空：输出空串
  if (value === null || value === undefined)
    return ''
  // 按格式种类分派
  switch (spec.kind) {
    case 'number':
      return formatNumberText(toNumber(value), spec, options.locale)
    case 'percent': {
      const scaled = multiply(toNumber(value), HUNDRED)
      return `${formatNumberText(scaled instanceof Fault ? invalidValue() : scaled, spec, options.locale)}%`
    }
    case 'date':
      // 日期格式必须给非空的模式串
      if (typeof spec.pattern !== 'string' || spec.pattern === '')
        invalidSpec()
      return formatDate(toDate(value, options.timeZone), spec.pattern)
    case 'rmb-upper':
      return rmbUpper(toNumber(value), spec)
    case 'numeral':
      return numeral(toNumber(value), spec)
    default:
      return invalidSpec()
  }
}
