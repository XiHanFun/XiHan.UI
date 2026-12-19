/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/core/rich-text-dom —— 按富文本模型生成 DOM：只用 createElement、文字节点与 setAttribute，
// 不拼 HTML 串；样式只写判定合法的值，链接只写 toSafeLinkHref 放行的地址，不认识的块与行内类型跳过。

import type { RichBlock, RichFieldRun, RichInline, RichTextDocument } from './types'
import { isRichAlign, planMarks } from './values'

/** renderRichText 的选项。 */
export interface RenderRichTextOptions {
  /** 行内字段显示的文字，缺省写成 `{路径}`。 */
  readonly field?: (run: RichFieldRun) => string
}

/** 把一段文字或字段按样式计划包成节点：文字在最里，依次包上样式 span、语义标签，最外层是链接。 */
function inline(doc: Document, run: Exclude<RichInline, { type: 'break' }>, text: string): Node {
  const plan = planMarks(run.marks)
  let node: Node = doc.createTextNode(text)
  // 有颜色、字号这类要用 style 表达的样式时，先包一层 span 承载
  if (plan.styles.length > 0) {
    const span = doc.createElement('span')
    // 把样式逐条写进 span 的 style
    for (const [property, value] of plan.styles)
      span.style.setProperty(property, value)
    span.append(node)
    node = span
  }
  // 语义标签从最后一个往外包，所以最终的嵌套顺序与计划里的顺序一致（上下标最外）
  for (const tag of [...plan.tags].reverse()) {
    const element = doc.createElement(tag)
    element.append(node)
    node = element
  }
  // 有安全化后的链接地址时，最外层再包一个 a
  if (plan.href !== undefined) {
    const link = doc.createElement('a')
    link.setAttribute('href', plan.href)
    link.append(node)
    node = link
  }
  return node
}

/** 把一串行内内容追加到父元素：文字与字段按样式包好，换行变 br；字段的显示文本由 field 回调给出。 */
function appendRuns(doc: Document, parent: HTMLElement, runs: readonly RichInline[], field: (run: RichFieldRun) => string): void {
  // 逐个行内元素按类型落到 DOM 上
  for (const run of runs) {
    switch (run.type) {
      case 'text':
        parent.append(inline(doc, run, run.text))
        break
      case 'field':
        parent.append(inline(doc, run, field(run)))
        break
      case 'break':
        parent.append(doc.createElement('br'))
        break
    }
  }
  // 一个行内元素都没有：补一个 br，让空段落或空标题仍有一行高
  if (parent.childNodes.length === 0)
    parent.append(doc.createElement('br'))
}

/** 建一个文字块（段落或某一级标题）：有合法对齐就写 text-align，再填入行内内容。 */
function textBlock(doc: Document, tag: 'p' | 'h1' | 'h2' | 'h3', runs: readonly RichInline[], align: unknown, field: (run: RichFieldRun) => string): HTMLElement {
  const element = doc.createElement(tag)
  // 对齐值不合法时不写，让它保持缺省
  if (isRichAlign(align))
    element.style.setProperty('text-align', align)
  appendRuns(doc, element, runs, field)
  return element
}

/** 把一组块追加到父节点：段落、标题、列表、分隔线各对应一种元素，列表项里的块递归处理。 */
function appendBlocks(doc: Document, parent: Node, blocks: readonly RichBlock[], field: (run: RichFieldRun) => string): void {
  // 逐个块按类型落到 DOM 上
  for (const block of blocks) {
    switch (block.type) {
      case 'paragraph':
        parent.appendChild(textBlock(doc, 'p', block.runs, block.align, field))
        break
      case 'heading':
        // 标题级别不是 1、2、3 的块视为非法，直接跳过不输出
        if (block.level === 1 || block.level === 2 || block.level === 3)
          parent.appendChild(textBlock(doc, `h${block.level}`, block.runs, block.align, field))
        break
      case 'list': {
        const list = doc.createElement(block.ordered ? 'ol' : 'ul')
        // 有序列表只有起始序号是整数且不是 1 时才写 start 属性（1 是缺省值）
        if (block.ordered && Number.isInteger(block.start) && block.start !== 1)
          list.setAttribute('start', String(block.start))
        // 每个列表项对应一个 li，里面的块递归追加
        for (const item of block.items) {
          const li = doc.createElement('li')
          appendBlocks(doc, li, item.blocks, field)
          list.append(li)
        }
        parent.appendChild(list)
        break
      }
      case 'divider':
        parent.appendChild(doc.createElement('hr'))
        break
    }
  }
}

/**
 * 按富文本模型生成 DOM 片段：段落 `p`、标题 `h1`–`h3`、列表 `ul`/`ol` 与 `li`、分隔线 `hr`、换行 `br`；
 * 粗体、斜体、下划线、删除线、上下标用语义标签，颜色、底色、字号（pt）与字体写在 span 的 style 上，
 * 链接写成带 href 的 `a`。空段落放一个 `br` 占住一行。
 *
 * @example
 * container.replaceChildren(renderRichText(document, model, { field: run => String(data[run.field] ?? '') }))
 */
export function renderRichText(doc: Document, document: RichTextDocument, options: RenderRichTextOptions = {}): DocumentFragment {
  const field = options.field ?? (run => `{${run.field}}`)
  const fragment = doc.createDocumentFragment()
  appendBlocks(doc, fragment, document.blocks, field)
  return fragment
}
