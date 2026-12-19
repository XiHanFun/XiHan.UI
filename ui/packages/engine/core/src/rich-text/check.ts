/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 富文本模型的结构检查：不抛异常，逐项给出问题；不认识的块、行内类型、样式与多余的键都报出来。

import type { JsonPath } from '../json'
import { findJsonViolation, isPlainObject } from '../json'
import { toSafeLinkHref } from '../url'
import { RICH_MARK_KEYS, RICH_TEXT_MAX_LIST_DEPTH } from './types'
import { isRichAlign, isRichColor, isRichFontFamily, isRichFontSize } from './values'

/**
 * 问题码：
 * - invalid-document：不是 `{ blocks: [...] }` 形状的对象；
 * - unknown-block / unknown-inline / unknown-mark：不认识的块类型、行内类型或样式键；
 * - unknown-key：认识的对象上多出来的键；
 * - missing：缺少必填的字段；
 * - invalid-value：字段的类型或取值不对；
 * - unsafe-link：链接地址没过 `toSafeLinkHref`；
 * - conflicting-marks：上标与下标同时打开；
 * - list-too-deep：列表嵌套超过三层。
 */
export type RichTextIssueCode
  = | 'invalid-document'
    | 'unknown-block'
    | 'unknown-inline'
    | 'unknown-mark'
    | 'unknown-key'
    | 'missing'
    | 'invalid-value'
    | 'unsafe-link'
    | 'conflicting-marks'
    | 'list-too-deep'

/** 一个问题：path 从文档根算起，指到出问题的字段。 */
export interface RichTextIssue {
  readonly code: RichTextIssueCode
  readonly path: JsonPath
}

type Report = (code: RichTextIssueCode, path: JsonPath) => void

/** 逐个检查对象的键，不在允许清单里的报 unknown-key，路径指到那个多余的键。 */
function checkKeys(value: Record<string, unknown>, allowed: readonly string[], path: JsonPath, report: Report): void {
  // 多余的键一律报出来，不静默丢掉
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key))
      report('unknown-key', [...path, key])
  }
}

/** 检查行内样式对象：必须是普通对象，每个键按各自的取值规则校验，并核对上标与下标不能同时开。 */
function checkMarks(marks: unknown, path: JsonPath, report: Report): void {
  // 样式整体不是对象：这一处报错，不再往下查
  if (!isPlainObject(marks)) {
    report('invalid-value', path)
    return
  }
  // 逐个样式键校验，每个问题的路径都落在具体的键上
  for (const [key, value] of Object.entries(marks)) {
    const at = [...path, key]
    // 布尔样式、颜色、字号、字体、链接各有各的取值规则，没登记的键按未知样式报
    switch (key) {
      case 'bold':
      case 'italic':
      case 'underline':
      case 'lineThrough':
      case 'superscript':
      case 'subscript':
        // 加粗、斜体、下划线、删除线、上下标只能是布尔值
        if (typeof value !== 'boolean')
          report('invalid-value', at)
        break
      case 'color':
      case 'background':
        // 文字色与背景色必须是模型认可的颜色写法
        if (!isRichColor(value))
          report('invalid-value', at)
        break
      case 'fontSize':
        // 字号必须在模型允许的范围内
        if (!isRichFontSize(value))
          report('invalid-value', at)
        break
      case 'fontFamily':
        // 字体族必须是合法的字体写法
        if (!isRichFontFamily(value))
          report('invalid-value', at)
        break
      case 'link':
        // 链接必须是字符串，而且是已经收成安全形态的地址：经安全化后会变样的（如 javascript:）报 unsafe-link
        if (typeof value !== 'string')
          report('invalid-value', at)
        else if (toSafeLinkHref(value) !== value)
          report('unsafe-link', at)
        break
      default:
        // 其余的键：不在登记的样式键清单里就是未知样式
        if (!(RICH_MARK_KEYS as readonly string[]).includes(key))
          report('unknown-mark', at)
    }
  }
  // 上标与下标互斥，同时为真是自相矛盾的写法
  if (marks.superscript === true && marks.subscript === true)
    report('conflicting-marks', path)
}

/** 检查一个块里的行内内容列表：文字、字段、换行三种行内元素各有必填项与允许的键。 */
function checkRuns(runs: unknown, path: JsonPath, report: Report): void {
  // runs 缺失报 missing，类型不对报 invalid-value，都不再往下查
  if (!Array.isArray(runs)) {
    report(runs === undefined ? 'missing' : 'invalid-value', path)
    return
  }
  runs.forEach((run: unknown, index) => {
    const at = [...path, index]
    // 每一项必须是普通对象
    if (!isPlainObject(run)) {
      report('invalid-value', at)
      return
    }
    // 按行内类型分支：text 要字符串文字，field 要非空字段名与可选的格式对象，break 不带别的内容
    switch (run.type) {
      case 'text':
        checkKeys(run, ['type', 'text', 'marks'], at, report)
        // 文字内容必须是字符串，缺失与类型不对分开报
        if (typeof run.text !== 'string')
          report(run.text === undefined ? 'missing' : 'invalid-value', [...at, 'text'])
        break
      case 'field':
        checkKeys(run, ['type', 'field', 'format', 'marks'], at, report)
        // 字段名必须是非空字符串
        if (typeof run.field !== 'string' || run.field.trim() === '')
          report(run.field === undefined ? 'missing' : 'invalid-value', [...at, 'field'])
        // 格式参数可以不给；给了就必须是能原样存成 JSON 的普通对象
        if (run.format !== undefined && (!isPlainObject(run.format) || findJsonViolation(run.format) !== undefined))
          report('invalid-value', [...at, 'format'])
        break
      case 'break':
        checkKeys(run, ['type'], at, report)
        return
      default:
        report(run.type === undefined ? 'missing' : 'unknown-inline', [...at, 'type'])
        return
    }
    // 换行没有样式；文字与字段带样式时单独检查
    if (run.marks !== undefined)
      checkMarks(run.marks, [...at, 'marks'], report)
  })
}

/** 检查一组块（段落、标题、列表、分隔线），depth 是当前所处的列表嵌套层数，列表项里的块递归检查。 */
function checkBlocks(blocks: unknown, path: JsonPath, depth: number, report: Report): void {
  // blocks 缺失报 missing，类型不对报 invalid-value，都不再往下查
  if (!Array.isArray(blocks)) {
    report(blocks === undefined ? 'missing' : 'invalid-value', path)
    return
  }
  blocks.forEach((block: unknown, index) => {
    const at = [...path, index]
    // 每一项必须是普通对象
    if (!isPlainObject(block)) {
      report('invalid-value', at)
      return
    }
    // 按块类型分支：段落与标题带行内内容和可选对齐，列表带有序标记、起始序号与列表项，分隔线不带别的内容
    switch (block.type) {
      case 'paragraph':
        checkKeys(block, ['type', 'runs', 'align'], at, report)
        checkRuns(block.runs, [...at, 'runs'], report)
        // 对齐方式可以不给；给了就必须是合法取值
        if (block.align !== undefined && !isRichAlign(block.align))
          report('invalid-value', [...at, 'align'])
        break
      case 'heading':
        checkKeys(block, ['type', 'level', 'runs', 'align'], at, report)
        // 标题级别只认 1、2、3
        if (block.level !== 1 && block.level !== 2 && block.level !== 3)
          report(block.level === undefined ? 'missing' : 'invalid-value', [...at, 'level'])
        checkRuns(block.runs, [...at, 'runs'], report)
        if (block.align !== undefined && !isRichAlign(block.align))
          report('invalid-value', [...at, 'align'])
        break
      case 'list': {
        checkKeys(block, ['type', 'ordered', 'start', 'items'], at, report)
        // 再往里嵌一层就超出列表允许的嵌套深度
        if (depth + 1 > RICH_TEXT_MAX_LIST_DEPTH)
          report('list-too-deep', at)
        // 有序标记是必填的布尔值
        if (typeof block.ordered !== 'boolean')
          report(block.ordered === undefined ? 'missing' : 'invalid-value', [...at, 'ordered'])
        // 起始序号可以不给；给了必须是 0 到 999999 的整数
        if (block.start !== undefined && !(Number.isInteger(block.start) && (block.start as number) >= 0 && (block.start as number) <= 999_999))
          report('invalid-value', [...at, 'start'])
        // 列表项不是数组：报问题并跳过对列表项的检查
        if (!Array.isArray(block.items)) {
          report(block.items === undefined ? 'missing' : 'invalid-value', [...at, 'items'])
          break
        }
        block.items.forEach((item: unknown, itemIndex) => {
          const itemPath = [...at, 'items', itemIndex]
          // 每个列表项必须是普通对象，它的 blocks 带着加深一层的深度递归检查
          if (!isPlainObject(item)) {
            report('invalid-value', itemPath)
            return
          }
          checkKeys(item, ['blocks'], itemPath, report)
          checkBlocks(item.blocks, [...itemPath, 'blocks'], depth + 1, report)
        })
        break
      }
      case 'divider':
        checkKeys(block, ['type'], at, report)
        break
      default:
        report(block.type === undefined ? 'missing' : 'unknown-block', [...at, 'type'])
    }
  })
}

/**
 * 检查一个值是不是合规的富文本文档，返回全部问题；没有问题时返回空数组。不认识的块、行内类型与样式键、
 * 认识的对象上多出来的键都报出来，不抛异常也不静默丢掉。
 *
 * @example
 * checkRichTextDocument({ blocks: [{ type: 'quote', runs: [] }] })
 * // [{ code: 'unknown-block', path: ['blocks', 0, 'type'] }]
 */
export function checkRichTextDocument(value: unknown): RichTextIssue[] {
  const issues: RichTextIssue[] = []
  const report: Report = (code, path) => issues.push({ code, path })
  // 根不是对象：整份文档都不成立，直接返回
  if (!isPlainObject(value)) {
    report('invalid-document', [])
    return issues
  }
  checkKeys(value, ['blocks'], [], report)
  // blocks 不是数组：无法再往里查，直接返回
  if (!Array.isArray(value.blocks)) {
    report('invalid-document', ['blocks'])
    return issues
  }
  checkBlocks(value.blocks, ['blocks'], 0, report)
  return issues
}
