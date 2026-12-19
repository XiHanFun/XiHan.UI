/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按语法树求值：类型规则、三值逻辑、成员投影与求值预算。
import type { ExpressionNode, NodeRange } from './ast'
import type { Runtime } from './functions/entry'
import type { ExpressionIssue, ExpressionIssueCode } from './issues'
import type { ExprValue } from './value'
import { ExprDate } from './date'
import { add, divide, ExprNumber, multiply, negate, parseNumberText, remainder, subtract } from './decimal'
import { IF_ENTRY } from './functions/logic'
import { DEFAULT_FUNCTION_TABLE, FunctionTable, resolveFunction } from './functions/table'
import { createIssue, Fault } from './issues'
import { DEFAULT_LIMITS, readLimit } from './limits'
import { ExprList, ExprRecord, isForbiddenName, listItem, listOf, recordField, typeOf, valuesEqual } from './value'

/** 求值选项。 */
export interface EvaluateOptions {
  /** 函数表，缺省是全部内置函数。 */
  readonly functions?: FunctionTable
  /** 当前时间，`NOW()` / `TODAY()` 读它；缺省不提供。 */
  readonly now?: ExprDate | null
  /** 求值步数上限，缺省 100000。 */
  readonly maxSteps?: number
  /** 求值嵌套深度上限，缺省 100。 */
  readonly maxDepth?: number
  /** 字符串结果长度上限，缺省 100000。 */
  readonly maxStringLength?: number
}

/** 求值结果：成功时带值，失败时带一条问题。 */
export type EvaluateResult
  = | { readonly ok: true, readonly value: ExprValue }
    | { readonly ok: false, readonly issue: ExpressionIssue }

/** 求值的输入数据：普通对象或记录，顶层键就是表达式里可用的标识符。 */
export type EvaluateScope = Readonly<Record<string, unknown>> | ExprRecord

class Located {
  readonly issue: ExpressionIssue

  constructor(issue: ExpressionIssue) {
    this.issue = issue
  }
}

type Outcome = ExprValue | Located

const EMPTY_RANGE: NodeRange = /* @__PURE__ */ Object.freeze({ start: 0, end: 0 })
const ORDERED_TYPES: ReadonlySet<string> = new Set(['number', 'string', 'date'])

/** 是否为非 null 的对象。 */
function isRecordLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** 读取节点的 start / end 作为问题的定位区间；节点残缺或区间不合法时给空区间 (0, 0)。 */
function rangeOf(node: unknown): NodeRange {
  // 不是对象：没有区间可读
  if (!isRecordLike(node))
    return EMPTY_RANGE
  const { start, end } = node
  // start / end 不是合法区间
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || (start as number) < 0 || (end as number) < (start as number))
    return EMPTY_RANGE
  return { start: start as number, end: end as number }
}

/** 把运行中产生的无位置故障配上节点区间，变成带位置的问题；`extra` 补充数据，与故障自带的同名键以故障为准。 */
function locate(fault: Fault, range: NodeRange, extra?: Record<string, string | number>): Located {
  const data = fault.data === undefined && extra === undefined ? undefined : { ...extra, ...fault.data }
  return new Located(createIssue(fault.code, range.start, range.end, data))
}

/** 直接在指定区间生成一条问题。 */
function issueAt(code: ExpressionIssueCode, range: NodeRange, data?: Record<string, string | number>): Located {
  return new Located(createIssue(code, range.start, range.end, data))
}

/** 生成「类型不符」问题，带上运算符与实际类型。 */
function mismatchAt(range: NodeRange, operator: string, value: ExprValue): Located {
  return issueAt('XH_EXPR_TYPE_MISMATCH', range, { operator, actual: typeOf(value) })
}

class Evaluator implements Runtime {
  readonly now: ExprDate | null
  readonly maxStringLength: number
  private readonly scope: ExprRecord
  private readonly table: FunctionTable
  private readonly maxSteps: number
  private readonly maxDepth: number
  private steps = 0
  private depth = 0

  constructor(scope: ExprRecord, table: FunctionTable, now: ExprDate | null, limits: { maxSteps: number, maxDepth: number, maxStringLength: number }) {
    this.scope = scope
    this.table = table
    this.now = now
    this.maxSteps = limits.maxSteps
    this.maxDepth = limits.maxDepth
    this.maxStringLength = limits.maxStringLength
  }

  /** 记 `steps` 步开销；超出步数预算时返回步数超限故障，否则返回 `undefined`。 */
  charge(steps: number): Fault | undefined {
    this.steps += steps
    return this.steps > this.maxSteps ? new Fault('XH_EXPR_STEP_LIMIT', { max: this.maxSteps }) : undefined
  }

  /** 进入下一层嵌套；已到深度上限时返回深度超限故障，否则深度加一。 */
  enter(): Fault | undefined {
    // 嵌套深度已到上限
    if (this.depth >= this.maxDepth)
      return new Fault('XH_EXPR_DEPTH_LIMIT', { max: this.maxDepth })
    this.depth += 1
    return undefined
  }

  /** 离开一层嵌套，深度减一。 */
  leave(): void {
    this.depth -= 1
  }

  /** 求值一个节点的入口：先占一层深度、记一步，再按类型分派；故障在这里配上节点位置变成问题，最后无论成败都释放深度。 */
  run(node: unknown): Outcome {
    const range = rangeOf(node)
    const entered = this.enter()
    // 嵌套太深
    if (entered)
      return locate(entered, range)
    try {
      const charged = this.charge(1)
      // 步数用尽
      if (charged)
        return locate(charged, range)
      const result = this.dispatch(node, range)
      return result instanceof Fault ? locate(result, range) : result
    }
    finally {
      this.leave()
    }
  }

  /** 按节点类型分派到对应的求值方法；节点不是对象或类型不认识时报语法树不合法。 */
  private dispatch(node: unknown, range: NodeRange): Outcome | Fault {
    // 节点根本不是对象
    if (!isRecordLike(node))
      return issueAt('XH_EXPR_INVALID_AST', range)
    // 字面量只接受 null、布尔与字符串；数字走 Number 节点解析十进制文本
    switch (node.type) {
      case 'Literal':
        return node.value === null || typeof node.value === 'boolean' || typeof node.value === 'string'
          ? node.value
          : issueAt('XH_EXPR_INVALID_AST', range)
      case 'Number': {
        const parsed = typeof node.value === 'string' ? parseNumberText(node.value) : null
        return parsed ?? issueAt('XH_EXPR_INVALID_AST', range)
      }
      case 'Array':
        return this.array(node.elements, range)
      case 'Identifier':
        return this.identifier(node.name, range)
      case 'Member':
        return this.member(node.object, node.property, range)
      case 'Index':
        return this.index(node.object, node.index, range)
      case 'Unary':
        return this.unary(node.operator, node.argument, range)
      case 'Binary':
        return this.binary(node.operator, node.left, node.right, range)
      case 'Logical':
        return this.logical(node.operator, node.left, node.right, range)
      case 'Conditional':
        return this.conditional(node.test, node.consequent, node.alternate, range)
      case 'Call':
        return this.call(node.callee, node.arguments, range)
      default:
        return issueAt('XH_EXPR_INVALID_AST', range)
    }
  }

  /** 数组字面量：按顺序求值每个元素，任一元素失败立即返回该问题。 */
  private array(elements: unknown, range: NodeRange): Outcome {
    // elements 不是数组：语法树不合法
    if (!Array.isArray(elements))
      return issueAt('XH_EXPR_INVALID_AST', range)
    const items: ExprValue[] = []
    for (const element of elements as unknown[]) {
      const value = this.run(element)
      // 元素求值失败：原样上抛
      if (value instanceof Located)
        return value
      items.push(value)
    }
    return listOf(items)
  }

  /** 标识符：从输入数据的顶层取同名字段，不存在得 `null`。 */
  private identifier(name: unknown, range: NodeRange): Outcome | Fault {
    // 名字不是非空字符串
    if (typeof name !== 'string' || name === '')
      return issueAt('XH_EXPR_INVALID_AST', range)
    // 禁止访问的名字：直接报禁用成员
    if (isForbiddenName(name))
      return new Fault('XH_EXPR_FORBIDDEN_MEMBER', { name })
    return recordField(this.scope, name) ?? null
  }

  /** 点号成员访问：先校验属性名，再求值对象并读取该属性。 */
  private member(objectNode: unknown, property: unknown, range: NodeRange): Outcome | Fault {
    // 属性名必须是非空字符串
    if (typeof property !== 'string' || property === '')
      return issueAt('XH_EXPR_INVALID_AST', range)
    // 属性名是禁止访问的名字
    if (isForbiddenName(property))
      return new Fault('XH_EXPR_FORBIDDEN_MEMBER', { name: property })
    const target = this.run(objectNode)
    // 对象部分求值失败：原样上抛
    if (target instanceof Located)
      return target
    return this.readMember(target, property)
  }

  /** 读成员：空值得空值；记录取同名字段（没有得 `null`）；列表对每个元素各取一次（投影）；其余类型不能点访问。 */
  private readMember(target: ExprValue, property: string): ExprValue | Fault {
    // 空值向后传播：对 null 取成员仍是 null
    if (target === null)
      return null
    if (target instanceof ExprRecord)
      return recordField(target, property) ?? null
    if (target instanceof ExprList)
      return this.project(target, property)
    return new Fault('XH_EXPR_TYPE_MISMATCH', { operator: '.', actual: typeOf(target) })
  }

  /** 列表投影：对每个元素读同名成员，得到新列表。每个元素各计一步，防止大列表绕过步数预算。 */
  private project(list: ExprList, property: string): ExprValue | Fault {
    const entered = this.enter()
    // 再深一层已超深度上限
    if (entered)
      return entered
    try {
      const items: ExprValue[] = []
      // 逐个元素读取，每读一个先计一步
      for (let position = 0; position < list.length; position += 1) {
        const charged = this.charge(1)
        // 步数用尽
        if (charged)
          return charged
        const item = listItem(list, position)
        // 取第 position 项失败（返回故障）：直接上抛
        if (item instanceof Fault)
          return item
        const value = this.readMember(item, property)
        // 某个元素读成员失败：直接上抛
        if (value instanceof Fault)
          return value
        items.push(value)
      }
      return listOf(items)
    }
    finally {
      this.leave()
    }
  }

  /** 方括号下标：对象与下标都求值后，按对象是列表还是记录分别取值；越界或缺字段得 `null`。 */
  private index(objectNode: unknown, indexNode: unknown, range: NodeRange): Outcome | Fault {
    const target = this.run(objectNode)
    // 对象部分求值失败
    if (target instanceof Located)
      return target
    const key = this.run(indexNode)
    // 下标部分求值失败
    if (key instanceof Located)
      return key
    // 动态算出的下标是禁止访问的名字：这里补上静态检查拦不到的情况
    if (typeof key === 'string' && isForbiddenName(key))
      return new Fault('XH_EXPR_FORBIDDEN_MEMBER', { name: key })
    // 对象或下标任一为空：结果为空
    if (target === null || key === null)
      return null
    // 列表：下标必须是整数
    if (target instanceof ExprList) {
      // 下标不是数字
      if (!(key instanceof ExprNumber))
        return mismatchAt(rangeOf(indexNode), '[]', key)
      // 下标是小数：非法下标
      if (!key.isInteger)
        return issueAt('XH_EXPR_INVALID_INDEX', rangeOf(indexNode))
      const position = key.toJs()
      return position < 0 || position >= target.length ? null : listItem(target, position)
    }
    // 记录：下标必须是字符串
    if (target instanceof ExprRecord) {
      // 下标不是字符串
      if (typeof key !== 'string')
        return mismatchAt(rangeOf(indexNode), '[]', key)
      return recordField(target, key) ?? null
    }
    // 其余类型（数字、字符串等）不能用下标访问
    return mismatchAt(range, '[]', target)
  }

  /** 一元运算：`-` 只接受数字，`!` 只接受布尔；操作数为空时结果为空。 */
  private unary(operator: unknown, argumentNode: unknown, range: NodeRange): Outcome | Fault {
    // 只有 `-` 与 `!` 两种一元运算符
    if (operator !== '-' && operator !== '!')
      return issueAt('XH_EXPR_INVALID_AST', range)
    const value = this.run(argumentNode)
    // 操作数求值失败，或为空值：原样返回（空值向后传播）
    if (value instanceof Located || value === null)
      return value
    // 负号要数字，非数字报类型不符；取反要布尔
    if (operator === '-')
      return value instanceof ExprNumber ? negate(value) : mismatchAt(rangeOf(argumentNode), operator, value)
    return typeof value === 'boolean' ? !value : mismatchAt(rangeOf(argumentNode), operator, value)
  }

  /** 二元运算：按运算符分到算术、相等、大小比较三类。 */
  private binary(operator: unknown, leftNode: unknown, rightNode: unknown, range: NodeRange): Outcome | Fault {
    // 运算符不是字符串
    if (typeof operator !== 'string')
      return issueAt('XH_EXPR_INVALID_AST', range)
    // 其余运算符一律算语法树不合法
    switch (operator) {
      case '+':
      case '-':
      case '*':
      case '/':
      case '%':
        return this.arithmetic(operator, leftNode, rightNode)
      case '==':
      case '!=':
        return this.equality(operator, leftNode, rightNode)
      case '<':
      case '<=':
      case '>':
      case '>=':
        return this.relational(operator, leftNode, rightNode)
      default:
        return issueAt('XH_EXPR_INVALID_AST', range)
    }
  }

  /** 先左后右求值两个操作数，任一失败就返回那条问题。 */
  private operands(leftNode: unknown, rightNode: unknown): [ExprValue, ExprValue] | Located {
    const left = this.run(leftNode)
    // 左操作数求值失败
    if (left instanceof Located)
      return left
    const right = this.run(rightNode)
    // 右操作数求值失败
    if (right instanceof Located)
      return right
    return [left, right]
  }

  /** 算术：数字参与全部五种运算，字符串只参与 `+`（拼接）；任一操作数为空时结果为空。 */
  private arithmetic(operator: '+' | '-' | '*' | '/' | '%', leftNode: unknown, rightNode: unknown): Outcome | Fault {
    // 操作数求值失败
    const pair = this.operands(leftNode, rightNode)
    if (pair instanceof Located)
      return pair
    const [left, right] = pair
    // 允许参与的类型：空值、数字，以及 `+` 下的字符串
    const allowed = (value: ExprValue): boolean => value === null || value instanceof ExprNumber || (operator === '+' && typeof value === 'string')
    // 左操作数类型不允许
    if (!allowed(left))
      return mismatchAt(rangeOf(leftNode), operator, left)
    // 右操作数类型不允许
    if (!allowed(right))
      return mismatchAt(rangeOf(rightNode), operator, right)
    // 任一为空：结果为空
    if (left === null || right === null)
      return null
    // 有字符串：必须两边都是字符串才能拼接
    if (typeof left === 'string' || typeof right === 'string') {
      // 一边字符串一边数字：报右操作数类型不符
      if (typeof left !== 'string' || typeof right !== 'string')
        return mismatchAt(rangeOf(rightNode), operator, right)
      // 拼接后超出字符串长度上限就报错
      return left.length + right.length > this.maxStringLength
        ? new Fault('XH_EXPR_STRING_TOO_LONG', { max: this.maxStringLength })
        : left + right
    }
    const a = left as ExprNumber
    const b = right as ExprNumber
    // 都是数字：按运算符分别计算
    switch (operator) {
      case '+':
        return add(a, b)
      case '-':
        return subtract(a, b)
      case '*':
        return multiply(a, b)
      case '/':
        return divide(a, b)
      case '%':
        return remainder(a, b)
    }
  }

  /** 相等比较：`==` 与 `!=`；比较结构值时会消耗求值预算，可能得到故障。 */
  private equality(operator: '==' | '!=', leftNode: unknown, rightNode: unknown): Outcome | Fault {
    const pair = this.operands(leftNode, rightNode)
    // 操作数求值失败
    if (pair instanceof Located)
      return pair
    const equal = valuesEqual(pair[0], pair[1], this)
    // 比较过程触发了预算故障
    if (equal instanceof Fault)
      return equal
    return operator === '==' ? equal : !equal
  }

  /** 大小比较：只接受数字、字符串、日期，两边类型必须一致；任一为空则结果为空。 */
  private relational(operator: '<' | '<=' | '>' | '>=', leftNode: unknown, rightNode: unknown): Outcome | Fault {
    const pair = this.operands(leftNode, rightNode)
    // 操作数求值失败
    if (pair instanceof Located)
      return pair
    const [left, right] = pair
    // 左操作数类型不可比较（空值除外）
    if (!ORDERED_TYPES.has(typeOf(left)) && left !== null)
      return mismatchAt(rangeOf(leftNode), operator, left)
    // 右操作数类型不可比较（空值除外）
    if (!ORDERED_TYPES.has(typeOf(right)) && right !== null)
      return mismatchAt(rangeOf(rightNode), operator, right)
    // 任一为空：结果为空
    if (left === null || right === null)
      return null
    // 两边类型不一致
    if (typeOf(left) !== typeOf(right))
      return mismatchAt(rangeOf(rightNode), operator, right)
    let order: number
    // 数字与日期各自比较；字符串按字符码顺序比较
    if (left instanceof ExprNumber)
      order = left.compare(right as ExprNumber)
    else if (left instanceof ExprDate)
      order = left.compare(right as ExprDate)
    else
      order = (left as string) < (right as string) ? -1 : (left as string) > (right as string) ? 1 : 0
    // 按运算符把比较结果转成布尔
    switch (operator) {
      case '<':
        return order < 0
      case '<=':
        return order <= 0
      case '>':
        return order > 0
      case '>=':
        return order >= 0
    }
  }

  /** 求值一个条件：布尔和空值直接通过，其余类型报类型不符。 */
  private condition(node: unknown, operator: string): boolean | null | Located {
    const value = this.run(node)
    // 条件求值失败，或本身就是布尔 / 空值
    if (value instanceof Located || value === null || typeof value === 'boolean')
      return value
    return mismatchAt(rangeOf(node), operator, value)
  }

  /** 三值逻辑的 `&&` 与 `||`：左边能决定结果就短路；左边为空时，右边能决定则取决定值，否则为空。 */
  private logical(operator: unknown, leftNode: unknown, rightNode: unknown, range: NodeRange): Outcome {
    // 只有 && 和 || 两种逻辑运算符
    if (operator !== '&&' && operator !== '||')
      return issueAt('XH_EXPR_INVALID_AST', range)
    const left = this.condition(leftNode, operator)
    // 左条件求值失败
    if (left instanceof Located)
      return left
    // `||` 的决定值是 true，`&&` 的决定值是 false
    const decisive = operator === '||'
    // 左边已经能决定结果：短路，不再算右边
    if (left === decisive)
      return decisive
    const right = this.condition(rightNode, operator)
    // 右条件求值失败
    if (right instanceof Located)
      return right
    // 左边是不起决定作用的布尔值（`&&` 的 true、`||` 的 false）：结果完全由右边定
    if (left === !decisive)
      return right
    // 左边为空：右边是决定值就得决定值，否则仍为空
    return right === decisive ? decisive : null
  }

  /** 三元条件：条件为 `true` 走成立分支，`false` 与空值都走另一分支；只求值被选中的那一个。 */
  private conditional(testNode: unknown, consequentNode: unknown, alternateNode: unknown, range: NodeRange): Outcome {
    // 条件、成立分支、否则分支缺任何一个
    if (testNode === undefined || consequentNode === undefined || alternateNode === undefined)
      return issueAt('XH_EXPR_INVALID_AST', range)
    const test = this.condition(testNode, '?:')
    // 条件求值失败
    if (test instanceof Located)
      return test
    return this.run(test === true ? consequentNode : alternateNode)
  }

  /** 函数调用：先查函数、核对实参个数；`IF` 惰性求值只算选中的分支，其余函数先求值全部实参再调用。 */
  private call(callee: unknown, argumentNodes: unknown, range: NodeRange): Outcome {
    // 调用节点残缺
    if (typeof callee !== 'string' || callee === '' || !Array.isArray(argumentNodes))
      return issueAt('XH_EXPR_INVALID_AST', range)
    const nodes = argumentNodes as unknown[]
    // 函数名问题只标在函数名那一段
    const calleeRange = { start: range.start, end: Math.min(range.end, range.start + callee.length) }
    const entry = resolveFunction(this.table, callee)
    // 函数表里没有这个函数
    if (entry === undefined)
      return issueAt('XH_EXPR_UNKNOWN_FUNCTION', calleeRange, { name: callee })
    // 实参个数不在签名范围内
    if (nodes.length < entry.minArgs || (entry.maxArgs !== null && nodes.length > entry.maxArgs)) {
      const data: Record<string, string | number> = { name: entry.name, min: entry.minArgs, actual: nodes.length }
      // 有上限时才把上限放进问题数据
      if (entry.maxArgs !== null)
        data.max = entry.maxArgs
      return issueAt('XH_EXPR_ARGUMENT_COUNT', range, data)
    }
    // `IF` 是惰性的：只求值条件与被选中的分支，没写的分支视为空
    if (entry === IF_ENTRY) {
      const test = this.run(nodes[0])
      // 条件求值失败
      if (test instanceof Located)
        return test
      // 条件必须是布尔或空值，空值走否则分支
      if (test !== null && typeof test !== 'boolean')
        return issueAt('XH_EXPR_TYPE_MISMATCH', rangeOf(nodes[0]), { function: entry.name, index: 0, actual: typeOf(test) })
      // 分支缺省（如 IF 只写了两个参数）结果为空
      const branch = test === true ? nodes[1] : nodes[2]
      return branch === undefined ? null : this.run(branch)
    }
    const values: ExprValue[] = []
    // 其余函数：先把全部实参求值
    for (const node of nodes) {
      const value = this.run(node)
      // 某个实参求值失败：立即返回
      if (value instanceof Located)
        return value
      values.push(value)
    }
    const result = entry.invoke(values, this)
    // 调用成功：直接返回值
    if (!(result instanceof Fault))
      return result
    // 函数返回了故障：若故障指明了第几个实参有问题，就定位到那个实参，否则定位到整个调用
    const index = result.data?.index
    const target = typeof index === 'number' && index >= 0 && index < nodes.length ? rangeOf(nodes[index]) : range
    return locate(result, target, { function: entry.name })
  }
}

/** 把输入数据归一成记录：没传得空记录，已是记录直接用，普通对象则转换。 */
function toScope(scope: EvaluateScope | undefined): ExprRecord {
  // 没传输入数据
  if (scope === undefined)
    return ExprRecord.from({})
  return scope instanceof ExprRecord ? scope : ExprRecord.from(scope)
}

/**
 * 对语法树求值。语法树可以来自 `parse`，也可以来自反序列化的 JSON：结构不合法时报 `XH_EXPR_INVALID_AST`。
 * 表达式或数据的问题一律以结果返回，从不抛异常；选项不合法时抛 `TypeError`。
 */
export function evaluate(ast: ExpressionNode, scope?: EvaluateScope, options: EvaluateOptions = {}): EvaluateResult {
  const table = options.functions ?? DEFAULT_FUNCTION_TABLE
  // 函数表不是 `createFunctionTable` 创建的：宿主用法错误，直接抛
  if (!(table instanceof FunctionTable))
    throw new TypeError('functions 必须由 createFunctionTable 创建')
  const now = options.now ?? null
  // now 不是 ExprDate：宿主用法错误，直接抛
  if (now !== null && !(now instanceof ExprDate))
    throw new TypeError('now 必须是 ExprDate')
  const evaluator = new Evaluator(toScope(scope), table, now, {
    maxSteps: readLimit(options.maxSteps, DEFAULT_LIMITS.maxSteps, 'maxSteps'),
    maxDepth: readLimit(options.maxDepth, DEFAULT_LIMITS.maxDepth, 'maxDepth'),
    maxStringLength: readLimit(options.maxStringLength, DEFAULT_LIMITS.maxStringLength, 'maxStringLength'),
  })
  const result = evaluator.run(ast)
  return result instanceof Located ? { ok: false, issue: result.issue } : { ok: true, value: result }
}
