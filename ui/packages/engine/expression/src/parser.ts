/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 词法与语法分析：源码到语法树，带长度与深度上限。
import type { BinaryOperator, ExpressionNode, IdentifierNode } from './ast'
import type { ExpressionIssue, ExpressionIssueCode } from './issues'
import { isDigit, isNamePart, isNameStart, isWhitespace } from './chars'
import { ExprNumber, parseNumberText } from './decimal'
import { createIssue } from './issues'
import { DEFAULT_LIMITS, readLimit } from './limits'

/** 解析选项。 */
export interface ParseOptions {
  /** 源码长度上限，缺省 10000。 */
  readonly maxLength?: number
  /** 语法树深度上限，缺省 100。 */
  readonly maxDepth?: number
}

/** 解析结果：成功时带语法树，失败时带第一条问题。 */
export type ParseResult
  = | { readonly ok: true, readonly ast: ExpressionNode }
    | { readonly ok: false, readonly issue: ExpressionIssue }

type TokenKind = 'number' | 'string' | 'name' | 'quoted' | 'punct' | 'end'

interface Token {
  readonly kind: TokenKind
  readonly value: string
  readonly start: number
  readonly end: number
}

const KEYWORDS: Readonly<Record<string, null | boolean>> = { true: true, false: false, null: null }
const FUNCTION_NAME = /^[A-Z_]\w*$/i
const DOUBLE_PUNCTUATORS = ['==', '!=', '<=', '>=', '&&', '||'] as const
const SINGLE_PUNCTUATORS = '()[],.?:+-*/%!<>'
const SIMPLE_ESCAPES: Readonly<Record<string, string>> = { '\\': '\\', '\'': '\'', '"': '"', 'n': '\n', 'r': '\r', 't': '\t' }
const HEX4 = /^[0-9a-f]{4}$/i
const EQUALITY_OPERATORS: ReadonlySet<string> = new Set(['==', '!='])
const RELATIONAL_OPERATORS: ReadonlySet<string> = new Set(['<', '<=', '>', '>='])

class ParseFailure {
  readonly issue: ExpressionIssue

  constructor(issue: ExpressionIssue) {
    this.issue = issue
  }
}

/** 在词法或语法分析中遇到错误：抛出携带问题的 `ParseFailure`，由 `parse` 统一接住转成失败结果。 */
function fail(code: ExpressionIssueCode, start: number, end: number, data?: Record<string, string | number>): never {
  throw new ParseFailure(createIssue(code, start, end, data))
}

class Lexer {
  private readonly source: string
  private index = 0
  readonly tokens: Token[] = []

  constructor(source: string) {
    this.source = source
  }

  /** 取 `index` 处的码点（可能占两个 UTF-16 单元）；已到末尾返回 -1。 */
  private codeAt(index: number): number {
    return index < this.source.length ? this.source.codePointAt(index)! : -1
  }

  /** 词法分析：从头到尾切出全部记号，最后追加一个 `end` 记号。 */
  run(): Token[] {
    // 每轮先跳过空白，再切一个记号
    for (;;) {
      while (isWhitespace(this.codeAt(this.index)))
        this.index += 1
      // 已到末尾：补上结束记号并返回
      if (this.index >= this.source.length) {
        this.tokens.push({ kind: 'end', value: '', start: this.index, end: this.index })
        return this.tokens
      }
      this.tokens.push(this.readToken())
    }
  }

  /** 读一个记号：按首字符决定类型——数字、引号字符串、反引号标识符、普通名字、运算符/标点，其余字符非法。 */
  private readToken(): Token {
    const start = this.index
    const code = this.codeAt(start)
    const char = this.source[start]!
    // 数字开头：读数字
    if (isDigit(code))
      return this.readNumber()
    // 单引号或双引号：读字符串
    if (char === '\'' || char === '"')
      return this.readString(char)
    // 反引号：读带引号的标识符（名字里可以含空格等特殊字符）
    if (char === '`')
      return this.readQuotedName()
    // 标识符起始字符：读名字（`true` / `false` / `null` 也在这里读出，语法分析再认关键字）
    if (isNameStart(code))
      return this.readName()
    // 先试两字符运算符（`==` `!=` `<=` `>=` `&&` `||`），免得被拆成两个单字符
    const pair = this.source.slice(start, start + 2)
    if ((DOUBLE_PUNCTUATORS as readonly string[]).includes(pair)) {
      this.index += 2
      return { kind: 'punct', value: pair, start, end: this.index }
    }
    // 再试单字符运算符与标点
    if (SINGLE_PUNCTUATORS.includes(char)) {
      this.index += 1
      return { kind: 'punct', value: char, start, end: this.index }
    }
    // 都不是：非法字符，宽度按码点算，免得把代理对拆开
    const width = code > 0xFFFF ? 2 : 1
    return fail('XH_EXPR_UNEXPECTED_CHARACTER', start, start + width, { char: this.source.slice(start, start + width) })
  }

  /** 跳过连续的 ASCII 数字。 */
  private skipDigits(): void {
    // 一路吃到不是数字为止
    while (isDigit(this.codeAt(this.index)))
      this.index += 1
  }

  /** 读数字：整数部分、可选小数部分、可选指数部分；数字后紧跟标识符字符（如 `12abc`）视为非法数字。 */
  private readNumber(): Token {
    const start = this.index
    this.skipDigits()
    // 小数点后必须紧跟数字才算小数部分；否则 `.` 留给后面当成员访问
    if (this.source[this.index] === '.' && isDigit(this.codeAt(this.index + 1))) {
      this.index += 1
      this.skipDigits()
    }
    const marker = this.source[this.index]
    // 有指数标记 `e` / `E`
    if (marker === 'e' || marker === 'E') {
      let cursor = this.index + 1
      const sign = this.source[cursor]
      // 指数可带正负号
      if (sign === '+' || sign === '-')
        cursor += 1
      // 指数标记后没有数字（如 `1e`、`1e+`）
      if (!isDigit(this.codeAt(cursor)))
        fail('XH_EXPR_INVALID_NUMBER', start, cursor)
      this.index = cursor
      this.skipDigits()
    }
    // 数字后面紧跟名字字符（如 `12abc`）：把整个粘连的字也算进非法数字的范围
    if (isNamePart(this.codeAt(this.index))) {
      let end = this.index
      // 往后吃完所有名字字符，按码点前进
      while (isNamePart(this.codeAt(end)))
        end += this.codeAt(end) > 0xFFFF ? 2 : 1
      fail('XH_EXPR_INVALID_NUMBER', start, end)
    }
    return { kind: 'number', value: this.source.slice(start, this.index), start, end: this.index }
  }

  /** 读一个反斜杠转义并返回它代表的字符：反引号名字里只允许转义反引号与反斜杠；字符串里还允许 \uXXXX 和 \n \r \t 及引号。 */
  private readEscape(context: 'string' | 'name'): string {
    const start = this.index
    const marker = this.source[start + 1]
    // 反斜杠是最后一个字符：后面没东西了，按未闭合处理
    if (marker === undefined)
      fail('XH_EXPR_UNTERMINATED_STRING', start, this.source.length)
    // 在反引号名字里
    if (context === 'name') {
      // 名字里只有这两种转义合法
      if (marker === '`' || marker === '\\') {
        this.index += 2
        return marker
      }
      fail('XH_EXPR_INVALID_ESCAPE', start, start + 2)
    }
    // 字符串里的 `\uXXXX`：必须跟四位十六进制
    if (marker === 'u') {
      const hex = this.source.slice(start + 2, start + 6)
      // 不是四位十六进制
      if (!HEX4.test(hex))
        fail('XH_EXPR_INVALID_ESCAPE', start, Math.min(start + 6, this.source.length))
      this.index += 6
      return String.fromCharCode(Number.parseInt(hex, 16))
    }
    // 简单转义表里查
    const simple = SIMPLE_ESCAPES[marker]
    // 不认识的转义
    if (simple === undefined)
      fail('XH_EXPR_INVALID_ESCAPE', start, start + 2)
    this.index += 2
    return simple
  }

  /** 读引号字符串：以 `quote` 开头，到同样的引号结束，里面支持转义。 */
  private readString(quote: string): Token {
    const start = this.index
    this.index += 1
    let value = ''
    // 逐字符读到结束引号为止
    for (;;) {
      const char = this.source[this.index]
      // 到末尾都没遇到结束引号
      if (char === undefined)
        fail('XH_EXPR_UNTERMINATED_STRING', start, this.source.length)
      // 遇到结束引号：字符串结束
      if (char === quote) {
        this.index += 1
        return { kind: 'string', value, start, end: this.index }
      }
      // 反斜杠：读转义，替换成它代表的字符
      if (char === '\\') {
        value += this.readEscape('string')
        continue
      }
      value += char
      this.index += 1
    }
  }

  /** 读反引号括起的标识符：用于名字里含空格、点号或与关键字重名的字段；空名字不合法。 */
  private readQuotedName(): Token {
    const start = this.index
    this.index += 1
    let value = ''
    // 逐字符读到结束反引号为止
    for (;;) {
      const char = this.source[this.index]
      // 到末尾都没遇到结束反引号
      if (char === undefined)
        fail('XH_EXPR_UNTERMINATED_STRING', start, this.source.length)
      // 遇到结束反引号：名字结束
      if (char === '`') {
        this.index += 1
        // 空名字（两个反引号）不合法
        if (value === '')
          fail('XH_EXPR_INVALID_IDENTIFIER', start, this.index)
        return { kind: 'quoted', value, start, end: this.index }
      }
      // 反斜杠：读转义
      if (char === '\\') {
        value += this.readEscape('name')
        continue
      }
      value += char
      this.index += 1
    }
  }

  /** 读普通标识符：从起始字符起吃完所有名字字符，按码点前进。 */
  private readName(): Token {
    const start = this.index
    // 一路吃到不是名字字符为止
    while (isNamePart(this.codeAt(this.index)))
      this.index += this.codeAt(this.index) > 0xFFFF ? 2 : 1
    return { kind: 'name', value: this.source.slice(start, this.index), start, end: this.index }
  }
}

class Parser {
  private readonly tokens: readonly Token[]
  private readonly maxDepth: number
  private readonly depths = new Map<ExpressionNode, number>()
  private position = 0
  private nesting = 0

  constructor(tokens: readonly Token[], maxDepth: number) {
    this.tokens = tokens
    this.maxDepth = maxDepth
  }

  /** 取当前记号，不前进。 */
  private peek(): Token {
    return this.tokens[this.position]!
  }

  /** 取当前记号并前进；已在结束记号上就不再前进，保证 `peek` 永远有记号可读。 */
  private advance(): Token {
    const token = this.tokens[this.position]!
    // 结束记号不前进
    if (token.kind !== 'end')
      this.position += 1
    return token
  }

  /** 当前记号是不是指定的运算符或标点。 */
  private isPunct(value: string): boolean {
    const token = this.peek()
    return token.kind === 'punct' && token.value === value
  }

  /** 报「不该出现这个记号」：到了末尾报意外结束，否则报意外记号（标点和名字附上文本）。 */
  private unexpected(token: Token): never {
    // 表达式在这里意外结束
    if (token.kind === 'end')
      fail('XH_EXPR_UNEXPECTED_END', token.start, token.end)
    const data: Record<string, string> = { kind: token.kind }
    // 标点与名字把原文带进问题数据，便于提示
    if (token.kind === 'punct' || token.kind === 'name')
      data.token = token.value
    return fail('XH_EXPR_UNEXPECTED_TOKEN', token.start, token.end, data)
  }

  /** 要求当前记号是指定的标点并前进，不是则报意外记号。 */
  private expect(value: string): Token {
    const token = this.advance()
    // 不是期望的标点
    if (token.kind !== 'punct' || token.value !== value)
      this.unexpected(token)
    return token
  }

  /** 登记新建的节点：深度取子节点最大深度加一，超过上限报过深，然后冻结节点。 */
  private make<T extends ExpressionNode>(node: T, children: readonly ExpressionNode[]): T {
    let depth = 1
    // 取最深的子节点
    for (const child of children)
      depth = Math.max(depth, this.depths.get(child)! + 1)
    // 树太深
    if (depth > this.maxDepth)
      fail('XH_EXPR_TOO_DEEP', node.start, node.end)
    this.depths.set(node, depth)
    return Object.freeze(node)
  }

  /** 进入一层递归下降；嵌套达到上限就报过深，防止恶意输入撑爆调用栈，退出时无论成败都还原计数。 */
  private nest<T>(read: () => T): T {
    // 嵌套已到上限：问题标在当前记号上
    if (this.nesting >= this.maxDepth) {
      const token = this.peek()
      fail('XH_EXPR_TOO_DEEP', token.start, token.end)
    }
    this.nesting += 1
    // 无论成败离开时都要还原嵌套计数
    try {
      return read()
    }
    finally {
      this.nesting -= 1
    }
  }

  /** 解析整条表达式：先读一个条件表达式，之后必须正好到结束记号。 */
  parseRoot(): ExpressionNode {
    const ast = this.nest(() => this.parseConditional())
    const rest = this.peek()
    // 表达式读完后还有多余记号
    if (rest.kind !== 'end')
      this.unexpected(rest)
    return ast
  }

  /** 条件表达式 `test ? a : b`：优先级最低、右结合，两个分支各自还可以是条件表达式。 */
  private parseConditional(): ExpressionNode {
    const test = this.parseOr()
    // 后面没有 `?`：不是条件表达式，直接返回
    if (!this.isPunct('?'))
      return test
    this.advance()
    const consequent = this.nest(() => this.parseConditional())
    this.expect(':')
    const alternate = this.nest(() => this.parseConditional())
    return this.make({ type: 'Conditional', test, consequent, alternate, start: test.start, end: alternate.end }, [test, consequent, alternate])
  }

  /** 逻辑或 `||`：左结合，操作数是逻辑与。 */
  private parseOr(): ExpressionNode {
    let left = this.parseAnd()
    // 每遇到一个 `||` 就把已读的左边与新读的右边合成一个节点
    while (this.isPunct('||')) {
      this.advance()
      const right = this.parseAnd()
      left = this.make({ type: 'Logical', operator: '||', left, right, start: left.start, end: right.end }, [left, right])
    }
    return left
  }

  /** 逻辑与 `&&`：左结合，操作数是相等比较。 */
  private parseAnd(): ExpressionNode {
    let left = this.parseEquality()
    // 每遇到一个 `&&` 就合成一个节点
    while (this.isPunct('&&')) {
      this.advance()
      const right = this.parseEquality()
      left = this.make({ type: 'Logical', operator: '&&', left, right, start: left.start, end: right.end }, [left, right])
    }
    return left
  }

  /** 比较类运算：读左操作数、一个运算符、右操作数；同一级的比较不能连写（`a < b < c` 无意义）。 */
  private parseComparison(operators: ReadonlySet<string>, operand: () => ExpressionNode): ExpressionNode {
    const left = operand()
    const token = this.peek()
    // 后面不是本级的运算符：不构成比较，直接返回左操作数
    if (token.kind !== 'punct' || !operators.has(token.value))
      return left
    this.advance()
    const right = operand()
    const node = this.make({ type: 'Binary', operator: token.value as BinaryOperator, left, right, start: left.start, end: right.end }, [left, right])
    const after = this.peek()
    // 紧跟着又是本级运算符：链式比较不合法
    if (after.kind === 'punct' && operators.has(after.value))
      fail('XH_EXPR_CHAINED_COMPARISON', after.start, after.end)
    return node
  }

  /** 相等比较 `==` `!=`，操作数是大小比较。 */
  private parseEquality(): ExpressionNode {
    return this.parseComparison(EQUALITY_OPERATORS, () => this.parseRelational())
  }

  /** 大小比较 `<` `<=` `>` `>=`，操作数是加减。 */
  private parseRelational(): ExpressionNode {
    return this.parseComparison(RELATIONAL_OPERATORS, () => this.parseAdditive())
  }

  /** 加减 `+` `-`：左结合，操作数是乘除。 */
  private parseAdditive(): ExpressionNode {
    let left = this.parseMultiplicative()
    // 每遇到一个加减号就合成一个节点
    while (this.isPunct('+') || this.isPunct('-')) {
      const operator = this.advance().value as BinaryOperator
      const right = this.parseMultiplicative()
      left = this.make({ type: 'Binary', operator, left, right, start: left.start, end: right.end }, [left, right])
    }
    return left
  }

  /** 乘除取余 `*` `/` `%`：左结合，操作数是一元运算。 */
  private parseMultiplicative(): ExpressionNode {
    let left = this.parseUnary()
    // 每遇到一个乘除号就合成一个节点
    while (this.isPunct('*') || this.isPunct('/') || this.isPunct('%')) {
      const operator = this.advance().value as BinaryOperator
      const right = this.parseUnary()
      left = this.make({ type: 'Binary', operator, left, right, start: left.start, end: right.end }, [left, right])
    }
    return left
  }

  /** 一元运算 `-` `!`：可以连续叠加（`--a`、`!!a`），后面是更紧的后缀表达式。 */
  private parseUnary(): ExpressionNode {
    // 是前缀运算符：递归读后面的操作数
    if (this.isPunct('-') || this.isPunct('!')) {
      const token = this.advance()
      const argument = this.nest(() => this.parseUnary())
      return this.make({ type: 'Unary', operator: token.value as '-' | '!', argument, start: token.start, end: argument.end }, [argument])
    }
    return this.parsePostfix()
  }

  /** 后缀链：基本表达式后面可以接任意多个 `.成员`、`[下标]`；紧跟 `(` 说明被调用者不是函数名，报错。 */
  private parsePostfix(): ExpressionNode {
    let node = this.parsePrimary()
    // 循环读后缀，直到后面不再是后缀
    for (;;) {
      // `.` 成员访问：后面必须是名字或反引号名字
      if (this.isPunct('.')) {
        this.advance()
        const name = this.advance()
        // 点号后不是名字
        if (name.kind !== 'name' && name.kind !== 'quoted')
          this.unexpected(name)
        node = this.make({ type: 'Member', object: node, property: name.value, start: node.start, end: name.end }, [node])
      }
      // `[` 下标：里面是完整的条件表达式，必须以 `]` 结束
      else if (this.isPunct('[')) {
        this.advance()
        const index = this.nest(() => this.parseConditional())
        const close = this.expect(']')
        node = this.make({ type: 'Index', object: node, index, start: node.start, end: close.end }, [node, index])
      }
      // `(`：只有函数名后才能直接调用，这里是成员、下标或括号结果后接 `(`
      else if (this.isPunct('(')) {
        const token = this.peek()
        fail('XH_EXPR_INVALID_CALLEE', node.start, token.end)
      }
      // 不再是后缀：结束
      else {
        return node
      }
    }
  }

  /** 读以 `close` 结尾的逗号分隔列表（数组元素或函数实参），允许空列表，不允许尾逗号；返回元素与结束符的结束位置。 */
  private parseList(close: string): { items: ExpressionNode[], end: number } {
    const items: ExpressionNode[] = []
    // 不是紧接结束符（空列表）：逐个读元素
    if (!this.isPunct(close)) {
      for (;;) {
        items.push(this.nest(() => this.parseConditional()))
        // 元素后不是逗号：列表读完
        if (!this.isPunct(','))
          break
        this.advance()
      }
    }
    const end = this.expect(close).end
    return { items, end }
  }

  /** 基本表达式：数字、字符串、反引号标识符、名字（关键字、函数调用或标识符）、括号分组、数组字面量。 */
  private parsePrimary(): ExpressionNode {
    const token = this.advance()
    // 按记号类型决定是哪种基本表达式
    switch (token.kind) {
      case 'number': {
        const parsed = parseNumberText(token.value)
        // 数字太大超出十进制范围
        if (!(parsed instanceof ExprNumber))
          fail('XH_EXPR_NUMBER_OVERFLOW', token.start, token.end)
        return this.make({ type: 'Number', value: parsed.toString(), start: token.start, end: token.end }, [])
      }
      case 'string':
        return this.make({ type: 'Literal', value: token.value, start: token.start, end: token.end }, [])
      case 'quoted':
        return this.make<IdentifierNode>({ type: 'Identifier', name: token.value, start: token.start, end: token.end }, [])
      case 'name': {
        // 名字是关键字（区分大小写）：是 `true` / `false` / `null` 字面量
        if (Object.hasOwn(KEYWORDS, token.value))
          return this.make({ type: 'Literal', value: KEYWORDS[token.value] as null | boolean, start: token.start, end: token.end }, [])
        // 名字后紧跟 `(`：函数调用
        if (this.isPunct('('))
          return this.parseCall(token)
        // 否则是普通标识符
        return this.make<IdentifierNode>({ type: 'Identifier', name: token.value, start: token.start, end: token.end }, [])
      }
      case 'punct':
        // `(`：括号分组，不产生新节点，只返回内部表达式
        if (token.value === '(') {
          const inner = this.nest(() => this.parseConditional())
          this.expect(')')
          return inner
        }
        // `[`：数组字面量
        if (token.value === '[') {
          const { items, end } = this.parseList(']')
          return this.make({ type: 'Array', elements: Object.freeze(items), start: token.start, end }, items)
        }
        // 其余标点（如孤立的运算符或 `)`）不能开头
        return this.unexpected(token)
      default:
        return this.unexpected(token)
    }
  }

  /** 函数调用：函数名后读括号里的实参列表。 */
  private parseCall(name: Token): ExpressionNode {
    // 函数名必须以字母或下划线开头，其余只能是字母、数字、下划线（ASCII）
    if (!FUNCTION_NAME.test(name.value))
      fail('XH_EXPR_INVALID_CALLEE', name.start, name.end)
    this.advance()
    const { items, end } = this.parseList(')')
    return this.make({ type: 'Call', callee: name.value, arguments: Object.freeze(items), start: name.start, end }, items)
  }
}

/** 把源码解析成语法树。从不抛异常；选项不是正整数时抛 `TypeError`。 */
export function parse(source: string, options: ParseOptions = {}): ParseResult {
  const maxLength = readLimit(options.maxLength, DEFAULT_LIMITS.maxLength, 'maxLength')
  const maxDepth = readLimit(options.maxDepth, DEFAULT_LIMITS.maxDepth, 'maxDepth')
  // 源码超过长度上限
  if (source.length > maxLength)
    return { ok: false, issue: createIssue('XH_EXPR_TOO_LONG', 0, source.length, { max: maxLength }) }
  // 词法与语法分析里的错误都以 `ParseFailure` 抛出，在这里统一接住
  try {
    const tokens = new Lexer(source).run()
    // 只有结束记号：源码是空的（或只有空白）
    if (tokens.length === 1)
      return { ok: false, issue: createIssue('XH_EXPR_EMPTY', 0, source.length) }
    const ast = new Parser(tokens, maxDepth).parseRoot()
    return { ok: true, ast }
  }
  catch (error) {
    // 认得的解析失败转成失败结果，其他异常是真正的 bug，继续上抛
    if (error instanceof ParseFailure)
      return { ok: false, issue: error.issue }
    throw error
  }
}
