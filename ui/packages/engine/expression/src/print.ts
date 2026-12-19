/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 把语法树打印成规范源码。
import type { ExpressionNode } from './ast'
import { isNamePart, isNameStart } from './chars'

const KEYWORDS: ReadonlySet<string> = new Set(['true', 'false', 'null'])
const FUNCTION_NAME = /^[A-Z_]\w*$/i

const PRECEDENCE: Readonly<Record<string, number>> = {
  '||': 2,
  '&&': 3,
  '==': 4,
  '!=': 4,
  '<': 5,
  '<=': 5,
  '>': 5,
  '>=': 5,
  '+': 6,
  '-': 6,
  '*': 7,
  '/': 7,
  '%': 7,
}
const CONDITIONAL = 1
const UNARY = 8
const POSTFIX = 9
const PRIMARY = 10
const EQUALITY = 4
const RELATIONAL = 5

/** 文本是否符合标识符的字符规则：非空、首字符是起始字符、其余是后续字符。 */
function matchesName(text: string): boolean {
  // 空串不是标识符
  if (text === '')
    return false
  let first = true
  // 逐个码点检查：第一个按起始字符，其余按后续字符
  for (const char of text) {
    const code = char.codePointAt(0)!
    if (first ? !isNameStart(code) : !isNamePart(code))
      return false
    first = false
  }
  return true
}

/** 文本能否不加反引号写成标识符：符合标识符字符规则且不是关键字。 */
export function isPlainName(text: string): boolean {
  return matchesName(text) && !KEYWORDS.has(text)
}

/** 把名字用反引号括起，名字里的反斜杠与反引号加反斜杠转义。 */
function quoteName(name: string): string {
  return `\`${name.replace(/[\\`]/g, char => `\\${char}`)}\``
}

/** 把一个字符写成转义形式：常见的用 `\n` 这类简写，其余用 `\uXXXX`。 */
function escapeChar(char: string): string {
  switch (char) {
    case '\\': return '\\\\'
    case '\'': return '\\\''
    case '\n': return '\\n'
    case '\r': return '\\r'
    case '\t': return '\\t'
    default: return `\\u${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`
  }
}

/** 字符是否必须转义：反斜杠、单引号、控制字符、DEL，以及行分隔符与段分隔符。 */
function needsEscape(code: number): boolean {
  return code === 0x5C || code === 0x27 || code < 0x20 || code === 0x7F || code === 0x2028 || code === 0x2029
}

/** 把字符串写成单引号字面量，需要转义的字符逐个转义。 */
function quoteString(value: string): string {
  let out = '\''
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]!
    out += needsEscape(char.charCodeAt(0)) ? escapeChar(char) : char
  }
  return `${out}'`
}

/** 语法树不合法：抛 `TypeError`。 */
function invalid(): never {
  throw new TypeError('print 只接受合法的语法树')
}

/** 节点的优先级，数字越大结合越紧；括号分组不产生节点，所以没有「分组」这一类。 */
function precedenceOf(node: ExpressionNode): number {
  switch (node.type) {
    case 'Conditional':
      return CONDITIONAL
    case 'Logical':
    case 'Binary':
      return PRECEDENCE[node.operator] ?? invalid()
    case 'Unary':
      return UNARY
    case 'Member':
    case 'Index':
    case 'Call':
      return POSTFIX
    default:
      return PRIMARY
  }
}

/** 打印子节点，需要时加括号。 */
function wrap(node: ExpressionNode, parenthesize: boolean): string {
  const text = printNode(node)
  return parenthesize ? `(${text})` : text
}

/**
 * 引用路径里一段的源码：首段写成标识符（不合标识符规则或是关键字时加反引号），成员写成 `.名字`，
 * 下标写成字符串下标；转义与 print 相同。
 */
// 引用路径的首段：写成标识符，不合规则或是关键字时加反引号
export function printReferenceSegment(name: string, as: 'identifier' | 'member' | 'index'): string {
  if (as === 'identifier')
    return isPlainName(name) ? name : quoteName(name)
  // 成员段：`.名字`，不合规则时加反引号
  if (as === 'member')
    return `.${matchesName(name) ? name : quoteName(name)}`
  // 下标段：写成字符串下标
  return `[${quoteString(name)}]`
}

/** 把语法树打印成源码；括号只在优先级要求时才加，保证打印结果再解析得到同一棵树。 */
function printNode(node: ExpressionNode): string {
  switch (node.type) {
    case 'Literal':
      return node.value === null ? 'null' : typeof node.value === 'boolean' ? String(node.value) : quoteString(node.value)
    case 'Number':
      return node.value
    case 'Array':
      return `[${node.elements.map(printNode).join(', ')}]`
    case 'Identifier':
      return isPlainName(node.name) ? node.name : quoteName(node.name)
    case 'Member': {
      // 对象的优先级低于后缀运算，或是数字字面量（`1.a` 会被读成小数）时要加括号
      const object = wrap(node.object, precedenceOf(node.object) < POSTFIX || node.object.type === 'Number')
      return `${object}.${matchesName(node.property) ? node.property : quoteName(node.property)}`
    }
    case 'Index': {
      const object = wrap(node.object, precedenceOf(node.object) < POSTFIX || node.object.type === 'Number')
      return `${object}[${printNode(node.index)}]`
    }
    case 'Unary':
      return `${node.operator}${wrap(node.argument, precedenceOf(node.argument) < UNARY)}`
    case 'Binary':
    case 'Logical': {
      // 二元与逻辑运算都左结合：左边优先级低于自身要加括号；相等与关系运算不能连写，左边同级也要加；右边同级或更低都要加
      const own = precedenceOf(node)
      const left = precedenceOf(node.left)
      const right = precedenceOf(node.right)
      const leftParens = own === EQUALITY || own === RELATIONAL ? left <= own : left < own
      return `${wrap(node.left, leftParens)} ${node.operator} ${wrap(node.right, right <= own)}`
    }
    case 'Conditional':
      // 条件表达式右结合：条件部分本身是条件表达式时要加括号，两个分支不用
      return `${wrap(node.test, precedenceOf(node.test) <= CONDITIONAL)} ? ${printNode(node.consequent)} : ${printNode(node.alternate)}`
    case 'Call':
      // 函数名不合法：语法树不是合法的
      if (!FUNCTION_NAME.test(node.callee))
        invalid()
      return `${node.callee}(${node.arguments.map(printNode).join(', ')})`
    default:
      return invalid()
  }
}

/**
 * 把语法树打印成规范源码：单引号字符串、最少的括号、运算符两侧各一个空格、实参之间用 `, ` 分隔。
 * 打印结果再解析得到同一棵树（区间除外）。语法树不合法时抛 `TypeError`。
 */
export function print(ast: ExpressionNode): string {
  return printNode(ast)
}
