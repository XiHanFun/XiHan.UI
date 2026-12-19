/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// HTML 串按白名单换成富文本模型，不依赖 DOM：先切分、按浏览器的宽松规则搭出元素树，再逐个元素换成块与行内；
// 不认识的标签去掉标签、保留文字，脚本、样式表、内嵌框架这类连同内容去掉，丢掉的东西逐项记下。

import type { JsonObject } from '../json'
import type { HtmlToken } from './html-tokens'
import type { RichBlock, RichHeading, RichInline, RichList, RichListItem, RichMarks, RichParagraph, RichTextAlign, RichTextDocument } from './types'
import { isPlainObject } from '../json'
import { toSafeLinkHref } from '../url'
import { tokenizeHtml } from './html-tokens'
import { RICH_TEXT_MAX_LIST_DEPTH } from './types'
import { isRichFontFamily, parseCssColor, parseCssFontSize } from './values'

/**
 * 解析时丢掉的一类东西：
 * - element：标签去掉或降级，文字保留（如 `table`、`h4`、超过层数的列表）；
 * - content：连同内容去掉（如 `script`、`img`、`iframe`）；
 * - style：`style` 里不认识或取值不合法的属性（name 为属性名）；
 * - link：没过判定的链接地址，文字保留（name 为协议名）。
 */
export interface RichTextDrop {
  readonly kind: 'element' | 'content' | 'style' | 'link'
  readonly name: string
  readonly count: number
}

/** parseRichTextHtml 的结果。 */
export interface ParseRichTextHtmlResult {
  readonly document: RichTextDocument
  /** 丢掉的东西，按第一次出现的先后排，同类同名合成一条并计数。 */
  readonly dropped: readonly RichTextDrop[]
}

interface ElementNode {
  readonly name: string
  readonly attrs: ReadonlyMap<string, string>
  readonly children: TreeNode[]
}

type TreeNode = ElementNode | { readonly text: string }

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr', 'keygen'])
/** 连同内容去掉的元素；后五个是文档头部的元信息，不记入丢弃清单。 */
const DROP_CONTENT = new Set(['script', 'style', 'iframe', 'object', 'embed', 'applet', 'img', 'picture', 'svg', 'math', 'video', 'audio', 'canvas', 'source', 'track', 'template', 'noscript', 'noembed', 'noframes', 'frame', 'frameset', 'map', 'area', 'input', 'button', 'select', 'option', 'optgroup', 'textarea', 'datalist', 'output', 'progress', 'meter', 'dialog', 'param', 'head', 'title', 'meta', 'link', 'base'])
const QUIET_DROP = new Set(['head', 'title', 'meta', 'link', 'base'])
/** 当作块容器、自己不留下结构的元素；REPORTED_CONTAINERS 里的另记一条 element。 */
const CONTAINERS = new Set(['p', 'div', 'section', 'article', 'main', 'header', 'footer', 'aside', 'nav', 'address', 'center', 'figure', 'figcaption', 'blockquote', 'pre', 'details', 'summary', 'form', 'fieldset', 'legend', 'dl', 'dt', 'dd', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'colgroup', 'html', 'body', 'hgroup', 'search'])
const REPORTED_CONTAINERS = new Set(['blockquote', 'pre', 'figure', 'details', 'form', 'fieldset', 'dl', 'table'])
const HEADINGS: ReadonlyMap<string, 1 | 2 | 3> = new Map([['h1', 1], ['h2', 2], ['h3', 3], ['h4', 3], ['h5', 3], ['h6', 3]])
const LISTS = new Set(['ul', 'ol', 'menu'])
/** 只带行内样式、去掉标签不丢信息的元素。 */
const QUIET_INLINE = new Set(['span', 'font', 'a', 'strong', 'b', 'em', 'i', 'cite', 'dfn', 'var', 'u', 'ins', 's', 'strike', 'del', 'sup', 'sub', 'mark', 'code', 'kbd', 'samp', 'tt', 'abbr', 'time', 'label', 'data', 'bdi', 'bdo', 'nobr'])
/** 出现时收尾一个还开着的段落的元素。 */
const CLOSES_PARAGRAPH = new Set([...CONTAINERS, ...LISTS, ...HEADINGS.keys(), 'p', 'hr', 'li'])

class Reporter {
  readonly #entries = new Map<string, { kind: RichTextDrop['kind'], name: string, count: number }>()

  /** 登记一次丢弃：同类同名的合并成一条并累加次数。 */
  add(kind: RichTextDrop['kind'], name: string): void {
    const key = `${kind}\u0000${name}`
    const entry = this.#entries.get(key)
    // 第一次见到这类丢弃：新建一条，计数为 1
    if (entry === undefined)
      this.#entries.set(key, { kind, name, count: 1 })
    else
      entry.count++
  }

  /** 按第一次出现的先后返回丢弃清单的副本。 */
  list(): RichTextDrop[] {
    return [...this.#entries.values()].map(entry => ({ ...entry }))
  }
}

/** 按浏览器的宽松规则搭元素树：空元素不入栈，块元素收尾还开着的段落，新的 li 收尾同一列表里的上一项。 */
function buildTree(tokens: readonly HtmlToken[]): ElementNode {
  const root: ElementNode = { name: '#root', attrs: new Map(), children: [] }
  const stack: ElementNode[] = [root]
  const top = (): ElementNode => stack[stack.length - 1] as ElementNode
  const closeFrom = (index: number): void => {
    stack.length = Math.max(1, index)
  }
  // 从栈顶往下找名字叫 name 的已开元素，返回它在栈里的位置；碰到 stopAt 里的元素（作用域边界）就停下返回 -1，找不到也返回 -1
  const openIndex = (name: string, stopAt: ReadonlySet<string>): number => {
    // 下标 0 是根，不参与查找
    for (let index = stack.length - 1; index > 0; index--) {
      const current = (stack[index] as ElementNode).name
      // 找到了
      if (current === name)
        return index
      // 先撞上了作用域边界：这个元素不在当前作用域里，不能往外越过去关它
      if (stopAt.has(current))
        return -1
    }
    return -1
  }
  const paragraphScope = new Set([...CONTAINERS, ...LISTS, 'li'].filter(name => name !== 'p'))
  const noScope = new Set<string>()

  // 逐个单元搭树：文字挂到当前元素下，结束标签收尾，开始标签开新元素
  for (const token of tokens) {
    // 文字单元
    if (token.kind === 'text') {
      // 原始文字（脚本、样式里的内容）不进树
      if (!token.raw)
        top().children.push({ text: token.text })
      continue
    }
    // 结束标签
    if (token.kind === 'end') {
      // 孤立的 </br> 浏览器当作一个换行
      if (token.name === 'br') {
        top().children.push({ name: 'br', attrs: new Map(), children: [] })
        continue
      }
      const index = openIndex(token.name, noScope)
      // 对应的开始标签还开着：把它连同里面还没关的后代一起收尾
      if (index > 0)
        closeFrom(index)
      // 没有对应的开始标签的 </p>：浏览器会凭空补一个空段落
      else if (token.name === 'p')
        top().children.push({ name: 'p', attrs: new Map(), children: [] })
      continue
    }
    // 块级元素出现，先收尾还开着的段落（不越过容器与列表边界）
    if (CLOSES_PARAGRAPH.has(token.name)) {
      const index = openIndex('p', paragraphScope)
      if (index > 0)
        closeFrom(index)
    }
    // 新的 li 先收尾同一个列表里上一个还开着的 li
    if (token.name === 'li') {
      const index = openIndex('li', LISTS)
      if (index > 0)
        closeFrom(index)
    }
    // 标题不能嵌套：新标题出现时先收尾还开着的标题
    if (HEADINGS.has(token.name)) {
      for (let index = stack.length - 1; index > 0; index--) {
        if (HEADINGS.has((stack[index] as ElementNode).name)) {
          closeFrom(index)
          break
        }
      }
    }
    const node: ElementNode = { name: token.name, attrs: token.attrs, children: [] }
    top().children.push(node)
    // 空元素与自闭合元素没有子节点，不入栈
    if (!VOID.has(token.name) && !token.selfClosing)
      stack.push(node)
  }
  return root
}

/** 两组样式是否完全相同：个数一致，且 a 的每一项在 b 里都有相同的值。 */
function sameMarks(a: RichMarks | undefined, b: RichMarks | undefined): boolean {
  const left = Object.entries(a ?? {})
  const right = b ?? {}
  return left.length === Object.keys(right).length && left.every(([key, value]) => right[key as keyof RichMarks] === value)
}

/** 去掉样式里取值为 undefined 或 false 的项；剩下没有任何样式时返回 undefined。 */
function compactMarks(marks: RichMarks): RichMarks | undefined {
  const entries = Object.entries(marks).filter(([, value]) => value !== undefined && value !== false)
  return entries.length === 0 ? undefined : Object.fromEntries(entries) as RichMarks
}

interface PendingParagraph {
  readonly runs: RichInline[]
  readonly align: RichTextAlign | undefined
  explicit: boolean
}

/** 一段正在收集的块：行内内容攒成段落，遇到块时先收尾段落。 */
class BlockSink {
  readonly blocks: RichBlock[] = []
  #paragraph: PendingParagraph | undefined
  readonly align: RichTextAlign | undefined

  constructor(align: RichTextAlign | undefined) {
    this.align = align
  }

  /** 取当前正在攒的段落，还没有就新建一个（继承这一段的对齐）。 */
  #current(): PendingParagraph {
    this.#paragraph ??= { runs: [], align: this.align, explicit: false }
    return this.#paragraph
  }

  /** 追加一段文字：空白折叠时丢掉紧跟在段首、换行或空格之后的多余空格，再并入前一段样式相同的文字。 */
  appendText(text: string, marks: RichMarks, preserve: boolean): void {
    // 空文字不产生行内元素
    if (text === '')
      return
    const runs = this.#current().runs
    let value = text
    // 非预排版文字才折叠空白：这里之前已经有空格或在段首，这段开头的空格就多余了
    if (!preserve) {
      const previous = runs[runs.length - 1]
      // 前一项是空的、换行或以空格结尾，而这段又以空格开头：折叠掉这一个多余的空格
      if ((previous === undefined || previous.type === 'break' || (previous.type === 'text' && previous.text.endsWith(' '))) && value.startsWith(' '))
        value = value.slice(1)
      // 去掉空格后什么都不剩：这段文字等于没有
      if (value === '')
        return
    }
    const compact = compactMarks(marks)
    const last = runs[runs.length - 1]
    // 与前一段文字样式完全相同：并成一段，不拆碎
    if (last?.type === 'text' && sameMarks(last.marks, compact))
      runs[runs.length - 1] = { ...last, text: last.text + value }
    else
      runs.push(compact === undefined ? { type: 'text', text: value } : { type: 'text', text: value, marks: compact })
  }

  /** 追加一个行内元素（字段或换行）。 */
  appendInline(run: RichInline): void {
    const paragraph = this.#current()
    // 换行：先去掉它前面文字末尾的空格，并标记这一段是显式写出来的（只有一个 br 也要保留成段）
    if (run.type === 'break') {
      const last = paragraph.runs[paragraph.runs.length - 1]
      if (last?.type === 'text' && last.text.endsWith(' '))
        paragraph.runs[paragraph.runs.length - 1] = { ...last, text: last.text.replace(/ +$/, '') }
      paragraph.explicit = true
    }
    paragraph.runs.push(run)
  }

  /** 先收尾正在攒的段落，再放入一个块。 */
  pushBlock(block: RichBlock): void {
    this.flush()
    this.blocks.push(block)
  }

  /** 把正在攒的段落收尾成块：清理空文字与首尾多余的空白、换行；既没有内容又不是显式写出来的就不产出。 */
  flush(): void {
    const paragraph = this.#paragraph
    this.#paragraph = undefined
    // 没有在攒的段落
    if (paragraph === undefined)
      return
    const runs = paragraph.runs.filter(run => run.type !== 'text' || run.text !== '')
    const last = runs[runs.length - 1]
    // 末尾文字带空格：去掉；去完没有剩的就整个删掉这一项
    if (last?.type === 'text' && last.text.endsWith(' ')) {
      const trimmed = last.text.replace(/ +$/, '')
      if (trimmed === '')
        runs.pop()
      else
        runs[runs.length - 1] = { ...last, text: trimmed }
    }
    // 段落末尾的换行没有意义，丢掉
    if (runs[runs.length - 1]?.type === 'break')
      runs.pop()
    // 没有任何内容、也不是显式写的空段落：不产出块
    if (runs.length === 0 && !paragraph.explicit)
      return
    this.blocks.push(paragraph.align === undefined ? { type: 'paragraph', runs } : { type: 'paragraph', runs, align: paragraph.align })
  }
}

interface Walk {
  readonly reporter: Reporter
  readonly depth: number
  readonly preserve: boolean
}

/** 把 style 属性的文本拆成「属性名、值」对：属性名小写，值去掉 !important；没有冒号或属性名为空的片段忽略。 */
function styleDeclarations(style: string | undefined): [string, string][] {
  // 没有写 style
  if (style === undefined)
    return []
  return style.split(';').flatMap((declaration) => {
    const colon = declaration.indexOf(':')
    // 没有冒号的片段不是声明
    if (colon < 0)
      return []
    const property = declaration.slice(0, colon).trim().toLowerCase()
    const value = declaration.slice(colon + 1).replace(/!important\s*$/i, '').trim()
    return property === '' ? [] : [[property, value] as [string, string]]
  })
}

/** 把对齐写法换成模型的对齐取值（start、end 按从左到右处理）；不认识的返回 undefined。 */
function alignValue(value: string): RichTextAlign | undefined {
  // left 与 start 同义，right 与 end 同义
  switch (value.trim().toLowerCase()) {
    case 'left':
    case 'start':
      return 'left'
    case 'center':
      return 'center'
    case 'right':
    case 'end':
      return 'right'
    case 'justify':
      return 'justify'
    default:
      return undefined
  }
}

/** 块的对齐：`style` 的 text-align 或旧写法的 align 属性；center 元素居中。 */
function alignOf(node: ElementNode, inherited: RichTextAlign | undefined, reporter: Reporter): RichTextAlign | undefined {
  let align = node.name === 'center' ? 'center' : inherited
  const attribute = node.attrs.get('align')
  // 旧写法的 align 属性：认得就覆盖继承来的对齐，不认得就沿用
  if (attribute !== undefined)
    align = alignValue(attribute) ?? align
  // style 里的 text-align 优先于 align 属性与继承
  for (const [property, value] of styleDeclarations(node.attrs.get('style'))) {
    // 只关心对齐这一项，别的样式留给行内样式处理
    if (property !== 'text-align')
      continue
    const parsed = alignValue(value)
    // 不认识的对齐值：记一次丢弃，沿用已有的对齐
    if (parsed === undefined)
      reporter.add('style', property)
    else
      align = parsed
  }
  return align
}

/** 取链接地址的协议名，用来记入丢弃清单；没有协议时取前 16 个字符。 */
function schemeOf(href: string): string {
  return /^([a-z][a-z0-9+.-]*):/i.exec(href.trim())?.[1]?.toLowerCase() ?? href.trim().slice(0, 16)
}

/** 元素带来的行内样式：标签本身的语义加上 `style` 里认得的属性。 */
function marksOf(node: ElementNode, base: RichMarks, reporter: Reporter): RichMarks {
  const marks: { -readonly [K in keyof RichMarks]: RichMarks[K] } = { ...base }
  // 先按标签本身的语义落样式：加粗、斜体、下划线、删除线、上下标、高亮、等宽、链接、font 旧写法
  switch (node.name) {
    case 'strong':
    case 'b':
      marks.bold = true
      break
    case 'em':
    case 'i':
    case 'cite':
    case 'dfn':
    case 'var':
      marks.italic = true
      break
    case 'u':
    case 'ins':
      marks.underline = true
      break
    case 's':
    case 'strike':
    case 'del':
      marks.lineThrough = true
      break
    case 'sup':
      marks.superscript = true
      marks.subscript = undefined
      break
    case 'sub':
      marks.subscript = true
      marks.superscript = undefined
      break
    case 'mark':
      // mark 的底色取 data-color，没有或不认识时用黄色
      marks.background = parseCssColor(node.attrs.get('data-color') ?? '') ?? '#FFFF00'
      break
    case 'code':
    case 'kbd':
    case 'samp':
    case 'tt':
      // 等宽字体只在没有指定字体时才补
      marks.fontFamily ??= 'monospace'
      break
    case 'a': {
      const href = node.attrs.get('href')
      // 只有带 href 才处理链接
      if (href !== undefined) {
        const safe = toSafeLinkHref(href)
        // 地址没过安全判定：丢掉链接保留文字，记一次丢弃
        if (safe === undefined)
          reporter.add('link', schemeOf(href))
        else
          marks.link = safe
      }
      break
    }
    case 'font': {
      const color = node.attrs.get('color')
      // font 的 color 属性
      if (color !== undefined) {
        const parsed = parseCssColor(color)
        // 颜色认不出：记一次丢弃
        if (parsed === undefined)
          reporter.add('style', 'color')
        else
          marks.color = parsed
      }
      const face = node.attrs.get('face')
      // font 的 face 属性
      if (face !== undefined) {
        // 字体写法合法才采用，否则记一次丢弃
        if (isRichFontFamily(face))
          marks.fontFamily = face.trim()
        else
          reporter.add('style', 'font-family')
      }
      break
    }
  }
  // 再按 style 声明叠加样式，后写的盖掉标签给的
  for (const [property, value] of styleDeclarations(node.attrs.get('style'))) {
    const lower = value.toLowerCase()
    // 颜色、字重、字形、划线、上下标、字号、字体各有各的换算，不认识的属性与取值都记一次丢弃
    switch (property) {
      case 'color':
      case 'background-color':
      case 'background': {
        const parsed = parseCssColor(value)
        // 颜色认不出：记一次丢弃；认得就按属性名落到文字色或背景色
        if (parsed === undefined)
          reporter.add('style', property)
        else if (property === 'color')
          marks.color = parsed
        else
          marks.background = parsed
        break
      }
      case 'font-weight': {
        const weight = Number(lower)
        // 粗体：关键字 bold、bolder 或数值 600 以上；normal、lighter 或其它正数撤掉加粗；写法不认识才记丢弃
        if (lower === 'bold' || lower === 'bolder' || weight >= 600)
          marks.bold = true
        else if (lower === 'normal' || lower === 'lighter' || weight > 0)
          marks.bold = undefined
        else
          reporter.add('style', property)
        break
      }
      case 'font-style':
        // 斜体：italic、oblique 打开，normal 撤掉
        if (lower === 'italic' || lower.startsWith('oblique'))
          marks.italic = true
        else if (lower === 'normal')
          marks.italic = undefined
        else
          reporter.add('style', property)
        break
      case 'text-decoration':
      case 'text-decoration-line':
        // text-decoration 可能同时含多个值：none 先清掉划线，再按出现的 underline、line-through 各自打开
        if (lower.includes('none')) {
          marks.underline = undefined
          marks.lineThrough = undefined
        }
        if (lower.includes('underline'))
          marks.underline = true
        if (lower.includes('line-through'))
          marks.lineThrough = true
        break
      case 'vertical-align':
        // vertical-align：super、sub 互斥地打开上标或下标，baseline 两个都撤掉
        if (lower === 'super') {
          marks.superscript = true
          marks.subscript = undefined
        }
        else if (lower === 'sub') {
          marks.subscript = true
          marks.superscript = undefined
        }
        else if (lower === 'baseline') {
          marks.superscript = undefined
          marks.subscript = undefined
        }
        else {
          reporter.add('style', property)
        }
        break
      case 'font-size': {
        const size = parseCssFontSize(value)
        // 字号换成 pt，取不到或超出范围记一次丢弃
        if (size === undefined)
          reporter.add('style', property)
        else
          marks.fontSize = size
        break
      }
      case 'font-family':
        // 字体族写法合法才采用
        if (isRichFontFamily(value))
          marks.fontFamily = value.trim()
        else
          reporter.add('style', property)
        break
      case 'text-align':
        break
      default:
        reporter.add('style', property)
    }
  }
  return marks
}

/** 折叠文字里的空白：不是预排版时把连续的空白字符合成一个空格。 */
function textOf(text: string, preserve: boolean): string {
  return preserve ? text : text.replace(/[ \t\n\r\f]+/g, ' ')
}

/** 造一个没有内容的段落（保留对齐）。 */
function emptyParagraph(align: RichTextAlign | undefined): RichParagraph {
  return align === undefined ? { type: 'paragraph', runs: [] } : { type: 'paragraph', runs: [], align }
}

/** 递归遍历一组节点，把文字与元素交给 sink 收集成块。 */
function walk(nodes: readonly TreeNode[], marks: RichMarks, sink: BlockSink, context: Walk): void {
  // 逐个节点处理：文字直接落到当前段落，元素交给 walkElement
  for (const node of nodes) {
    if ('text' in node) {
      // 预排版（pre 里）：保留空白，每个换行符变成一个换行元素
      if (context.preserve) {
        node.text.split(/\r?\n/).forEach((line, index) => {
          if (index > 0)
            sink.appendInline({ type: 'break' })
          sink.appendText(line, marks, true)
        })
      }
      else {
        sink.appendText(textOf(node.text, false), marks, false)
      }
      continue
    }
    walkElement(node, marks, sink, context)
  }
}

/** 处理一个元素：丢弃、换行、分隔线、字段、标题、列表、容器、其他行内元素，各按自己的规则落到 sink 上。 */
function walkElement(node: ElementNode, marks: RichMarks, sink: BlockSink, context: Walk): void {
  const { reporter } = context
  const name = node.name
  // 脚本、图片等要连同内容丢掉的元素；文档头部的元信息不记丢弃
  if (DROP_CONTENT.has(name)) {
    if (!QUIET_DROP.has(name))
      reporter.add('content', name)
    return
  }
  // br 变成换行
  if (name === 'br') {
    sink.appendInline({ type: 'break' })
    return
  }
  // hr 变成分隔线块
  if (name === 'hr') {
    sink.pushBlock({ type: 'divider' })
    return
  }
  const field = name === 'span' ? node.attrs.get('data-field')?.trim() : undefined
  // 带 data-field 的 span 是模板字段：读出字段名与 data-format 里的 JSON 格式参数
  if (field !== undefined && field !== '') {
    const fieldMarks = compactMarks(marksOf(node, marks, reporter))
    let format: unknown
    // 格式参数不是合法 JSON：当作没有格式
    try {
      format = JSON.parse(node.attrs.get('data-format') ?? 'null')
    }
    catch {
      format = undefined
    }
    sink.appendInline({
      type: 'field',
      field,
      ...(isPlainObject(format) ? { format: format as JsonObject } : {}),
      ...(fieldMarks === undefined ? {} : { marks: fieldMarks }),
    })
    return
  }
  // 标题：h4 到 h6 降成三级标题并记一次丢弃
  const level = HEADINGS.get(name)
  if (level !== undefined) {
    // h4 到 h6 没有对应的级别，降为三级
    if (level === 3 && name !== 'h3')
      reporter.add('element', name)
    sink.flush()
    const inner = new BlockSink(alignOf(node, sink.align, reporter))
    walk(node.children, marksOf(node, marks, reporter), inner, context)
    inner.flush()
    // 标题里的内容按段落收集，再把段落换成同级别的标题
    for (const block of inner.blocks) {
      if (block.type === 'paragraph') {
        const heading: RichHeading = { type: 'heading', level, runs: block.runs }
        sink.pushBlock(block.align === undefined ? heading : { ...heading, align: block.align })
      }
      else {
        // 不是段落的块（如列表）原样放出
        sink.pushBlock(block)
      }
    }
    return
  }
  // 列表交给 walkList，进来之前先收尾正在攒的段落
  if (LISTS.has(name)) {
    sink.flush()
    walkList(node, marks, sink, context)
    return
  }
  // 块容器（div、section、pre 等）自己不留下结构：里面的内容当作独立的块收集后依次放出
  if (CONTAINERS.has(name) || name === 'li') {
    // 会丢失结构的容器，以及不在列表里的 li，记一次丢弃
    if (REPORTED_CONTAINERS.has(name) || name === 'li')
      reporter.add('element', name)
    sink.flush()
    const inner = new BlockSink(alignOf(node, sink.align, reporter))
    const preserve = context.preserve || name === 'pre'
    walk(node.children, marksOf(node, marks, reporter), inner, preserve === context.preserve ? context : { ...context, preserve })
    inner.flush()
    // 空的 p 保留成一个空段落，别的容器没有内容就不产出
    if (inner.blocks.length === 0 && name === 'p')
      inner.blocks.push(emptyParagraph(inner.align))
    for (const block of inner.blocks)
      sink.pushBlock(block)
    return
  }
  // 其余元素（行内元素或不认识的标签）：去掉标签保留文字；不是常见的行内元素时记一次丢弃
  if (!QUIET_INLINE.has(name) && name !== 'html' && name !== 'body')
    reporter.add('element', name)
  walk(node.children, marksOf(node, marks, reporter), sink, context)
}

/** 处理 ul、ol 列表：把 li 收集成列表项，li 之外散落的内容合成一个额外的列表项；嵌套超过层数上限时把内容平铺到外面。 */
function walkList(node: ElementNode, marks: RichMarks, sink: BlockSink, context: Walk): void {
  const depth = context.depth + 1
  const listMarks = marksOf(node, marks, context.reporter)
  const items: RichListItem[] = []
  let loose: BlockSink | undefined
  // 把 li 之间散落的内容收尾成一个列表项
  const flushLoose = (): void => {
    if (loose === undefined)
      return
    loose.flush()
    // 没有收到内容就不加项
    if (loose.blocks.length > 0)
      items.push({ blocks: loose.blocks })
    loose = undefined
  }
  // 逐个子节点处理：li 单独成项，别的内容攒进「散落」的段落里
  for (const child of node.children) {
    // li：先收尾前面散落的内容，再把它的子节点收集成一个列表项；列表项里没有任何内容就放一个空段落
    if (!('text' in child) && child.name === 'li') {
      flushLoose()
      const inner = new BlockSink(alignOf(child, undefined, context.reporter))
      walk(child.children, marksOf(child, listMarks, context.reporter), inner, { ...context, depth })
      inner.flush()
      items.push({ blocks: inner.blocks.length > 0 ? inner.blocks : [emptyParagraph(inner.align)] })
      continue
    }
    // 列表里只有空白的文字没有意义，跳过
    if ('text' in child && child.text.trim() === '')
      continue
    loose ??= new BlockSink(undefined)
    walk([child], listMarks, loose, { ...context, depth })
  }
  flushLoose()
  // 嵌套层数超过上限：不再保留列表结构，各项里的块直接平铺到外层，并记一次丢弃
  if (depth > RICH_TEXT_MAX_LIST_DEPTH) {
    context.reporter.add('element', node.name)
    for (const item of items) {
      for (const block of item.blocks)
        sink.pushBlock(block)
    }
    return
  }
  const ordered = node.name === 'ol'
  // 有序列表的起始序号：整数、在 0 到 999999 之间、且不是缺省的 1 时才记下
  const start = Number(node.attrs.get('start'))
  const list: RichList = ordered && Number.isInteger(start) && start >= 0 && start <= 999_999 && start !== 1
    ? { type: 'list', ordered, start, items }
    : { type: 'list', ordered, items }
  sink.pushBlock(list)
}

/**
 * 把一段 HTML 按白名单换成富文本模型，不依赖 DOM，浏览器与 Node.js 里都能用。
 *
 * - 块：`p`、`div` 一类容器成为段落，`h1`–`h3` 成为标题（`h4`–`h6` 降成三级标题），`ul`、`ol` 成为列表
 *   （超过三层的展平到上一层），`hr` 成为分隔线；表格、引用、`pre` 等去掉结构、保留文字。
 * - 行内：`strong`/`b`、`em`/`i`、`u`、`s`/`del`、`sup`、`sub`、`mark`、`code`、`a`、`font`，以及 `style` 里的
 *   color、background-color、font-weight、font-style、text-decoration、vertical-align、font-size（px、pt）、
 *   font-family 与块的 text-align；`span` 带 `data-field` 时成为行内字段。
 * - 链接只留 `toSafeLinkHref` 放行的地址；script、style、iframe、img 等连同内容去掉。
 *
 * 空白按 HTML 的规则合并，段落首尾与换行两侧的空格去掉。丢掉的东西都记在 `dropped` 里。
 *
 * @example
 * parseRichTextHtml('<p>你好，<strong>世界</strong></p><script>x()</script>')
 * // { document: { blocks: [{ type: 'paragraph', runs: [{ type: 'text', text: '你好，' }, { type: 'text', text: '世界', marks: { bold: true } }] }] },
 * //   dropped: [{ kind: 'content', name: 'script', count: 1 }] }
 */
export function parseRichTextHtml(html: string): ParseRichTextHtmlResult {
  const reporter = new Reporter()
  const root = buildTree(tokenizeHtml(html))
  const sink = new BlockSink(undefined)
  walk(root.children, {}, sink, { reporter, depth: 0, preserve: false })
  sink.flush()
  return { document: { blocks: sink.blocks }, dropped: reporter.list() }
}
