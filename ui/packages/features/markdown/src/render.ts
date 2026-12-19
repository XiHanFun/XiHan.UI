/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RenderContext } from './context'
import { fenceBody, fenceLang } from './blocks'
import { footnoteNumber, footnoteSlug } from './context'
import { escapeAttr, escapeText } from './escape'
import { renderInline } from './inline'
import { normalizeLabel, splitDefinitions } from './refs'
import { blockType, CODE_INDENT, LIST_ITEM, splitRow, stripColumns, topLevelRanges } from './scan'

const HEADING = /^ {0,3}(#{1,6})(?![^ \t])(.*)$/
const CLOSING_HASHES = /\s+#+$/
const ORDERED_MARKER = /^(\d{1,9})[.)]$/
/** GFM 任务列表项首的勾选标记：方括号里一个空格或 x，后面跟空白或到行尾。 */
const TASK_MARKER = /^\[([ x])\](?=[ \t\n]|$)[ \t]*/i
/** 脚注定义的起始行：`[^标签]:`。 */
const FOOTNOTE_DEF = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]*/
const MAX_DEPTH = 6
/** 一张表补齐后允许的单元格总数上限，超过则不补空单元格。 */
const MAX_TABLE_CELLS = 50_000
const ALIGN_STYLE: Record<string, string> = {
  center: ' style="text-align:center"',
  left: ' style="text-align:left"',
  right: ' style="text-align:right"',
}

/** 取块源文本里的行，去掉末尾的空行。 */
function contentLines(src: string): string[] {
  const lines = src.split('\n')
  // 从尾部往前丢空行
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === '') lines.pop()
  return lines
}

/** 渲染围栏代码块：语言过白名单才写进 class，正文转义后输出。 */
function renderCode(src: string): string {
  const lang = fenceLang(src)
  const attr = lang === undefined ? '' : ` class="language-${escapeAttr(lang)}"`
  // 与 RenderedBlock.source 取同一份正文，两者不会走岔
  return `<pre><code${attr}>${escapeText(fenceBody(src))}\n</code></pre>`
}

/** 缩进代码块：剥掉四列缩进，剩下的整段照原样escape。没有语言标注。 */
function renderIndentedCode(src: string): string {
  const body = contentLines(src).map(line => stripColumns(line, CODE_INDENT)).join('\n')
  return `<pre><code>${escapeText(body)}\n</code></pre>`
}

/** 渲染公式块：输出转义后的原文段落。 */
function renderMath(src: string): string {
  return `<p>${escapeText(contentLines(src).join('\n'))}</p>`
}

/** Setext 标题：末行是下划线，等号一级、短横二级；标题正文是它上面那几行。 */
function renderSetextHeading(src: string, ctx: RenderContext, depth: number): string {
  const lines = contentLines(src)
  const underline = lines.pop() ?? ''
  const level = underline.trimStart().startsWith('=') ? 1 : 2
  const body = lines.map(line => line.replace(/^[ \t]+/, '')).join('\n')
  // 正文前面挂着的链接引用定义不算标题文字，与段落同一套规矩（只在顶层收）
  const text = (depth === 0 ? splitDefinitions(body).rest : body).trim()
  return `<h${level}>${renderInline(text, ctx)}</h${level}>`
}

/** 渲染 ATX 标题：# 的个数是级别，去掉收尾的 # 后按行内语法渲染。 */
function renderHeading(src: string, ctx: RenderContext): string {
  const match = HEADING.exec(src.split('\n')[0]!)
  // 首行对不上标题写法：退回按段落渲染
  if (match === null)
    return `<p>${renderInline(src, ctx)}</p>`
  const level = match[1]!.length
  const text = (match[2] ?? '').trim().replace(CLOSING_HASHES, '')
  return `<h${level}>${renderInline(text, ctx)}</h${level}>`
}

/** 渲染引用块：剥掉每行的引用前缀，里面的内容再按块递归渲染。 */
function renderQuote(src: string, ctx: RenderContext, depth: number): string {
  const inner = contentLines(src)
    .map(line => line.replace(/^ {0,3}> ?/, ''))
    .join('\n')
  return `<blockquote>\n${renderBlocks(inner, ctx, depth + 1)}\n</blockquote>`
}

/** 去掉最多 count 个前导空格。 */
function stripIndent(line: string, count: number): string {
  let i = 0
  // 最多剥 count 个空格，遇到非空格就停
  while (i < count && line[i] === ' ') i++
  return line.slice(i)
}

/**
 * 一个列表项，连 `<li>` 一起产出。
 * 松列表里内容整块排布，`<li>` 与内容之间要换行；紧列表里首段的文字紧跟 `<li>`，
 * 其后若还有块（典型是嵌套列表）各自另起一行。收尾的 `</li>` 只要出现过块级内容就换行。
 */
function renderItem(src: string, ctx: RenderContext, depth: number, tight: boolean): string {
  // 空项
  if (src.trim() === '')
    return '<li></li>'
  // GFM 任务列表：项首的 [ ] / [x] 换成一个只读勾选框，li 带上 data-task 供皮肤去掉项目符号
  const task = TASK_MARKER.exec(src)
  const body = task === null ? src : src.slice(task[0]!.length)
  const box = task === null ? '' : `<input type="checkbox" disabled${task[1] === ' ' ? '' : ' checked'}> `
  const open = task === null ? '<li>' : `<li data-task="${task[1] === ' ' ? 'open' : 'done'}">`
  // 松列表：内容整块渲染
  if (!tight) {
    const inner = renderBlocks(body, ctx, depth + 1)
    // 松列表的勾选框放进第一段里，与正文同一行
    return `${open}\n${box === '' ? inner : inner.replace(/^<p>/, `<p>${box}`)}\n</li>`
  }

  const lines = body.split('\n')
  const parts: string[] = []
  let blocky = false
  topLevelRanges(body).forEach((range, index) => {
    const block = lines.slice(range.startLine, range.endLine).join('\n')
    const paragraph = blockType(block) === 'paragraph'
    const html = paragraph ? renderInline(block.trim(), ctx) : renderBlockHtml(block, ctx, depth + 1)
    // 首块是段落：勾选框紧跟文字，其余块各自另起一行
    if (index === 0 && paragraph) {
      parts.push(box + html)
      return
    }
    blocky = true
    parts.push(`\n${html}`)
  })
  // 勾选框后面还没有字（流式中刚写到标记）时只放勾选框
  // 勾选框后面还没有字
  if (parts.length === 0)
    parts.push(box.trimEnd())
  return `${open}${parts.join('')}${blocky ? '\n' : ''}</li>`
}

/** 这一项里有没有不属于任何块的空行：项之间隔了空行，或项内部空行分块。 */
function itemIsLoose(item: readonly string[], last: boolean): boolean {
  const lines = [...item]
  // 去掉末尾空行再判断
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === '') lines.pop()
  // 不是最后一项而末尾有空行：项与项之间隔了空行，是松列表
  if (!last && lines.length < item.length)
    return true
  const inBlock = new Set<number>()
  // 记下所有被块覆盖的行，剩下的空行才算「块外空行」
  for (const range of topLevelRanges(lines.join('\n'))) {
    for (let i = range.startLine; i < range.endLine; i++) inBlock.add(i)
  }
  return lines.some((line, i) => line.trim() === '' && !inBlock.has(i))
}

/** 渲染列表：先按标记行切成项，再判断松紧，最后渲染成 ul / ol。 */
function renderList(src: string, ctx: RenderContext, depth: number): string {
  const lines = contentLines(src)
  const first = LIST_ITEM.exec(lines[0]!)!
  const baseIndent = first[1]!.length
  const ordered = ORDERED_MARKER.test(first[2]!)
  const items: string[][] = []
  let indent = first[0]!.length
  // 按行归项：缩进不超过基准加一的标记行开新项，其余行是上一项的续行
  for (const line of lines) {
    const item = LIST_ITEM.exec(line)
    // 是同一层的标记行：开一个新项，并记下该项内容的缩进
    if (item && item[1]!.length <= baseIndent + 1) {
      indent = item[0]!.length
      items.push([line.slice(indent)])
      continue
    }
    // 续行：剥掉项内缩进后归进上一项
    if (items.length > 0)
      items[items.length - 1]!.push(stripIndent(line, indent))
  }
  const tight = !items.some((item, i) => itemIsLoose(item, i === items.length - 1))
  const body = items.map(item => renderItem(item.join('\n'), ctx, depth, tight)).join('\n')
  // 无序列表
  if (!ordered)
    return `<ul>\n${body}\n</ul>`
  const start = Number.parseInt(ORDERED_MARKER.exec(first[2]!)![1]!, 10)
  return `<ol${start === 1 ? '' : ` start="${start}"`}>\n${body}\n</ol>`
}

/** 把表格分隔行里的对齐写法转成对齐名：两端冒号居中，只有右冒号靠右，只有左冒号靠左，都没有则不指定。 */
function alignOf(spec: string): string {
  const text = spec.trim()
  // 两端冒号：居中
  if (text.startsWith(':') && text.endsWith(':'))
    return 'center'
  // 只有右冒号：靠右
  if (text.endsWith(':'))
    return 'right'
  return text.startsWith(':') ? 'left' : ''
}

/** 渲染表格：首行是表头，第二行定对齐，其余是数据行。 */
function renderTable(src: string, ctx: RenderContext): string {
  const lines = contentLines(src)
  const head = splitRow(lines[0]!)
  const aligns = splitRow(lines[1]!).map(alignOf)
  const attrOf = (index: number): string => ALIGN_STYLE[aligns[index] ?? ''] ?? ''
  const headCells = head.map((cell, i) => `<th${attrOf(i)}>${renderInline(cell, ctx)}</th>`).join('')
  const bodyLines = lines.slice(2)
  // 补齐后的单元格总数不超上限才补空单元格，超了就只出写了的那些并在 table 上留标记
  const pads = head.length * (bodyLines.length + 1) <= MAX_TABLE_CELLS
    ? head.map((_, i) => `<td${attrOf(i)}></td>`)
    : undefined
  const rows = bodyLines.map((line) => {
    // 多出表头的单元格丢掉，缺的补空
    const cells = splitRow(line)
    const width = Math.min(head.length, cells.length)
    let body = ''
    // 数据行里每个写出来的单元格
    for (let i = 0; i < width; i++)
      body += `<td${attrOf(i)}>${renderInline(cells[i]!, ctx)}</td>`
    // 不够表头列数的补空单元格（超过单元格上限时不补）
    if (pads !== undefined) {
      for (let i = width; i < head.length; i++)
        body += pads[i]!
    }
    return `<tr>${body}</tr>`
  })
  const body = rows.length === 0 ? '' : `\n<tbody>\n${rows.join('\n')}\n</tbody>`
  const mark = pads === undefined ? ' data-cells-omitted="true"' : ''
  return `<table${mark}>\n<thead>\n<tr>${headCells}</tr>\n</thead>${body}\n</table>`
}

/**
 * 脚注定义块：一行 `[^标签]:` 起一条，续行归前一条。定义写在哪儿就渲在哪儿（流式里定义
 * 通常就在文末），序号取该标签首次被引用时分到的那个号，与正文里的角标对上；
 * 每条带一个回到首次引用处的回链。
 */
function renderFootnotes(src: string, ctx: RenderContext): string {
  const items: { label: string, lines: string[] }[] = []
  // 每个以 [^标签]: 开头的行起一条脚注
  for (const line of contentLines(src)) {
    const def = FOOTNOTE_DEF.exec(line)
    // 脚注定义起始行
    if (def !== null) {
      items.push({ label: normalizeLabel(def[1]!), lines: [line.slice(def[0]!.length)] })
      continue
    }
    items.at(-1)?.lines.push(line.replace(/^[ \t]+/, ''))
  }
  const body = items.map(({ label, lines }) => {
    const n = footnoteNumber(ctx, label)
    const slug = escapeAttr(footnoteSlug(label))
    const text = renderInline(lines.join('\n').trim(), ctx)
    const back = `<a href="#${escapeAttr(ctx.idPrefix)}fnref-${slug}" data-footnote-backref aria-label="Back to reference ${n}">↩</a>`
    return `<li id="${escapeAttr(ctx.idPrefix)}fn-${slug}" value="${n}"><p>${text} ${back}</p></li>`
  })
  return `<section data-footnotes>\n<ol>\n${body.join('\n')}\n</ol>\n</section>`
}

/** 段落转 HTML；顶层段落开头的引用定义行不进正文，只剩定义时不产出标签。 */
function renderParagraph(src: string, ctx: RenderContext, depth: number): string {
  // 逐行剥行首空白：段落续行的缩进不进正文。行尾空白留着，硬换行靠的就是它
  const text = contentLines(src).map(line => line.replace(/^[ \t]+/, '')).join('\n')
  const body = depth === 0 ? splitDefinitions(text).rest : text
  return body === '' ? '' : `<p>${renderInline(body, ctx)}</p>`
}

/** 一个顶层块转 HTML。 */
export function renderBlockHtml(src: string, ctx: RenderContext, depth = 0): string {
  // 嵌套太深：整块当普通文本输出
  if (depth > MAX_DEPTH)
    return `<p>${escapeText(src)}</p>`
  // 按块的种类分派给对应的渲染函数，认不出的当段落
  switch (blockType(src)) {
    case 'code':
      return renderCode(src)
    case 'indented-code':
      return renderIndentedCode(src)
    case 'math':
      return renderMath(src)
    case 'heading':
      return renderHeading(src, ctx)
    case 'setext':
      return renderSetextHeading(src, ctx, depth)
    case 'thematic':
      return '<hr>'
    case 'quote':
      return renderQuote(src, ctx, depth)
    case 'list':
      return renderList(src, ctx, depth)
    case 'table':
      return renderTable(src, ctx)
    case 'footnote':
      return renderFootnotes(src, ctx)
    default:
      return renderParagraph(src, ctx, depth)
  }
}

/** 一段可能含多个块的文本转 HTML。 */
export function renderBlocks(src: string, ctx: RenderContext, depth = 0): string {
  const lines = src.split('\n')
  return topLevelRanges(src)
    .map(range => renderBlockHtml(lines.slice(range.startLine, range.endLine).join('\n'), ctx, depth))
    .join('\n')
}
