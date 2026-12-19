/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/core/json —— JSON 值的类型与纯函数：普通对象判断、合法性检查、深拷贝、按值比较、深冻结、
// 按路径读写、路径前缀、路径的文字形式与解析、JSON Pointer 片段与变化路径、带出错位置的 JSON 文本解析。零依赖。

/** JSON 原始值。 */
export type JsonPrimitive = string | number | boolean | null

/** JSON 数组。 */
export type JsonArray = readonly JsonValue[]

/** JSON 对象。 */
export interface JsonObject {
  readonly [key: string]: JsonValue
}

/** 任意 JSON 值。 */
export type JsonValue = JsonPrimitive | JsonArray | JsonObject

/** 判断是否为原型为 Object.prototype 或 null 的普通对象（数组不算）。 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  // 不是对象、是 null 或数组：都不算普通对象
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false
  const proto = Object.getPrototypeOf(value) as unknown
  return proto === Object.prototype || proto === null
}

/**
 * 查找值中第一处不是 JSON 的位置，返回其 JSON Pointer（以 pointer 为前缀）；整体合法时返回 undefined。
 * 非有限数字、undefined、函数、symbol、bigint、非普通对象与循环引用都视为非法；同一对象被多处引用不算循环。
 */
export function findJsonViolation(value: unknown, pointer = ''): string | undefined {
  return visit(value, pointer, new Set())
}

/** 判断是否为合法 JSON 值，判定与 findJsonViolation 相同。 */
export function isJsonValue(value: unknown): value is JsonValue {
  return findJsonViolation(value) === undefined
}

/** 找第一个不是合法 JSON 的值，返回它的路径；全部合法返回 undefined。ancestors 记录当前这条链上的容器，用来识别循环引用。 */
function visit(value: unknown, pointer: string, ancestors: Set<object>): string | undefined {
  // 字符串、布尔、null 都是合法 JSON 原始值
  if (value === null || typeof value === 'string' || typeof value === 'boolean')
    return undefined
  // 数字要有限：NaN 与无穷写不进 JSON
  if (typeof value === 'number')
    return Number.isFinite(value) ? undefined : pointer
  // 数组：逐项往下查
  if (Array.isArray(value)) {
    // 当前链上已经出现过这个数组：循环引用
    if (ancestors.has(value))
      return pointer
    ancestors.add(value)
    for (let index = 0; index < value.length; index++) {
      const found = visit(value[index], appendJsonPointer(pointer, index), ancestors)
      // 某一项里查到了问题：原样往上交
      if (found !== undefined)
        return found
    }
    // 这个数组查完了，退出这条链；同一个数组被兄弟位置共用不算循环
    ancestors.delete(value)
    return undefined
  }
  // 普通对象：逐个自有键往下查
  if (isPlainObject(value)) {
    // 当前链上已经出现过这个对象：循环引用
    if (ancestors.has(value))
      return pointer
    ancestors.add(value)
    for (const key of Object.keys(value)) {
      const found = visit(value[key], appendJsonPointer(pointer, key), ancestors)
      // 某个成员里查到了问题：原样往上交
      if (found !== undefined)
        return found
    }
    ancestors.delete(value)
    return undefined
  }
  // 剩下的（undefined、函数、Date、类实例等）都不是 JSON
  return pointer
}

/** 在 JSON Pointer 后追加一个片段，片段里的 ~ 与 / 按规范转义。 */
export function appendJsonPointer(pointer: string, token: string | number): string {
  return `${pointer}/${String(token).replace(/~/g, '~0').replace(/\//g, '~1')}`
}

/** 深拷贝 JSON 值，结果不与输入共享任何对象或数组。 */
export function cloneJson<T extends JsonValue>(value: T): T {
  // 原始值没有可共享的引用，原样返回
  if (value === null || typeof value !== 'object')
    return value
  // 数组：逐项拷贝
  if (Array.isArray(value))
    return value.map(item => cloneJson(item)) as unknown as T
  const result: Record<string, JsonValue> = {}
  // 对象：逐个自有键拷贝
  for (const key of Object.keys(value))
    result[key] = cloneJson((value as JsonObject)[key] as JsonValue)
  return result as T
}

/** 深冻结对象与数组并返回同一个值；已冻结的对象视为整体已冻结，不再进入。 */
export function deepFreeze<T>(value: T): T {
  // 只冻结还没冻结的对象；已冻结的当作整体已处理，不再往里走
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    // 逐个自有成员往下冻结
    for (const key of Object.keys(value))
      deepFreeze((value as Record<string, unknown>)[key])
  }
  return value
}

/** 按值比较两个 JSON 值；对象比较与键顺序无关，数组与对象不相等，两个 undefined 相等。 */
export function jsonEquals(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  // 同一个引用或同一个原始值
  if (a === b)
    return true
  // 有一边是 undefined 或 null（且不是同一个）：不相等
  if (a === undefined || b === undefined || a === null || b === null)
    return false
  // 有一边是原始值：不相等
  if (typeof a !== 'object' || typeof b !== 'object')
    return false
  // 至少一边是数组：必须两边都是数组、长度相同，再逐项比较
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false
    return a.every((item, index) => jsonEquals(item, b[index]))
  }
  const objectA = a as JsonObject
  const objectB = b as JsonObject
  const keysA = Object.keys(objectA)
  // 键的个数不同就不相等；个数相同再逐键比较值
  if (keysA.length !== Object.keys(objectB).length)
    return false
  return keysA.every(key => Object.hasOwn(objectB, key) && jsonEquals(objectA[key], objectB[key]))
}

/** JSON 路径的一段：字符串只进入普通对象的自有键，数字只进入数组下标。 */
export type JsonPathSegment = string | number

/** JSON 路径；空路径指根。 */
export type JsonPath = readonly JsonPathSegment[]

/** 路径读写失败的原因。 */
export type JsonPathErrorCode = 'invalid-path' | 'path-not-found' | 'invalid-value'

/** 路径读写失败时抛出，message 即 code。 */
export class JsonPathError extends Error {
  readonly code: JsonPathErrorCode
  readonly path: JsonPath

  constructor(code: JsonPathErrorCode, path: JsonPath) {
    super(code)
    this.name = 'JsonPathError'
    this.code = code
    this.path = path
  }
}

/** setJsonAt 的选项。 */
export interface SetJsonOptions {
  /** 中间缺少的对象键按空对象补齐；缺省为 false，缺少时抛 path-not-found。缺少的那段之后不能再有数组下标。 */
  readonly createMissing?: boolean
}

/** setJsonAt 的结果：新根与写入前路径处的值（原先不存在时为 undefined）。 */
export interface SetJsonResult<T extends JsonValue> {
  readonly root: T
  readonly previous: JsonValue | undefined
}

const PROTOTYPE_KEYS: readonly string[] = ['__proto__', 'prototype', 'constructor']

/** 校验路径：必须是数组，数字段是非负安全整数，字符串段不能是原型相关的键；不合格抛 invalid-path。 */
function checkPath(path: JsonPath): void {
  // 路径本身不是数组
  if (!Array.isArray(path))
    throw new JsonPathError('invalid-path', path)
  // 逐段检查：数字段必须是可用的数组下标，字符串段不能碰原型链
  for (const segment of path) {
    const valid = typeof segment === 'number'
      ? Number.isSafeInteger(segment) && segment >= 0
      : typeof segment === 'string' && !PROTOTYPE_KEYS.includes(segment)
    // 有一段不合格
    if (!valid)
      throw new JsonPathError('invalid-path', path)
  }
}

/** 取一段对应的子值；这一段在 node 上不存在时 found 为 false。 */
// 数字段：node 是数组且下标没越界才算找到
function childAt(node: JsonValue | undefined, segment: JsonPathSegment): { found: boolean, value: JsonValue | undefined } {
  // 数字段只能走数组，其余情况都当作没找到
  if (typeof segment === 'number') {
    if (Array.isArray(node) && segment < node.length)
      return { found: true, value: (node as JsonArray)[segment] }
  }
  // 字符串段：node 是普通对象且这个键是它自己的
  else if (isPlainObject(node) && Object.hasOwn(node, segment)) {
    return { found: true, value: (node as JsonObject)[segment] }
  }
  return { found: false, value: undefined }
}

/** 读取路径处的值；路径不存在时为 undefined，路径本身不合法（负数、小数、原型键）时抛 invalid-path。 */
export function getJsonAt(root: JsonValue | undefined, path: JsonPath): JsonValue | undefined {
  checkPath(path)
  let node = root
  // 沿路径一段一段往下走
  for (const segment of path) {
    const next = childAt(node, segment)
    // 中途某一段不存在：整条路径不存在
    if (!next.found)
      return undefined
    node = next.value
  }
  return node
}

/**
 * 以不修改原值的方式在路径处写入 value，返回新根与原值；未改动的部分沿用原引用，写入的 value 不做拷贝。
 * value 为 undefined 时删除对象键；数组项只能按已有下标替换，删除与插入数组项不归这里。
 * 没有变化时返回传入的同一个根。路径为空或不合法抛 invalid-path，路径不存在抛 path-not-found，
 * value 不是 JSON 或想用 undefined 删除数组项抛 invalid-value。
 */
export function setJsonAt<T extends JsonValue>(root: T, path: JsonPath, value: JsonValue | undefined, options: SetJsonOptions = {}): SetJsonResult<T> {
  checkPath(path)
  // 空路径是整个根，这里不支持替换根
  if (path.length === 0)
    throw new JsonPathError('invalid-path', path)
  // 要写入的值本身必须是合法 JSON
  if (value !== undefined && findJsonViolation(value) !== undefined)
    throw new JsonPathError('invalid-value', path)

  // chain[i] 是走到第 i 段之前所在的节点；先沿路径找到父节点，同时记下每一层，供稍后自下而上重建
  const chain: (JsonValue | undefined)[] = [root]
  let missingFrom: number | undefined
  // 逐层走到倒数第二段（最后一段留给下面单独处理）
  for (let depth = 0; depth < path.length - 1; depth++) {
    const segment = path[depth]!
    // 前面已经有缺失的中间层：后面各层都是待创建的新对象
    if (missingFrom !== undefined) {
      // 缺失的中间层要靠创建对象补，没法凭空补出数组
      if (typeof segment === 'number')
        throw new JsonPathError('path-not-found', path)
      chain.push(undefined)
      continue
    }
    const next = childAt(chain[depth], segment)
    // 这一层存在：继续往下
    if (next.found) {
      chain.push(next.value)
      continue
    }
    // 这一层不存在：只有开了 createMissing、这一段是对象键、且父节点是对象，才允许补出来；否则路径不存在
    if (!options.createMissing || typeof segment === 'number' || !isPlainObject(chain[depth]))
      throw new JsonPathError('path-not-found', path)
    missingFrom = depth
    chain.push(undefined)
  }

  const last = path[path.length - 1]!
  const parent = chain[chain.length - 1]
  let previous: JsonValue | undefined
  // 最后一段的前面有缺失层：最终要在新建的对象上写键
  if (missingFrom !== undefined) {
    // 最后一段是数组下标：新建的中间层是对象，没有下标可写
    if (typeof last === 'number')
      throw new JsonPathError('path-not-found', path)
    // 要删除的键所在的层都不存在：没有变化
    if (value === undefined)
      return { root, previous: undefined }
  }
  // 最后一段是数组下标
  else if (typeof last === 'number') {
    // 父节点必须是数组且下标已存在；这里不负责追加
    if (!Array.isArray(parent) || last >= parent.length)
      throw new JsonPathError('path-not-found', path)
    // 数组项不能用 undefined 删除
    if (value === undefined)
      throw new JsonPathError('invalid-value', path)
    previous = (parent as JsonArray)[last]
    // 新值与原值相同：没有变化，原样返回根
    if (jsonEquals(previous, value))
      return { root, previous }
  }
  // 最后一段是对象键
  else {
    // 父节点必须是对象
    if (!isPlainObject(parent))
      throw new JsonPathError('path-not-found', path)
    const existed = Object.hasOwn(parent, last)
    previous = existed ? (parent as JsonObject)[last] : undefined
    // 没有变化：键已存在且写入相同的值，或键本来就不存在又要删除
    if (existed ? value !== undefined && jsonEquals(previous, value) : value === undefined)
      return { root, previous }
  }

  let child: JsonValue | undefined = value
  // 自下而上重建：每一层复制一份并换上新的子节点，没碰过的分支沿用原引用
  for (let depth = path.length - 1; depth >= 0; depth--) {
    const segment = path[depth]!
    const node = chain[depth]
    // 这一层是数组：复制后替换对应下标
    if (typeof segment === 'number') {
      const copy = (node as JsonArray).slice()
      copy[segment] = child!
      child = copy
      continue
    }
    const copy: Record<string, JsonValue> = { ...(node as JsonObject | undefined) }
    // 子节点是 undefined 表示删除这个键（只会出现在最底层）
    if (child === undefined)
      delete copy[segment]
    else
      copy[segment] = child
    child = copy
  }
  return { root: child as T, previous }
}

/** 判断 prefix 是否为 path 的前缀（含相等）。 */
export function isJsonPathPrefix(path: JsonPath, prefix: JsonPath): boolean {
  return prefix.length <= path.length && prefix.every((segment, index) => path[index] === segment)
}

const IDENTIFIER = /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u
const IDENTIFIER_AT = /[\p{ID_Start}$_][\p{ID_Continue}$]*/uy
const INDEX = /^(?:0|[1-9]\d*)$/

/**
 * 把路径写成便于阅读的文字，如 lines[1].price；以 $ 开头的标识符照写（$page），
 * 不是标识符的键写成 ["a b"]，空路径为空串。parseJsonPath 是它的逆运算。
 */
export function formatJsonPath(path: JsonPath): string {
  let text = ''
  // 逐段拼接
  for (const segment of path) {
    // 数字段写成 [下标]
    if (typeof segment === 'number')
      text += `[${segment}]`
    else if (IDENTIFIER.test(segment))
      text += text === '' ? segment : `.${segment}`
    else
      text += `[${JSON.stringify(segment)}]`
  }
  return text
}

/**
 * 把 formatJsonPath 写出的文字解析回路径，二者互逆：parseJsonPath(formatJsonPath(path)) 与 path 相同。
 * 文法：首段是标识符或方括号段，其后每段是「. 标识符」或方括号段；方括号里是不带前导零的非负整数（数组下标），
 * 或 JSON 字符串（对象键，如 ["a b"]、["1a"]）。标识符同 JavaScript（含中文与 $、_ 开头）。
 * 空串解析为空路径。文法不符、下标超出安全整数、出现 __proto__ / prototype / constructor 时抛 invalid-path。
 */
export function parseJsonPath(text: string): JsonPathSegment[] {
  const path = scanJsonPath(text)
  // 文法不符：不合法的路径
  if (path === undefined)
    throw new JsonPathError('invalid-path', [])
  return path
}

/** 判断文字是不是合法的路径写法（与 parseJsonPath 同一文法），不抛异常；空串算合法（指根）。 */
export function isJsonPathText(text: string): boolean {
  return scanJsonPath(text) !== undefined
}

/** 把路径文字扫描成路径段；任何文法不符都返回 undefined，由调用方转成抛错。 */
function scanJsonPath(text: string): JsonPathSegment[] | undefined {
  // 不是字符串
  if (typeof text !== 'string')
    return undefined
  const path: JsonPathSegment[] = []
  let at = 0
  // 一段一段往后读，at 是当前位置
  while (at < text.length) {
    const char = text[at]
    // 方括号段：下标 [3] 或带引号的键 ["a b"]
    if (char === '[') {
      const close = text[at + 1] === '"' ? closingQuote(text, at + 2) : text.indexOf(']', at + 1)
      // 方括号没有收尾
      if (close < 0)
        return undefined
      // 带引号的键：收尾引号后面必须紧跟 ]
      if (text[at + 1] === '"') {
        if (text[close + 1] !== ']')
          return undefined
        let key: unknown
        // 用 JSON.parse 还原键里的转义
        try {
          key = JSON.parse(text.slice(at + 1, close + 1))
        }
        catch {
          return undefined
        }
        // 键必须是字符串，且不能是原型相关的键
        if (typeof key !== 'string' || PROTOTYPE_KEYS.includes(key))
          return undefined
        path.push(key)
        at = close + 2
      }
      else {
        const digits = text.slice(at + 1, close)
        const index = Number(digits)
        // 下标必须是不带前导零的非负整数，且在安全整数范围内
        if (!INDEX.test(digits) || !Number.isSafeInteger(index))
          return undefined
        path.push(index)
        at = close + 1
      }
      continue
    }
    // 不是方括号段：是标识符段
    if (path.length > 0) {
      // 第一段之后的标识符段必须以 . 引出
      if (char !== '.')
        return undefined
      at++
    }
    IDENTIFIER_AT.lastIndex = at
    const match = IDENTIFIER_AT.exec(text)
    // 必须是合法标识符，且不能是原型相关的键
    if (!match || PROTOTYPE_KEYS.includes(match[0]))
      return undefined
    path.push(match[0])
    at += match[0].length
  }
  return path
}

/** 从 from 起找 JSON 字符串的收尾引号，跳过反斜杠转义；找不到时为 -1。 */
function closingQuote(text: string, from: number): number {
  // 逐字符找
  for (let i = from; i < text.length; i++) {
    // 遇到反斜杠：跳过它后面被转义的那个字符
    if (text[i] === '\\')
      i++
    else if (text[i] === '"')
      return i
  }
  return -1
}

/**
 * 列出两个 JSON 值之间发生变化的最小路径集合：对象逐个自有键比较，等长数组逐项比较，
 * 其余不同（类型不同、长度变了的数组、原始值不同、一侧缺失）在该处整体报出；相等时为空数组。
 */
export function changedJsonPaths(before: JsonValue | undefined, after: JsonValue | undefined): JsonPath[] {
  const out: JsonPath[] = []
  collectChanges(before, after, [], out)
  return out
}

/** 收集 before 与 after 之间发生变化的最深路径，追加到 out。 */
function collectChanges(before: JsonValue | undefined, after: JsonValue | undefined, path: JsonPathSegment[], out: JsonPath[]): void {
  // 两边相等：这棵子树没有变化
  if (jsonEquals(before, after))
    return
  // 都是对象：按两边键的并集逐个比较
  if (isPlainObject(before) && isPlainObject(after)) {
    const a = before as JsonObject
    const b = after as JsonObject
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
      collectChanges(Object.hasOwn(a, key) ? a[key] : undefined, Object.hasOwn(b, key) ? b[key] : undefined, [...path, key], out)
    return
  }
  // 都是等长数组：按下标逐项比较
  if (Array.isArray(before) && Array.isArray(after) && before.length === after.length) {
    before.forEach((item, index) => collectChanges(item, after[index], [...path, index], out))
    return
  }
  // 其余情况（类型不同、原始值不同、数组长度变了）：整个节点算一处变化
  out.push(path)
}

/**
 * JSON 文本解析失败的原因：
 * - unexpected-end：文本在一个值写完之前就结束了（含空文本）；
 * - unexpected-token：这里出现了不该出现的字符（含末尾逗号、注释、单引号、值后面多出的内容）；
 * - invalid-string：字符串里有未转义的控制字符，或转义写法不对；
 * - invalid-number：数字写法不对（前导零、小数点或指数后面没有数字）。
 */
export type JsonTextErrorCode = 'unexpected-end' | 'unexpected-token' | 'invalid-string' | 'invalid-number'

/** parseJsonText 的结果：成功时是解析出的值，失败时是原因码与出错处。 */
export type JsonTextResult
  = | { readonly ok: true, readonly value: JsonValue }
    | {
      readonly ok: false
      readonly code: JsonTextErrorCode
      /** 出错处在文本里的下标，按 UTF-16 码元计。 */
      readonly offset: number
      /** 出错处的行号，从 1 起；\r\n、\n、\r 各算一次换行。 */
      readonly line: number
      /** 出错处的列号，从 1 起，按 UTF-16 码元计。 */
      readonly column: number
    }

/**
 * 按 RFC 8259 严格解析 JSON 文本，失败时给出原因码与出错处，不抛异常。
 * 接受的文本与 JSON.parse 完全相同：不认注释、末尾逗号、单引号、NaN 与开头的 BOM；__proto__ 键照样落成自有属性。
 */
export function parseJsonText(text: string): JsonTextResult {
  // 先让原生 JSON.parse 判定；成功就直接交出
  try {
    return { ok: true, value: JSON.parse(text) as JsonValue }
  }
  catch (error) {
    const failure = scanJsonText(text)
    // 原生解析失败却扫不出问题：不吞掉原始错误
    if (failure === undefined)
      throw error
    const { line, column } = textPosition(text, failure.offset)
    return { ok: false, code: failure.code, offset: failure.offset, line, column }
  }
}

/** locateJsonPath 找到的值：在文本里的起止，与起点的行列。 */
export interface JsonTextLocation {
  /** 值的第一个字符的下标，按 UTF-16 码元计。 */
  readonly start: number
  /** 值的最后一个字符之后的下标。 */
  readonly end: number
  /** 起点的行号，从 1 起；换行的算法同 parseJsonText。 */
  readonly line: number
  /** 起点的列号，从 1 起，按 UTF-16 码元计。 */
  readonly column: number
}

/**
 * 在 JSON 文本里找路径指向的值，给出它的起止与起点的行列，供编辑框把光标移过去。路径同 getJsonAt：对象键与数组下标，
 * 空路径指整个值。文本不是合法 JSON、路径走不通（键不存在、下标越界、往原始值里走）时为 undefined。
 * 对象里键重复时取最后一个，与 JSON.parse 一致。
 */
export function locateJsonPath(text: string, path: JsonPath): JsonTextLocation | undefined {
  // 文本不合法就没有位置可言
  if (!parseJsonText(text).ok)
    return undefined
  let start = skipJsonSpace(text, 0)
  // 沿路径逐段往里找每一段值的起点
  for (const segment of path) {
    const next = typeof segment === 'number' ? jsonItemStart(text, start, segment) : jsonMemberStart(text, start, segment)
    // 某一段走不通：键不存在、下标越界或往原始值里走
    if (next === undefined)
      return undefined
    start = next
  }
  return { start, end: skipJsonValue(text, start), ...textPosition(text, start) }
}

interface JsonTextFailure {
  readonly code: JsonTextErrorCode
  readonly offset: number
}

const CHAR_TAB = 0x09
const CHAR_LF = 0x0A
const CHAR_CR = 0x0D
const CHAR_SPACE = 0x20
const CHAR_QUOTE = 0x22
const CHAR_COMMA = 0x2C
const CHAR_MINUS = 0x2D
const CHAR_DOT = 0x2E
const CHAR_ZERO = 0x30
const CHAR_NINE = 0x39
const CHAR_COLON = 0x3A
const CHAR_BRACKET_OPEN = 0x5B
const CHAR_BACKSLASH = 0x5C
const CHAR_BRACKET_CLOSE = 0x5D
const CHAR_BRACE_OPEN = 0x7B
const CHAR_BRACE_CLOSE = 0x7D
const SIMPLE_ESCAPES = '"\\/bfnrt'
const LITERALS = ['true', 'false', 'null']

/** 是否十进制数字字符。 */
function isDigit(char: number): boolean {
  return char >= CHAR_ZERO && char <= CHAR_NINE
}

/** 是否十六进制数字字符。 */
function isHexDigit(char: number): boolean {
  return isDigit(char) || (char >= 0x41 && char <= 0x46) || (char >= 0x61 && char <= 0x66)
}

/** 从头扫一遍 JSON 文本，返回第一处不合文法的地方；文本合法时为 undefined。用显式的栈，不递归。 */
function scanJsonText(text: string): JsonTextFailure | undefined {
  const length = text.length
  const closers: number[] = []
  let at = 0
  const fail = (code: JsonTextErrorCode, offset = at): JsonTextFailure => ({ code, offset })
  const endOr = (code: JsonTextErrorCode): JsonTextFailure => fail(at >= length ? 'unexpected-end' : code)
  // 跳过空白，只认 JSON 规定的四种。
  const skipSpace = (): void => {
    // 逐字符前进，遇到非空白就停
    while (at < length) {
      const char = text.charCodeAt(at)
      // 不是 JSON 空白
      if (char !== CHAR_SPACE && char !== CHAR_TAB && char !== CHAR_LF && char !== CHAR_CR)
        return
      at++
    }
  }
  // 扫一个字符串，at 从开头的引号起，成功后停在收尾引号之后。
  const scanString = (): JsonTextFailure | undefined => {
    at++
    // 逐字符读到收尾引号为止
    while (at < length) {
      const char = text.charCodeAt(at)
      // 遇到收尾引号：字符串结束
      if (char === CHAR_QUOTE) {
        at++
        return undefined
      }
      // 字符串里不允许出现未转义的控制字符
      if (char < CHAR_SPACE)
        return fail('invalid-string')
      // 转义序列
      if (char === CHAR_BACKSLASH) {
        at++
        // 反斜杠是最后一个字符：文本被截断
        if (at >= length)
          return fail('unexpected-end')
        // \u 转义：后面必须跟四位十六进制
        if (text[at] === 'u') {
          for (let digit = 1; digit <= 4; digit++) {
            // 四位还没读完文本就没了
            if (at + digit >= length)
              return fail('unexpected-end', length)
            // 不是十六进制数字
            if (!isHexDigit(text.charCodeAt(at + digit)))
              return fail('invalid-string', at + digit)
          }
          at += 5
          continue
        }
        // 其余转义只允许 " \ / b f n r t
        if (!SIMPLE_ESCAPES.includes(text[at]!))
          return fail('invalid-string')
      }
      at++
    }
    return fail('unexpected-end')
  }
  // 至少读一位数字。
  const scanDigits = (): JsonTextFailure | undefined => {
    // 第一个字符就不是数字：文本结束了算 unexpected-end，否则是数字写错
    if (!isDigit(text.charCodeAt(at)))
      return endOr('invalid-number')
    // 把连续的数字读完
    while (isDigit(text.charCodeAt(at)))
      at++
    return undefined
  }
  // 扫一个数字：可选负号、整数部分、可选小数、可选指数。
  const scanNumber = (): JsonTextFailure | undefined => {
    // 可选的负号
    if (text.charCodeAt(at) === CHAR_MINUS)
      at++
    // 整数部分以 0 开头
    if (text.charCodeAt(at) === CHAR_ZERO) {
      at++
      // 0 后面不能再跟数字（不允许前导零）
      if (isDigit(text.charCodeAt(at)))
        return fail('invalid-number')
    }
    else {
      // 否则整数部分至少一位数字
      const failure = scanDigits()
      if (failure !== undefined)
        return failure
    }
    // 小数部分：点后至少一位数字
    if (text.charCodeAt(at) === CHAR_DOT) {
      at++
      const failure = scanDigits()
      if (failure !== undefined)
        return failure
    }
    // 指数部分：e 或 E，可带正负号，后面至少一位数字
    if (text[at] === 'e' || text[at] === 'E') {
      at++
      if (text[at] === '+' || text[at] === '-')
        at++
      return scanDigits()
    }
    return undefined
  }
  // 扫 true、false、null；按首字母选定要匹配的字面量，再逐字符核对。
  const scanLiteral = (): JsonTextFailure | undefined => {
    const literal = LITERALS.find(word => word[0] === text[at])
    // 首字母不属于任何字面量
    if (literal === undefined)
      return fail('unexpected-token')
    // 逐字符核对后面的部分
    for (let index = 1; index < literal.length; index++) {
      // 字面量写到一半文本就结束了
      if (at + index >= length)
        return fail('unexpected-end', length)
      // 字符对不上
      if (text[at + index] !== literal[index])
        return fail('unexpected-token', at + index)
    }
    at += literal.length
    return undefined
  }
  /** 对象里的「键 :」，停在冒号后面。 */
  const scanKey = (): JsonTextFailure | undefined => {
    skipSpace()
    // 键必须是字符串
    if (text.charCodeAt(at) !== CHAR_QUOTE)
      return endOr('unexpected-token')
    const failure = scanString()
    // 键字符串本身有问题
    if (failure !== undefined)
      return failure
    skipSpace()
    // 键后面必须是冒号
    if (text.charCodeAt(at) !== CHAR_COLON)
      return endOr('unexpected-token')
    at++
    return undefined
  }

  // 主循环：每轮读一个值；遇到容器就压栈后继续读它的第一个成员，读完一个值再去处理逗号与闭合
  for (;;) {
    skipSpace()
    // 该有值却到了文本末尾
    if (at >= length)
      return fail('unexpected-end')
    const char = text.charCodeAt(at)
    let failure: JsonTextFailure | undefined
    // 数组或对象的开头
    if (char === CHAR_BRACE_OPEN || char === CHAR_BRACKET_OPEN) {
      const closer = char === CHAR_BRACE_OPEN ? CHAR_BRACE_CLOSE : CHAR_BRACKET_CLOSE
      at++
      skipSpace()
      // 非空容器：压入它期待的收尾符；对象先读第一个键，之后进入下一轮读成员的值
      if (text.charCodeAt(at) !== closer) {
        closers.push(closer)
        failure = closer === CHAR_BRACE_CLOSE ? scanKey() : undefined
        // 第一个键就有问题
        if (failure !== undefined)
          return failure
        continue
      }
      at++
    }
    else if (char === CHAR_QUOTE) {
      failure = scanString()
    }
    else if (char === CHAR_MINUS || isDigit(char)) {
      failure = scanNumber()
    }
    else {
      failure = scanLiteral()
    }
    // 字符串、数字、字面量读完，带着问题就直接结束
    if (failure !== undefined)
      return failure
    // 一个值写完：在容器里就接逗号或闭合，不在容器里文本就该结束
    for (;;) {
      skipSpace()
      const closer = closers.at(-1)
      // 不在任何容器里：顶层值读完，后面不能再有内容
      if (closer === undefined)
        return at < length ? fail('unexpected-token') : undefined
      // 容器还没闭合文本就结束了
      if (at >= length)
        return fail('unexpected-end')
      const next = text.charCodeAt(at)
      // 逗号：后面还有下一个成员，对象还要先读下一个键，然后回到主循环读值
      if (next === CHAR_COMMA) {
        at++
        // 对象里逗号后面必须是键
        if (closer === CHAR_BRACE_CLOSE) {
          failure = scanKey()
          // 键有问题
          if (failure !== undefined)
            return failure
        }
        break
      }
      // 既不是逗号也不是当前容器的收尾符
      if (next !== closer)
        return fail('unexpected-token')
      // 闭合当前容器；它自己也是外层容器的一个值，所以继续循环处理外层的逗号或闭合
      at++
      closers.pop()
    }
  }
}

/** 下标所在的行与列，都从 1 起；\r\n 算一次换行。 */
function textPosition(text: string, offset: number): { readonly line: number, readonly column: number } {
  let line = 1
  let lineStart = 0
  // 数 offset 之前有几次换行
  for (let index = 0; index < offset; index++) {
    const char = text.charCodeAt(index)
    // 换行：LF，或后面不跟 LF 的单独 CR（CRLF 只在 LF 处计一次）
    if (char === CHAR_LF || (char === CHAR_CR && text.charCodeAt(index + 1) !== CHAR_LF)) {
      line++
      lineStart = index + 1
    }
  }
  return { line, column: offset - lineStart + 1 }
}

// 下面几个只走已经确认合法的 JSON 文本，不再查文法

function skipJsonSpace(text: string, at: number): number {
  /** 跳过空白，返回之后的位置。 */
  while (at < text.length) {
    // 逐字符前进
    const char = text.charCodeAt(at)
    // 不是 JSON 空白
    if (char !== CHAR_SPACE && char !== CHAR_TAB && char !== CHAR_LF && char !== CHAR_CR)
      break
    at++
  }
  return at
}

/** 从开头的引号走到收尾引号之后。 */
function skipJsonString(text: string, at: number): number {
  // 逐字符走到收尾引号
  for (let index = at + 1; index < text.length; index++) {
    const char = text.charCodeAt(index)
    // 反斜杠：跳过被转义的字符
    if (char === CHAR_BACKSLASH)
      index++
    else if (char === CHAR_QUOTE)
      return index + 1
  }
  return text.length
}

/** 从值的第一个字符走到值之后：字符串、对象与数组按括号配对（跳过字符串里的括号），数字与字面量走到分隔处。 */
function skipJsonValue(text: string, at: number): number {
  const char = text.charCodeAt(at)
  // 字符串
  if (char === CHAR_QUOTE)
    return skipJsonString(text, at)
  // 对象或数组：按括号配对，括号深度回到 0 就是值的结尾
  if (char === CHAR_BRACE_OPEN || char === CHAR_BRACKET_OPEN) {
    let depth = 0
    // 逐字符数括号深度
    for (let index = at; index < text.length; index++) {
      const next = text.charCodeAt(index)
      // 字符串里的括号不算：整段跳过
      if (next === CHAR_QUOTE) {
        index = skipJsonString(text, index) - 1
      }
      else if (next === CHAR_BRACE_OPEN || next === CHAR_BRACKET_OPEN) {
        depth++
      }
      else if (next === CHAR_BRACE_CLOSE || next === CHAR_BRACKET_CLOSE) {
        depth--
        // 最外层括号闭合
        if (depth === 0)
          return index + 1
      }
    }
    return text.length
  }
  let index = at
  // 数字或字面量：走到逗号、闭合符或空白为止
  while (index < text.length) {
    const next = text.charCodeAt(index)
    // 到了值的分隔处
    if (next === CHAR_COMMA || next === CHAR_BRACE_CLOSE || next === CHAR_BRACKET_CLOSE || next === CHAR_SPACE || next === CHAR_TAB || next === CHAR_LF || next === CHAR_CR)
      break
    index++
  }
  return index
}

/** at 处是对象时，键为 key 的成员的值从哪里起；重复的键取最后一个。 */
function jsonMemberStart(text: string, at: number, key: string): number | undefined {
  // 不是对象
  if (text.charCodeAt(at) !== CHAR_BRACE_OPEN)
    return undefined
  let found: number | undefined
  let index = skipJsonSpace(text, at + 1)
  // 逐个成员读：键、冒号、值
  while (text.charCodeAt(index) === CHAR_QUOTE) {
    const keyEnd = skipJsonString(text, index)
    const name = JSON.parse(text.slice(index, keyEnd)) as string
    const valueStart = skipJsonSpace(text, skipJsonSpace(text, keyEnd) + 1)
    // 命中目标键；重复的键以后出现的为准，所以继续往后读
    if (name === key)
      found = valueStart
    index = skipJsonSpace(text, skipJsonValue(text, valueStart))
    // 没有逗号：成员读完了
    if (text.charCodeAt(index) !== CHAR_COMMA)
      break
    index = skipJsonSpace(text, index + 1)
  }
  return found
}

/** at 处是数组时，第 position 项从哪里起。 */
function jsonItemStart(text: string, at: number, position: number): number | undefined {
  // 不是数组
  if (text.charCodeAt(at) !== CHAR_BRACKET_OPEN)
    return undefined
  let index = skipJsonSpace(text, at + 1)
  // 逐项往后走，直到数组结束
  for (let item = 0; text.charCodeAt(index) !== CHAR_BRACKET_CLOSE; item++) {
    // 走到了目标下标
    if (item === position)
      return index
    index = skipJsonSpace(text, skipJsonValue(text, index))
    // 没有逗号：数组结束了，目标下标不存在
    if (text.charCodeAt(index) !== CHAR_COMMA)
      return undefined
    index = skipJsonSpace(text, index + 1)
  }
  return undefined
}
