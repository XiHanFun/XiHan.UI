/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// Portal 视觉桥的文档级样式表索引。
//
// 桥每次同步都要回答两件事：哪些自定义属性可能在「壳自己复现不出来的地方」被改写（决定读多少），
// 以及一次 class 变更能不能改写自定义属性（决定要不要重算）。两件事都只由文档样式表里
// 「声明了自定义属性的规则」决定，与页面上有多少浮层无关，因此按文档索引一次、全部桥共用。
//
// 索引只给上界：多留一个名字只是多读一次，漏一个才会让壳停在旧值上。凡是判不准的形式
// ——跨域样式表、[class] 属性选择器、看不懂的选择器——一律放弃对应优化，退回整表枚举与照旧重算。

import { reportDiagnostic } from '../diagnostics/channel'
import { DIAGNOSTIC_CODES } from '../diagnostics/codes'

export interface PortalVisualIndexInput {
  /** 桥会逐项复制到壳上的属性名；只由这些属性选中的规则，壳自己就能解析出同样的值。 */
  readonly reproduced: ReadonlySet<string>
}

export interface PortalVisualIndex {
  /**
   * 可能在壳复现不出来的位置被改写的自定义属性名。
   * null 表示样式表读不全（跨域等），调用方必须枚举整张计算样式表。
   */
  readonly names: ReadonlySet<string> | null
  /**
   * 上面那些声明的值里经 var() 引用到的自定义属性名。文档根上改这些名字，来源与壳虽然继承到
   * 同一个新值，别处据它算出来的声明却只在来源那一侧跟着变；没被引用的名字改了，两侧各自继承、
   * 不会分叉。null 与 names 同时为 null。
   */
  readonly references: ReadonlySet<string> | null
  /**
   * 出现在「声明了自定义属性」的规则选择器里的 class 名。
   * null 表示判不准（出现了 [class] 属性选择器等），调用方必须对任何 class 变更重算。
   */
  readonly classes: ReadonlySet<string> | null
}

interface Collector {
  readonly names: Set<string>
  readonly references: Set<string>
  readonly classes: Set<string>
  readonly reproduced: ReadonlySet<string>
  readonly rootIsHtml: boolean
  namesUsable: boolean
  classesUsable: boolean
}

interface CacheEntry {
  readonly signature: string
  readonly reproduced: ReadonlySet<string>
  readonly index: PortalVisualIndex
}

const cache = new WeakMap<Document, CacheEntry>()

/** CSS 标识符字符：ASCII 字母数字、-、_ 与任何非 ASCII 码位。 */
const IDENT_CHAR = /^[\w\P{ASCII}-]$/u
const CLASS_TOKEN = /\.((?:[\w\P{ASCII}-]|\\[\s\S])+)/gu
/** 任何按 class 属性本身匹配的选择器都让 class 名集合失去意义。 */
const CLASS_ATTRIBUTE = /\[\s*class\b/i
const ATTRIBUTE_NAME = /^\s*([\w\P{ASCII}-]+)/u
const ATTRIBUTE_TAIL = /^\s*(?:[~^|$*]?=|$)/
/** var( 后的第一个参数：自定义属性名，允许转义与非 ASCII 码位。 */
const VAR_REFERENCE = /var\(\s*(--(?:[\w\P{ASCII}-]|\\[\s\S])+)/gu
const TEXT_NODE = 3
const ELEMENT_NODE = 1

/** 还原 CSS 标识符里的转义：\\十六进制码点（最多六位，后可跟一个空白）或 \\字符。 */
function unescapeIdent(raw: string): string {
  // 没有反斜杠，不用处理
  if (!raw.includes('\\'))
    return raw
  return raw.replace(
    /\\(?:([0-9a-f]{1,6})[ \t\n]?|([\s\S]))/gi,
    (_, hex: string | undefined, literal: string | undefined) =>
      hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : literal!,
  )
}

/** 从 index 处的 ( 或 [ 找到配对的闭合位置；引号内不计。找不到返回 -1。 */
function matchingBracket(text: string, index: number): number {
  const open = text[index]
  const close = open === '(' ? ')' : ']'
  let depth = 0
  let quote = ''
  // 从起点逐字符数括号深度，回到 0 就是配对的位置
  for (let cursor = index; cursor < text.length; cursor++) {
    const char = text[cursor]!
    // 在引号里：只认转义与收尾引号
    if (quote) {
      // 反斜杠转义，跳过下一个字符
      if (char === '\\')
        cursor++
      else if (char === quote)
        quote = ''
      continue
    }
    // 进入引号
    if (char === '"' || char === '\'') {
      quote = char
      continue
    }
    // 引号外的转义，同样跳过下一个字符
    if (char === '\\') {
      cursor++
      continue
    }
    // 数开闭括号
    if (char === open)
      depth++
    else if (char === close && --depth === 0)
      return cursor
  }
  return -1
}

/** 按顶层逗号拆分选择器列表；括号、方括号与引号内的逗号不算。括号不配对时返回 null。 */
function splitSelectorList(text: string): string[] | null {
  const parts: string[] = []
  let start = 0
  let quote = ''
  let depth = 0
  // 逐字符扫描，只在顶层（括号外、引号外）的逗号处切开
  for (let cursor = 0; cursor < text.length; cursor++) {
    const char = text[cursor]!
    // 在引号里
    if (quote) {
      if (char === '\\')
        cursor++
      else if (char === quote)
        quote = ''
      continue
    }
    // 进入引号
    if (char === '"' || char === '\'') {
      quote = char
      continue
    }
    // 转义
    if (char === '\\') {
      cursor++
      continue
    }
    // 括号与方括号计深度
    if (char === '(' || char === '[') {
      depth++
    }
    else if (char === ')' || char === ']') {
      depth--
    }
    else if (char === ',' && depth === 0) {
      parts.push(text.slice(start, cursor))
      start = cursor + 1
    }
    // 闭括号比开括号多：不配对
    if (depth < 0)
      return null
  }
  // 结束时括号或引号没收尾
  if (depth !== 0 || quote)
    return null
  parts.push(text.slice(start))
  return parts
}

/** 取属性选择器 [ ] 里的属性名（小写）；写法不规范返回 null。 */
function attributeName(text: string): string | null {
  const matched = ATTRIBUTE_NAME.exec(text)
  // 开头不是属性名
  if (!matched)
    return null
  // 属性名之后的部分（运算符与值）也要合乎写法
  if (!ATTRIBUTE_TAIL.test(text.slice(matched[0].length)))
    return null
  return matched[1]!.toLowerCase()
}

/**
 * 这一段复合选择器选中的元素，壳能不能自己复现。
 *
 * 只认三样：`:root` 与 `html`（文档根，壳与来源同样靠继承拿到）、桥会复制到壳上的那些属性
 * （壳带着同样的属性，同一条规则会在壳上再命中一次），以及把它们包起来的 `:where()` / `:is()`。
 * 出现组合符、class、id、`*`、`&` 或任何别的伪类一律判不准，按「复现不出来」处理。
 */
function reproducibleCompound(text: string, collector: Collector): boolean {
  const selector = text.trim()
  let cursor = 0
  let matched = false
  // 逐段读：伪类、属性选择器、元素名，其余一律判为复现不出来
  while (cursor < selector.length) {
    const char = selector[cursor]!
    // 伪类
    if (char === ':') {
      cursor++
      // 伪元素（::）不认
      if (selector[cursor] === ':')
        return false
      const start = cursor
      while (cursor < selector.length && IDENT_CHAR.test(selector[cursor]!))
        cursor++
      const name = selector.slice(start, cursor).toLowerCase()
      // 带括号的伪类：只认 :where() 与 :is()，括号内每个选择器都要能复现
      if (selector[cursor] === '(') {
        // 其他带括号的伪类
        if (name !== 'where' && name !== 'is')
          return false
        const end = matchingBracket(selector, cursor)
        // 括号没有配对
        if (end < 0)
          return false
        const inner = splitSelectorList(selector.slice(cursor + 1, end))
        if (!inner || !inner.every(part => reproducibleCompound(part, collector)))
          return false
        cursor = end + 1
        matched = true
        continue
      }
      // 不带括号的伪类：只认 :root
      if (name !== 'root')
        return false
      matched = true
      continue
    }
    // 属性选择器：属性必须是桥会复制到壳上的那些
    if (char === '[') {
      const end = matchingBracket(selector, cursor)
      if (end < 0)
        return false
      const name = attributeName(selector.slice(cursor + 1, end))
      // 属性名读不出，或不是桥复制的属性
      if (!name || !collector.reproduced.has(name))
        return false
      cursor = end + 1
      matched = true
      continue
    }
    // 元素名：只认 html，而且文档根确实是 html
    if (IDENT_CHAR.test(char)) {
      const start = cursor
      while (cursor < selector.length && IDENT_CHAR.test(selector[cursor]!))
        cursor++
      // 不是 html，或文档根不是 html
      if (!collector.rootIsHtml || selector.slice(start, cursor).toLowerCase() !== 'html')
        return false
      matched = true
      continue
    }
    // 组合符、class、id、*、& 等都判不准
    return false
  }
  return matched
}

/** 整个选择器列表都能复现才算能复现；括号不配对按不能。 */
function reproducibleSelector(text: string, collector: Collector): boolean {
  const parts = splitSelectorList(text)
  // 选择器列表拆不开（括号不配对）
  if (!parts)
    return false
  return parts.every(part => reproducibleCompound(part, collector))
}

/** 把选择器里的 class 名收进 into；出现 [class...] 这类属性选择器时 class 集合不再可靠。 */
function collectClasses(text: string, collector: Collector, into: string[]): void {
  // 选择器用到了 class 属性选择器：按类名无法判断，标记 class 集合不可用
  if (CLASS_ATTRIBUTE.test(text)) {
    collector.classesUsable = false
    return
  }
  CLASS_TOKEN.lastIndex = 0
  // 逐个取出 .名字
  for (let matched = CLASS_TOKEN.exec(text); matched; matched = CLASS_TOKEN.exec(text))
    into.push(unescapeIdent(matched[1]!))
}

/** 取一条规则声明里的自定义属性名。 */
function customPropertyNames(style: CSSStyleDeclaration): string[] {
  const names: string[] = []
  // 逐个声明看
  for (let index = 0; index < style.length; index++) {
    const name = style.item(index)
    // 只收自定义属性
    if (name.startsWith('--'))
      names.push(name)
  }
  return names
}

/** 把一段声明值里 var() 引用到的自定义属性名收进 into；回退值里嵌套的 var() 一并收。 */
export function collectReferences(value: string, into: Set<string>): void {
  // 值里没有 var() 引用
  if (!value.includes('var('))
    return
  VAR_REFERENCE.lastIndex = 0
  // 逐个引用的名字收进来，回退值里嵌套的也能被全局匹配取到
  for (let matched = VAR_REFERENCE.exec(value); matched; matched = VAR_REFERENCE.exec(value))
    into.add(unescapeIdent(matched[1]!))
}

/** 取样式规则的选择器文本；不是样式规则返回 null。 */
function selectorOf(rule: CSSRule): string | null {
  const text = (rule as CSSStyleRule).selectorText
  return typeof text === 'string' ? text : null
}

/** 遍历一组规则，逐条交给 walkRule。 */
function walkRules(rules: CSSRuleList | undefined, collector: Collector, classes: readonly string[], reproducible: boolean): void {
  // 规则列表为空
  if (!rules)
    return
  for (let index = 0; index < rules.length; index++)
    walkRule(rules[index]!, collector, classes, reproducible)
}

/** 处理一条规则：@import 进入被引入的表；样式规则记录声明的自定义属性与外层类名；分组规则继续往里走。 */
function walkRule(rule: CSSRule, collector: Collector, classes: readonly string[], reproducible: boolean): void {
  const imported = (rule as CSSImportRule).styleSheet
  // @import：把引入的样式表当作同一层处理
  if (imported) {
    walkSheet(imported, collector, classes, reproducible)
    return
  }

  const selector = selectorOf(rule)
  const scoped = 'start' in rule
  let nested = classes
  let inherited = reproducible
  // 带选择器的是样式规则；@scope 的 start / end 也是选择器，但它限定的子树里没有壳。
  if (selector !== null || scoped) {
    const found = [...classes]
    const texts = selector !== null ? [selector] : [(rule as CSSScopeRule).start, (rule as CSSScopeRule).end]
    // 选择器（或 @scope 的起止）里出现的 class 名并入外层累计
    for (const text of texts)
      collectClasses(text ?? '', collector, found)
    nested = found
    inherited = reproducible && selector !== null && reproducibleSelector(selector, collector)
  }

  const style = (rule as CSSStyleRule).style as CSSStyleDeclaration | undefined
  // 这条规则有声明
  if (style && style.length) {
    const declared = customPropertyNames(style)
    if (declared.length) {
      // 没有选择器却带声明的（@font-face、关键帧、@page）一律按壳复现不出来处理。
      // 壳复现不出来的位置（或根本没有选择器）：声明的名字与它引用的名字都要收进索引
      if (!inherited || selector === null) {
        // 逐个声明收名字与引用
        for (const name of declared) {
          collector.names.add(name)
          collectReferences(style.getPropertyValue(name), collector.references)
        }
      }
      // 声明了自定义属性的规则，它的类名链都记入集合
      for (const name of nested)
        collector.classes.add(name)
    }
  }

  walkRules((rule as CSSGroupingRule).cssRules, collector, nested, inherited)
}

/** 遍历一张样式表；读不到规则（跨域）时标记名字与 class 集合都不可靠，并发一条诊断。 */
function walkSheet(sheet: CSSStyleSheet, collector: Collector, classes: readonly string[], reproducible: boolean): void {
  let rules: CSSRuleList | null = null
  // 跨域样式表访问 cssRules 会抛
  try {
    rules = sheet.cssRules
  }
  catch {
    // 跨域样式表读不到规则：名字集合不再是上界，class 集合同样不完整。
    collector.namesUsable = false
    collector.classesUsable = false
    // 退化是全页性的且悄无声息：每台桥改走整表枚举，祖先上任何 class 变化都重算。
    // 作者多半不知道某个第三方库往 <head> 里插了一张不带 crossorigin 的表，点名报出来
    const owner = sheet.ownerNode
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.portalUnreadableStylesheet,
      level: 'warn',
      message: `样式表 ${sheet.href ?? '(inline)'} 读不到规则：跨域且没以 CORS 加载，Portal 视觉桥退回整表枚举、祖先上任何 class 变化都让浮层重算。给它加 crossorigin 并让来源回 Access-Control-Allow-Origin 即可恢复`,
      node: owner && owner.nodeType === ELEMENT_NODE ? owner as Element : undefined,
    })
    return
  }
  walkRules(rules ?? undefined, collector, classes, reproducible)
}

/** 文档的全部样式表：普通的加上 adoptedStyleSheets。 */
function sheetsOf(doc: Document): CSSStyleSheet[] {
  const adopted = doc.adoptedStyleSheets
  return adopted && adopted.length ? [...doc.styleSheets, ...adopted] : [...doc.styleSheets]
}

/**
 * 样式表指纹：表数量、每张表的顶层规则数，以及 `<style>` 的文本长度。
 * 顶层增删表与整段替换样式文本都会改变它；通过 CSSOM 往已有分组规则里插规则不会，
 * 那种改动要靠显式 sync()。
 */
function signatureOf(sheets: readonly CSSStyleSheet[]): string {
  const parts: string[] = []
  // 逐张表取规则数与 <style> 文本长度
  for (const sheet of sheets) {
    let count = -1
    // 跨域表读不到规则数
    try {
      count = sheet.cssRules?.length ?? -1
    }
    catch {
      count = -1
    }
    const owner = sheet.ownerNode
    const first = owner?.firstChild
    parts.push(`${count}.${first && first.nodeType === TEXT_NODE ? (first as Text).length : -1}`)
  }
  return `${sheets.length}|${parts.join(',')}`
}

/** 读取文档的 Portal 视觉索引；样式表指纹不变时复用上次的结果。 */
export function portalVisualIndex(doc: Document, input: PortalVisualIndexInput): PortalVisualIndex {
  const sheets = sheetsOf(doc)
  const signature = signatureOf(sheets)
  const cached = cache.get(doc)
  // 样式表没变，直接用上次的索引
  if (cached && cached.signature === signature && cached.reproduced === input.reproduced)
    return cached.index

  const collector: Collector = {
    names: new Set<string>(),
    references: new Set<string>(),
    classes: new Set<string>(),
    reproduced: input.reproduced,
    rootIsHtml: doc.documentElement.localName === 'html',
    namesUsable: true,
    classesUsable: true,
  }
  // 逐张表收集
  for (const sheet of sheets)
    walkSheet(sheet, collector, [], true)

  const index: PortalVisualIndex = {
    names: collector.namesUsable ? collector.names : null,
    references: collector.namesUsable ? collector.references : null,
    classes: collector.namesUsable && collector.classesUsable ? collector.classes : null,
  }
  cache.set(doc, { signature, reproduced: input.reproduced, index })
  return index
}
