/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 静态检查语法树：结构、深度、禁止的成员名、未知标识符、未知函数与实参个数。
import type { ExpressionNode } from './ast'
import type { ExpressionIssue, ExpressionIssueCode } from './issues'
import type { ParseOptions } from './parser'
import { ExprNumber, parseNumberText } from './decimal'
import { DEFAULT_FUNCTION_TABLE, FunctionTable } from './functions/table'
import { createIssue } from './issues'
import { DEFAULT_LIMITS, readLimit } from './limits'
import { parse } from './parser'
import { isForbiddenName } from './value'

/** 静态检查选项。 */
export interface CheckOptions {
  /** 已知的顶层标识符；提供时，不在其中的标识符报 `XH_EXPR_UNKNOWN_IDENTIFIER`。 */
  readonly identifiers?: Iterable<string> | ((name: string) => boolean)
  /** 函数表，缺省是全部内置函数。 */
  readonly functions?: FunctionTable
  /** 语法树深度上限，缺省 100。 */
  readonly maxDepth?: number
}

/** 解析并检查：成功时带语法树，失败时带全部问题。 */
export type CompileResult
  = | { readonly ok: true, readonly ast: ExpressionNode }
    | { readonly ok: false, readonly issues: readonly ExpressionIssue[] }

const UNARY_OPERATORS: ReadonlySet<unknown> = new Set(['-', '!'])
const BINARY_OPERATORS: ReadonlySet<unknown> = new Set(['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>='])
const LOGICAL_OPERATORS: ReadonlySet<unknown> = new Set(['&&', '||'])

/** 是否为非 null 的对象：语法树节点必须先是这种形状才能继续读字段。 */
function isRecordLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** 节点的 start / end 是否构成合法区间：都是非负安全整数，且 end 不小于 start。 */
function isRange(node: Record<string, unknown>): boolean {
  const { start, end } = node
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && (start as number) >= 0 && (end as number) >= (start as number)
}

/** 把 `identifiers` 选项归一成「名字是否已知」的判断函数；返回 `null` 表示不校验标识符。 */
function nameFilter(identifiers: CheckOptions['identifiers']): ((name: string) => boolean) | null {
  // 没配置：不检查标识符是否已知
  if (identifiers === undefined)
    return null
  // 已经是判断函数：直接用
  if (typeof identifiers === 'function')
    return identifiers
  // 给的是名字列表：转成集合再判断
  const known = new Set(identifiers)
  return name => known.has(name)
}

class Checker {
  readonly issues: ExpressionIssue[] = []
  private readonly isKnown: ((name: string) => boolean) | null
  private readonly table: FunctionTable
  private readonly maxDepth: number
  private tooDeep = false

  constructor(isKnown: ((name: string) => boolean) | null, table: FunctionTable, maxDepth: number) {
    this.isKnown = isKnown
    this.table = table
    this.maxDepth = maxDepth
  }

  /** 记一条问题。 */
  private report(code: ExpressionIssueCode, start: number, end: number, data?: Record<string, string | number>): void {
    this.issues.push(createIssue(code, start, end, data))
  }

  /** 递归检查一个节点及其子树；`depth` 是当前嵌套深度，发现的问题都累积进 `issues`。 */
  visit(node: unknown, depth: number): void {
    // 不是带合法区间的对象：没法定位也没法继续往下查，报语法树不合法
    if (!isRecordLike(node) || !isRange(node)) {
      this.report('XH_EXPR_INVALID_AST', 0, 0)
      return
    }
    const start = node.start as number
    const end = node.end as number
    // 嵌套超过深度上限：整棵树只报一次，并且不再往下走
    if (depth > this.maxDepth) {
      if (!this.tooDeep)
        this.report('XH_EXPR_TOO_DEEP', start, end, { max: this.maxDepth })
      this.tooDeep = true
      return
    }
    const invalid = (): void => this.report('XH_EXPR_INVALID_AST', start, end)
    // 逐个检查子节点，深度加一
    const children = (...nodes: unknown[]): void => {
      for (const child of nodes)
        this.visit(child, depth + 1)
    }
    // 按节点类型检查各自必需的字段；不认识的类型一律算语法树不合法
    switch (node.type) {
      case 'Literal':
        // 字面量只能是 null、布尔或字符串；数字有专门的 Number 节点
        if (node.value !== null && typeof node.value !== 'boolean' && typeof node.value !== 'string')
          invalid()
        return
      case 'Number': {
        const parsed = typeof node.value === 'string' ? parseNumberText(node.value) : null
        // 数字文本解析不了是语法树不合法；能解析却没得到数字对象，说明超出了十进制范围
        if (parsed === null)
          invalid()
        else if (!(parsed instanceof ExprNumber))
          this.report('XH_EXPR_NUMBER_OVERFLOW', start, end)
        return
      }
      case 'Array':
        // elements 必须是数组
        if (!Array.isArray(node.elements))
          return invalid()
        return children(...(node.elements as unknown[]))
      case 'Identifier':
        // 标识符名必须是非空字符串
        if (typeof node.name !== 'string' || node.name === '')
          return invalid()
        // 禁止访问的名字（如 `__proto__`）不允许被引用
        if (isForbiddenName(node.name))
          return this.report('XH_EXPR_FORBIDDEN_MEMBER', start, end, { name: node.name })
        // 配置了已知标识符时，不在其中的名字报未知标识符
        if (this.isKnown !== null && !this.isKnown(node.name))
          this.report('XH_EXPR_UNKNOWN_IDENTIFIER', start, end, { name: node.name })
        return
      case 'Member':
        // 成员名必须是非空字符串
        if (typeof node.property !== 'string' || node.property === '')
          return invalid()
        // 成员名是禁止访问的名字：报禁用成员，仍继续检查被访问的对象
        if (isForbiddenName(node.property))
          this.report('XH_EXPR_FORBIDDEN_MEMBER', start, end, { name: node.property })
        return children(node.object)
      case 'Index':
        // 下标是字符串字面量且为禁止名字：静态就能报；动态下标留到求值时再拦
        if (isRecordLike(node.index) && node.index.type === 'Literal' && typeof node.index.value === 'string' && isForbiddenName(node.index.value))
          this.report('XH_EXPR_FORBIDDEN_MEMBER', start, end, { name: node.index.value })
        return children(node.object, node.index)
      case 'Unary':
        // 一元运算符不在允许集合里
        if (!UNARY_OPERATORS.has(node.operator))
          return invalid()
        return children(node.argument)
      case 'Binary':
        // 二元运算符不在允许集合里
        if (!BINARY_OPERATORS.has(node.operator))
          return invalid()
        return children(node.left, node.right)
      case 'Logical':
        // 逻辑运算符只允许 && 和 ||
        if (!LOGICAL_OPERATORS.has(node.operator))
          return invalid()
        return children(node.left, node.right)
      case 'Conditional':
        return children(node.test, node.consequent, node.alternate)
      case 'Call':
        return this.call(node, start, end, depth)
      default:
        return invalid()
    }
  }

  /** 检查函数调用：函数是否存在、实参个数是否在签名范围内，再递归检查每个实参。 */
  private call(node: Record<string, unknown>, start: number, end: number, depth: number): void {
    const { callee, arguments: args } = node
    // 调用节点本身残缺（函数名不是非空字符串或实参不是数组）
    if (typeof callee !== 'string' || callee === '' || !Array.isArray(args)) {
      this.report('XH_EXPR_INVALID_AST', start, end)
      return
    }
    const signature = this.table.lookup(callee)
    // 函数表里没有这个函数：问题范围只覆盖函数名那一段
    if (signature === undefined) {
      this.report('XH_EXPR_UNKNOWN_FUNCTION', start, Math.min(end, start + callee.length), { name: callee })
    }
    // 实参个数低于最少或高于最多（maxArgs 为 null 表示不限上限）
    else if (args.length < signature.minArgs || (signature.maxArgs !== null && args.length > signature.maxArgs)) {
      const data: Record<string, string | number> = { name: signature.name, min: signature.minArgs, actual: args.length }
      // 有上限时才把上限放进问题数据
      if (signature.maxArgs !== null)
        data.max = signature.maxArgs
      this.report('XH_EXPR_ARGUMENT_COUNT', start, end, data)
    }
    // 个数不对也继续检查实参，让实参里的问题一并报出来
    for (const argument of args as unknown[])
      this.visit(argument, depth + 1)
  }
}

/** 取检查用的函数表：没传就用内置的；传入的必须由 `createFunctionTable` 创建。 */
function readTable(functions: FunctionTable | undefined): FunctionTable {
  const table = functions ?? DEFAULT_FUNCTION_TABLE
  // 不是函数表实例：宿主用法错误，直接抛
  if (!(table instanceof FunctionTable))
    throw new TypeError('functions 必须由 createFunctionTable 创建')
  return table
}

/**
 * 静态检查语法树：结构、深度、禁止的成员名、未知标识符、未知函数与实参个数。
 * 返回全部问题（按遍历顺序）；没有问题时返回空数组。选项不合法时抛 `TypeError`。
 */
export function check(ast: ExpressionNode, options: CheckOptions = {}): readonly ExpressionIssue[] {
  const maxDepth = readLimit(options.maxDepth, DEFAULT_LIMITS.maxDepth, 'maxDepth')
  const checker = new Checker(nameFilter(options.identifiers), readTable(options.functions), maxDepth)
  checker.visit(ast, 1)
  return Object.freeze(checker.issues)
}

/** 解析后立即静态检查。 */
export function compile(source: string, options: ParseOptions & CheckOptions = {}): CompileResult {
  const parsed = parse(source, options)
  // 解析失败只有一条问题，直接返回；解析成功再做静态检查
  if (!parsed.ok)
    return { ok: false, issues: Object.freeze([parsed.issue]) }
  const issues = check(parsed.ast, options)
  return issues.length === 0 ? { ok: true, ast: parsed.ast } : { ok: false, issues }
}
