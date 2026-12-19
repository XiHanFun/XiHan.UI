/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { unescapeBackslash } from './escape'
import { blockType } from './scan'

/** 一条引用式链接定义的目标与标题。 */
export interface LinkDef {
  readonly dest: string
  readonly title: string
}

/** 归一化标签到定义的映射。 */
export type LinkDefs = ReadonlyMap<string, LinkDef>

/** 一条定义的标签与内容。 */
export type LinkDefEntry = readonly [label: string, def: LinkDef]

const WHITESPACE_RUN = /\s+/g

/** 归一化引用标签：去首尾空白、内部空白折叠成一个空格、转小写。 */
export function normalizeLabel(label: string): string {
  return label.trim().replace(WHITESPACE_RUN, ' ').toLowerCase()
}

/** 跳过空格与制表符，返回停下的下标。 */
function skipSpaces(line: string, start: number): number {
  let i = start
  // 只认空格与制表符，换行不算
  while (line[i] === ' ' || line[i] === '\t') i++
  return i
}

/**
 * 跳过空白，最多跨过一个换行。
 * 跨到第二个换行（也就是撞上空行）返回 null——空行终结一条定义，
 * 标签、地址、标题可以各占一行，但中间不许空着。
 */
function skipSpacesOverOneBreak(src: string, start: number): number | null {
  const first = skipSpaces(src, start)
  // 没遇到换行：就停在原地
  if (src[first] !== '\n')
    return first
  const second = skipSpaces(src, first + 1)
  return src[second] === '\n' ? null : second
}

/** 本行余下只剩空白时返回下一行的起点（到头则返回长度），否则返回 null。 */
function endOfBlankRest(src: string, start: number): number | null {
  const i = skipSpaces(src, start)
  // 本行已到末尾：下一行起点就是全串末尾
  if (i >= src.length)
    return src.length
  return src[i] === '\n' ? i + 1 : null
}

/** 这段文字里夹着空行。定义的任何一段都不许跨空行。 */
function hasBlankLine(text: string): boolean {
  return /\n[ \t]*\n/.test(text)
}

/** 找标签的右方括号，反斜杠转义的方括号不算；找不到返回 -1。 */
function closeLabel(line: string, open: number): number {
  let i = open + 1
  // 往后找右方括号
  while (i < line.length) {
    // 反斜杠转义下一个字符：连同它跳过
    if (line[i] === '\\') {
      i += 2
      continue
    }
    // 找到未被转义的右方括号
    if (line[i] === ']')
      return i
    i++
  }
  return -1
}

/** 取定义里的目标地址，尖括号写法与裸写都认。地址自身不许跨行。 */
function scanDest(line: string, start: number): { value: string, end: number } | null {
  // 尖括号写法
  if (line[start] === '<') {
    const close = line.indexOf('>', start + 1)
    // 没有右尖括号：不成立
    if (close === -1)
      return null
    const inner = line.slice(start + 1, close)
    // 尖括号里不许再出现 < 或换行
    if (inner.includes('<') || inner.includes('\n'))
      return null
    return { value: inner, end: close + 1 }
  }
  let i = start
  // 裸写地址：读到空白或控制字符为止
  while (i < line.length) {
    const ch = line[i]!
    // 反斜杠转义下一个字符：连同它跳过
    if (ch === '\\' && i + 1 < line.length) {
      i += 2
      continue
    }
    // 碰到空白或控制字符：地址到此结束
    if (/\s/.test(ch) || ch.codePointAt(0)! < 0x20)
      break
    i++
  }
  return i === start ? null : { value: line.slice(start, i), end: i }
}

/**
 * 取定义里的标题，三种括法都认：双引号、单引号、圆括号。
 * 反斜杠转义的收尾符不算收尾；标题可以跨行，但不许跨空行。
 */
function scanTitle(line: string, start: number): { value: string, end: number } | null {
  const open = line[start]
  // 不是引号也不是左圆括号：不是标题
  if (open !== '"' && open !== '\'' && open !== '(')
    return null
  const close = open === '(' ? ')' : open
  let i = start + 1
  // 往后找收尾符
  while (i < line.length) {
    // 反斜杠转义的收尾符不算
    if (line[i] === '\\') {
      i += 2
      continue
    }
    // 找到收尾符：标题里不许有空行
    if (line[i] === close) {
      const value = line.slice(start + 1, i)
      return hasBlankLine(value) ? null : { value, end: i + 1 }
    }
    i++
  }
  return null
}

/**
 * 从 start 处解析一条 `[标签]: 地址 "标题"`，读到哪儿一并返回。
 *
 * 三段可以各占一行——`[标签]:` 换行写地址、地址换行写标题都成立，
 * 所以整条定义只能按游标跨行读，不能按行读。段与段之间不许夹空行。
 * 标题解析不成时**退回没有标题的那份**：`[foo]: /url 'title` 里那半截引号
 * 不是标题，但前面的地址仍要看它本行余下是不是空的才算数。
 */
function parseDefinitionAt(src: string, start: number): { entry: LinkDefEntry, end: number } | null {
  let i = start
  let indent = 0
  // 行首最多缩进三个空格
  while (src[i] === ' ' && indent < 3) {
    i += 1
    indent += 1
  }
  // 不是以方括号起头：不是定义
  if (src[i] !== '[')
    return null

  const close = closeLabel(src, i)
  // 没有右方括号，或右方括号后面不是冒号
  if (close === -1 || src[close + 1] !== ':')
    return null
  const rawLabel = src.slice(i + 1, close)
  // 标签里不许有空行
  if (hasBlankLine(rawLabel))
    return null
  const label = normalizeLabel(unescapeBackslash(rawLabel))
  // 标签规整后是空的
  if (label === '')
    return null

  const destStart = skipSpacesOverOneBreak(src, close + 2)
  // 标签后撞上空行：定义不成立
  if (destStart === null)
    return null
  const dest = scanDest(src, destStart)
  // 没有地址：不成立
  if (dest === null)
    return null
  const def = { dest: unescapeBackslash(dest.value), title: '' }

  const titleStart = skipSpacesOverOneBreak(src, dest.end)
  // 地址与标题之间必须隔着空白，紧挨着的引号不是标题
  if (titleStart !== null && titleStart > dest.end) {
    const title = scanTitle(src, titleStart)
    const after = title === null ? null : endOfBlankRest(src, title.end)
    // 标题合法且它所在行余下是空白：连标题一起收下
    if (title !== null && after !== null)
      return { entry: [label, { ...def, title: unescapeBackslash(title.value) }], end: after }
  }

  const end = endOfBlankRest(src, dest.end)
  return end === null ? null : { entry: [label, def], end }
}

/** 摘掉块首连续的定义，返回这些定义与剩下的正文。 */
export function splitDefinitions(src: string): { defs: readonly LinkDefEntry[], rest: string } {
  const defs: LinkDefEntry[] = []
  let i = 0
  // 从块首起连续解析定义，遇到第一条不是定义的就停
  while (i < src.length) {
    const parsed = parseDefinitionAt(src, i)
    // 不是定义：剩下的都是正文
    if (parsed === null)
      break
    defs.push(parsed.entry)
    i = parsed.end
  }
  return { defs, rest: src.slice(i) }
}

/** 取一个顶层块里的引用定义；只有段落块可能带定义。 */
export function blockDefinitions(src: string): readonly LinkDefEntry[] {
  return blockType(src) === 'paragraph' ? splitDefinitions(src).defs : []
}
