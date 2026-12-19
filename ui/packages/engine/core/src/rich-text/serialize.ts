/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 富文本模型写成 HTML 串（导出、复制到剪贴板用）与纯文字。文字与属性值一律转义，只用解析器认得的标签，
// 写出的 HTML 再经 parseRichTextHtml 读回得到同一份模型。

import type { RichBlock, RichFieldRun, RichInline, RichTextDocument } from './types'
import { isRichAlign, planMarks } from './values'

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }

/** 转义文字与属性值里的 HTML 特殊字符。 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, char => ESCAPES[char] as string)
}

/** 把行内内容按样式计划包上标签：样式 span 在里层，语义标签依次往外，链接在最外。 */
function wrapInline(content: string, run: Exclude<RichInline, { type: 'break' }>): string {
  const plan = planMarks(run.marks)
  let html = content
  // 有颜色、字号这类要用 style 表达的样式时，包一层 span，属性值做转义
  if (plan.styles.length > 0)
    html = `<span style="${escapeHtml(plan.styles.map(([property, value]) => `${property}: ${value}`).join('; '))}">${html}</span>`
  // 语义标签从最后一个往外包，嵌套顺序与计划里的顺序一致
  for (const tag of [...plan.tags].reverse())
    html = `<${tag}>${html}</${tag}>`
  // 有安全化后的链接地址时，最外层包 a
  if (plan.href !== undefined)
    html = `<a href="${escapeHtml(plan.href)}">${html}</a>`
  return html
}

/** 字段的 HTML：显示成字段名本身，真实的字段名与格式参数记在 data 属性里，供再次解析时还原。 */
function fieldHtml(run: RichFieldRun): string {
  const format = run.format === undefined ? '' : ` data-format="${escapeHtml(JSON.stringify(run.format))}"`
  return `<span data-field="${escapeHtml(run.field)}"${format}>${escapeHtml(run.field)}</span>`
}

/** 把一串行内内容转成 HTML：文字转义后按样式包好，字段按字段写法，换行是 br。 */
function inlineHtml(runs: readonly RichInline[]): string {
  return runs.map((run) => {
    // 不认识的行内类型输出空串
    switch (run.type) {
      case 'text':
        return wrapInline(escapeHtml(run.text), run)
      case 'field':
        return wrapInline(fieldHtml(run), run)
      case 'break':
        return '<br>'
      default:
        return ''
    }
  }).join('')
}

/** 对齐值合法时给出 style 属性文本，否则为空串。 */
function alignAttr(align: unknown): string {
  return isRichAlign(align) ? ` style="text-align: ${align}"` : ''
}

/** 把一组块转成 HTML：段落、标题、列表（可嵌套）、分隔线，不认识的块输出空串。 */
function blocksHtml(blocks: readonly RichBlock[]): string {
  return blocks.map((block) => {
    // 按块类型分支输出
    switch (block.type) {
      case 'paragraph':
        return `<p${alignAttr(block.align)}>${inlineHtml(block.runs)}</p>`
      case 'heading':
        // 标题级别不是 1、2、3 的块不输出
        if (block.level !== 1 && block.level !== 2 && block.level !== 3)
          return ''
        return `<h${block.level}${alignAttr(block.align)}>${inlineHtml(block.runs)}</h${block.level}>`
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul'
        // 有序列表的起始序号是整数且不是 1 时才写 start
        const start = block.ordered && Number.isInteger(block.start) && block.start !== 1 ? ` start="${block.start}"` : ''
        return `<${tag}${start}>${block.items.map(item => `<li>${blocksHtml(item.blocks)}</li>`).join('')}</${tag}>`
      }
      case 'divider':
        return '<hr>'
      default:
        return ''
    }
  }).join('')
}

/**
 * 把富文本模型写成 HTML 串：文字与属性值都转义，样式值只写判定合法的，链接只写 `toSafeLinkHref` 放行的地址；
 * 对齐不合法时不写，有序列表的 `start` 是整数才写，标题级别不是 1 到 3 的整块跳过，与 `renderRichText` 一致；
 * 行内字段写成 `<span data-field="路径">路径</span>`。不认识的块与行内类型跳过。
 */
export function serializeRichTextHtml(document: RichTextDocument): string {
  return blocksHtml(document.blocks)
}

/** richTextPlainText 的选项。 */
export interface RichTextPlainTextOptions {
  /** 行内字段的文字，缺省写成 `{路径}`。 */
  readonly field?: (run: RichFieldRun) => string
}

/** 把一串行内内容转成纯文本：文字原样，字段用 field 回调给出的显示文本，换行变成换行符。 */
function inlineText(runs: readonly RichInline[], field: (run: RichFieldRun) => string): string {
  return runs.map(run => (run.type === 'text' ? run.text : run.type === 'field' ? field(run) : run.type === 'break' ? '\n' : '')).join('')
}

/** 把一组块转成纯文本行：每个块的内容按 indent 缩进，列表项带序号或圆点、子块再缩进两格，分隔线是一条横线。 */
function blocksText(blocks: readonly RichBlock[], indent: string, field: (run: RichFieldRun) => string): string[] {
  return blocks.flatMap((block) => {
    // 按块类型分支输出
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        return [indent + inlineText(block.runs, field).replace(/\n/g, `\n${indent}`)]
      case 'list':
        return block.items.flatMap((item, index) => {
          const marker = block.ordered ? `${(block.start ?? 1) + index}. ` : '• '
          const lines = blocksText(item.blocks, `${indent}  `, field)
          // 空列表项只输出标记；否则第一行去掉子块的缩进、紧接在标记后，其余行保持缩进
          if (lines.length === 0)
            return [`${indent}${marker}`]
          return [`${indent}${marker}${(lines[0] as string).slice(indent.length + 2)}`, ...lines.slice(1)]
        })
      case 'divider':
        return [`${indent}———`]
      default:
        return []
    }
  })
}

/** 富文本的纯文字：块之间换行，列表项前加「• 」或序号，嵌套一层缩进两格，分隔线写成「———」。 */
export function richTextPlainText(document: RichTextDocument, options: RichTextPlainTextOptions = {}): string {
  const field = options.field ?? (run => `{${run.field}}`)
  return blocksText(document.blocks, '', field).join('\n')
}
