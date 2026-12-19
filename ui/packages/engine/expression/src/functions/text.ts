/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 文本函数：拼接、截取、查找、替换、拆分与数字格式化。
import type { ExprValue } from '../value'
import type { FunctionEntry, Runtime } from './entry'
import { isWhitespace } from '../chars'
import { ExprNumber, numberFromInteger, parseNumberText, roundToPlaces } from '../decimal'
import { Fault } from '../issues'
import { ExprList, listItem, listOf, toText, valuesEqual } from '../value'
import { builtin } from './entry'
import { anyNull, integerArg, invalidArgument, limitString, stringArg, typeMismatch } from './helpers'

/** 文本位置与长度实参的上限。 */
const LENGTH_LIMIT = 2_147_483_647
/** `FORMAT_NUMBER` 小数位上限。 */
const FORMAT_PLACES_LIMIT = 34

/** 按 Unicode 码点拆分（一个码点算一个字符，不拆开代理对）。 */
function codePoints(text: string): string[] {
  return Array.from(text)
}

/** 把码在 `[from, to]` 内的 ASCII 字符平移 `shift`（用于只转换 ASCII 字母的大小写）。 */
function mapAscii(text: string, from: number, to: number, shift: number): string {
  let out = ''
  // 逐个 UTF-16 单元处理，范围外的字符原样保留
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    out += code >= from && code <= to ? String.fromCharCode(code + shift) : text[index]!
  }
  return out
}

/** 去掉首尾空白，空白集合与词法里的空白相同。 */
export function trimText(text: string): string {
  let start = 0
  let end = text.length
  // 去掉开头的空白
  while (start < end && isWhitespace(text.charCodeAt(start)))
    start += 1
  // 去掉结尾的空白
  while (end > start && isWhitespace(text.charCodeAt(end - 1)))
    end -= 1
  return text.slice(start, end)
}

/** 生成单个字符串实参的文本函数：空值得空值，非字符串报类型不符，否则套用 `transform`。 */
/* @__NO_SIDE_EFFECTS__ */
function unaryText(name: string, transform: (text: string) => ExprValue): FunctionEntry {
  return builtin(name, ['text'], 1, 1, (args) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    return text instanceof Fault ? text : transform(text)
  })
}

/** 生成「文本与另一段文本」的判断函数（以…开头 / 结尾）：任一实参为空则结果为空。 */
/* @__NO_SIDE_EFFECTS__ */
function pairText(name: string, part: string, test: (text: string, part: string) => boolean): FunctionEntry {
  return builtin(name, ['text', part], 2, 2, (args) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    // 第一个实参不是字符串
    if (text instanceof Fault)
      return text
    const part = stringArg(args, 1)
    return part instanceof Fault ? part : test(text, part)
  })
}

/** 生成「取前 / 后若干个字符」的函数：第二个实参是个数，按码点计。 */
/* @__NO_SIDE_EFFECTS__ */
function sliceText(name: string, pick: (points: string[], count: number) => string[]): FunctionEntry {
  return builtin(name, ['text', 'count'], 2, 2, (args) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    // 第一个实参不是字符串
    if (text instanceof Fault)
      return text
    const count = integerArg(args, 1, 0, LENGTH_LIMIT)
    return count instanceof Fault ? count : pick(codePoints(text), count).join('')
  })
}

/** 把整数位数字串从右往左每三位插一个逗号。 */
function groupDigits(digits: string): string {
  let out = ''
  // 距末尾的位数是 3 的倍数且不在开头：此处插逗号
  for (let index = 0; index < digits.length; index += 1) {
    if (index > 0 && (digits.length - index) % 3 === 0)
      out += ','
    out += digits[index]
  }
  return out
}

/** 数字四舍五入到 `places` 位小数并补零，`grouping` 为真时加千分位。 */
function formatNumber(value: ExprNumber, places: number, grouping: boolean): string | Fault {
  const rounded = roundToPlaces(value, places, 'half-up')
  // 舍入失败（超出范围）：上抛
  if (rounded instanceof Fault)
    return rounded
  const text = rounded.toString()
  const negative = text.startsWith('-')
  const [integerPart = '0', fractionPart = ''] = (negative ? text.slice(1) : text).split('.')
  const integer = grouping ? groupDigits(integerPart) : integerPart
  const fraction = places > 0 ? `.${fractionPart.padEnd(places, '0')}` : ''
  return `${negative ? '-' : ''}${integer}${fraction}`
}

/** 把列表的元素转成文本，用 `separator` 连接；每个元素计一步，结果超长时报字符串过长。 */
function joinList(list: ExprList, separator: string, runtime: Runtime): string | Fault {
  const entered = runtime.enter()
  // 嵌套深度超限
  if (entered)
    return entered
  // 无论成败离开时都要释放深度
  try {
    let out = ''
    // 逐个元素转成文本并拼接
    for (let index = 0; index < list.length; index += 1) {
      const charged = runtime.charge(1)
      // 步数用尽
      if (charged)
        return charged
      const item = listItem(list, index)
      // 取元素失败：上抛
      if (item instanceof Fault)
        return item
      const text = toText(item)
      // 元素不能转成文本（如嵌套列表、记录）：报第一个实参类型不符
      if (text instanceof Fault)
        return new Fault('XH_EXPR_TYPE_MISMATCH', { index: 0, ...text.data })
      out += index > 0 ? separator + text : text
      // 拼接过程中就超长：立即报错，不继续拼
      if (out.length > runtime.maxStringLength)
        return limitString(out, runtime)
    }
    return out
  }
  finally {
    runtime.leave()
  }
}

/** 判断列表是否含有某个值：逐个比较，命中得 `true`，比较出故障就上抛，全不命中得 `false`。 */
function listContains(list: ExprList, needle: ExprValue, runtime: Runtime): boolean | Fault {
  // 逐个元素比较，每个计一步
  for (let index = 0; index < list.length; index += 1) {
    const charged = runtime.charge(1)
    // 步数用尽
    if (charged)
      return charged
    const item = listItem(list, index)
    // 取元素失败：上抛
    if (item instanceof Fault)
      return item
    const equal = valuesEqual(item, needle, runtime)
    // 命中（true）或比较出故障：立刻返回
    if (equal !== false)
      return equal
  }
  return false
}

/** 文本函数：长度、截取按 Unicode 码点计，大小写只转换 ASCII 字母。 */
export const TEXT_FUNCTIONS: readonly FunctionEntry[] = [
  builtin('CONCAT', ['value'], 1, null, (args, runtime) => {
    let out = ''
    // 把每个实参转成文本拼接
    for (let index = 0; index < args.length; index += 1) {
      const text = toText(args[index]!)
      // 该实参不能转成文本：报是第几个实参
      if (text instanceof Fault)
        return new Fault('XH_EXPR_TYPE_MISMATCH', { ...text.data, index })
      out += text
      // 拼接过程中就超长：立即报错
      if (out.length > runtime.maxStringLength)
        return limitString(out, runtime)
    }
    return out
  }),
  builtin('TEXT', ['value'], 1, 1, (args) => {
    const text = toText(args[0]!)
    return text instanceof Fault ? new Fault('XH_EXPR_TYPE_MISMATCH', { ...text.data, index: 0 }) : text
  }),
  unaryText('LEN', text => numberFromInteger(codePoints(text).length)),
  unaryText('UPPER', text => mapAscii(text, 0x61, 0x7A, -32)),
  unaryText('LOWER', text => mapAscii(text, 0x41, 0x5A, 32)),
  unaryText('TRIM', trimText),
  sliceText('LEFT', (points, count) => points.slice(0, count)),
  sliceText('RIGHT', (points, count) => (count === 0 ? [] : points.slice(-count))),
  builtin('MID', ['text', 'start', 'length'], 3, 3, (args) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    // 第一个实参不是字符串
    if (text instanceof Fault)
      return text
    // 起始位置从 1 数起
    const start = integerArg(args, 1, 1, LENGTH_LIMIT)
    if (start instanceof Fault)
      return start
    const length = integerArg(args, 2, 0, LENGTH_LIMIT)
    return length instanceof Fault ? length : codePoints(text).slice(start - 1, start - 1 + length).join('')
  }),
  builtin('CONTAINS', ['source', 'search'], 2, 2, (args, runtime) => {
    const [haystack = null, needle = null] = args
    // 第一个实参是列表：判断是否包含该值
    if (haystack instanceof ExprList)
      return listContains(haystack, needle, runtime)
    // 文本形式：任一为空则结果为空
    if (haystack === null || needle === null)
      return null
    // 被查找的文本不是字符串
    if (typeof haystack !== 'string')
      return typeMismatch(0, haystack)
    return typeof needle === 'string' ? haystack.includes(needle) : typeMismatch(1, needle)
  }),
  pairText('STARTS_WITH', 'prefix', (text, part) => text.startsWith(part)),
  pairText('ENDS_WITH', 'suffix', (text, part) => text.endsWith(part)),
  builtin('REPLACE', ['text', 'search', 'replacement'], 3, 3, (args, runtime) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    // 待处理文本不是字符串
    if (text instanceof Fault)
      return text
    const search = stringArg(args, 1)
    // 被替换的文本不是字符串
    if (search instanceof Fault)
      return search
    const replacement = stringArg(args, 2)
    // 替换成的文本不是字符串
    if (replacement instanceof Fault)
      return replacement
    // 被替换的文本为空串会无限匹配，不合法
    if (search === '')
      return invalidArgument(1)
    const parts = text.split(search)
    const length = text.length + (parts.length - 1) * (replacement.length - search.length)
    // 替换后的长度先估算，超过上限就不动手
    if (length > runtime.maxStringLength)
      return new Fault('XH_EXPR_STRING_TOO_LONG', { max: runtime.maxStringLength })
    return parts.join(replacement)
  }),
  builtin('SPLIT', ['text', 'separator'], 2, 2, (args, runtime) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const text = stringArg(args, 0)
    // 待处理文本不是字符串
    if (text instanceof Fault)
      return text
    const separator = stringArg(args, 1)
    // 分隔符不是字符串
    if (separator instanceof Fault)
      return separator
    // 分隔符为空串不合法
    if (separator === '')
      return invalidArgument(1)
    const parts = text.split(separator)
    const charged = runtime.charge(parts.length)
    return charged ?? listOf(parts)
  }),
  builtin('JOIN', ['list', 'separator'], 1, 2, (args, runtime) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const list = args[0]!
    // 只能连接列表
    if (!(list instanceof ExprList))
      return typeMismatch(0, list)
    const separator = args.length > 1 ? stringArg(args, 1) : ''
    return separator instanceof Fault ? separator : joinList(list, separator, runtime)
  }),
  builtin('FORMAT_NUMBER', ['number', 'decimals', 'grouping'], 2, 3, (args) => {
    // 空值向后传播
    if (anyNull(args))
      return null
    const value = args[0]!
    // 只能格式化数字
    if (!(value instanceof ExprNumber))
      return typeMismatch(0, value)
    const places = integerArg(args, 1, 0, FORMAT_PLACES_LIMIT)
    // 小数位数不合法
    if (places instanceof Fault)
      return places
    // 千分位开关缺省为 false
    const grouping = args.length > 2 ? args[2]! : false
    // 千分位开关必须是布尔
    if (typeof grouping !== 'boolean')
      return typeMismatch(2, grouping)
    return formatNumber(value, places, grouping)
  }),
  builtin('TO_NUMBER', ['value'], 1, 1, (args) => {
    const value = args[0]!
    // 空值与数字原样返回
    if (value === null || value instanceof ExprNumber)
      return value
    // 只接受字符串，去掉首尾空白后按十进制解析
    if (typeof value !== 'string')
      return typeMismatch(0, value)
    return parseNumberText(trimText(value))
  }),
]
