/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 工作簿模型与 OOXML 写出：带类型的单元格、数字格式、粗体与对齐、合并单元格、列宽与冻结窗格。

import type { XlsxDateTime } from './date'
import type { ZipOptions } from './zip'
import { excelSerial, hasTime } from './date'
import { XlsxError } from './errors'
import { cellRef, escapeCellText, escapeXml } from './xml'
import { writeZip } from './zip'

/** xlsx 的 MIME 类型。 */
export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** 水平对齐。 */
export type XlsxAlign = 'left' | 'center' | 'right'

/** 各类单元格共有的样式。 */
export interface XlsxCellStyle {
  readonly bold?: boolean
  readonly align?: XlsxAlign
}

/** 文本单元格；最长 32767 个字符。 */
export interface XlsxTextCell extends XlsxCellStyle {
  readonly type: 'text'
  readonly value: string
}

/** 数字单元格；值须是有限数。 */
export interface XlsxNumberCell extends XlsxCellStyle {
  readonly type: 'number'
  readonly value: number
  /** Excel 数字格式代码，如 #,##0.00、0.0%；缺省 General。 */
  readonly format?: string
}

/** 日期单元格：不带时区的墙上时间，1900-01-01 至 9999-12-31。 */
export interface XlsxDateCell extends XlsxCellStyle {
  readonly type: 'date'
  readonly value: XlsxDateTime
  /** Excel 日期格式代码；缺省带时刻时 yyyy-mm-dd hh:mm:ss，不带时 yyyy-mm-dd。 */
  readonly format?: string
}

/** 布尔单元格。 */
export interface XlsxBooleanCell extends XlsxCellStyle {
  readonly type: 'boolean'
  readonly value: boolean
}

/** 一个单元格。 */
export type XlsxCell = XlsxTextCell | XlsxNumberCell | XlsxDateCell | XlsxBooleanCell

/** 一行：下标即列号，null 与空位是空格子。 */
export type XlsxRow = readonly (XlsxCell | null | undefined)[]

/** 合并区：左上角的行列（0 起）与跨度，至少两格。 */
export interface XlsxMerge {
  readonly row: number
  readonly column: number
  readonly rowSpan: number
  readonly columnSpan: number
}

/** 冻结窗格：顶部冻结的行数与左侧冻结的列数。 */
export interface XlsxFrozen {
  readonly rows: number
  readonly columns: number
}

/** 一张工作表。 */
export interface XlsxSheet {
  /** 表名：1–31 个字符，不含 [ ] : * ? / \，不以 ' 开头或结尾，工作簿内不区分大小写地唯一。 */
  readonly name: string
  readonly rows: readonly XlsxRow[]
  /** 合并区，彼此不重叠。 */
  readonly merges?: readonly XlsxMerge[]
  /** 列宽（字符数），下标即列号；空位用缺省宽度。 */
  readonly columnWidths?: readonly (number | null | undefined)[]
  readonly frozen?: XlsxFrozen
}

/** 工作簿。 */
export interface XlsxWorkbook {
  readonly sheets: readonly XlsxSheet[]
}

/** 写出选项。 */
export type XlsxWriteOptions = ZipOptions

const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships'
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const INVALID_NAME = /[[\]:*?/\\]/
const MAX_TEXT = 32_767

/** 把任意文本整理成合法的表名：不允许的字符换成空格，去掉首尾的 '，截到 31 个字符；结果为空时用 fallback。 */
export function sheetName(text: string, fallback = 'Sheet1'): string {
  const cleaned = text.replace(/[[\]:*?/\\]/g, ' ').trim().replace(/^'+|'+$/g, '').trim().slice(0, 31).trim()
  return cleaned === '' ? fallback : cleaned
}

interface Style {
  readonly numFmt: number
  readonly bold: boolean
  readonly align: XlsxAlign | undefined
}

/** 一次写出里登记的数字格式与单元格样式；样式 0 是缺省样式。 */
class StyleRegistry {
  private readonly formats = new Map<string, number>()
  private readonly indexes = new Map<string, number>([['0||', 0]])
  private readonly styles: Style[] = [{ numFmt: 0, bold: false, align: undefined }]

  /** 样式去重：按数字格式、加粗与对齐取下标，没见过的组合才新增。 */
  index(format: string | undefined, bold: boolean, align: XlsxAlign | undefined): number {
    const numFmt = format === undefined || format === 'General' ? 0 : this.format(format)
    const key = `${numFmt}|${bold ? 'b' : ''}|${align ?? ''}`
    let index = this.indexes.get(key)
    // 第一次见这个组合：追加并登记
    if (index === undefined) {
      index = this.styles.length
      this.styles.push({ numFmt, bold, align })
      this.indexes.set(key, index)
    }
    return index
  }

  /** 自定义数字格式分配编号，相同代码复用；内置格式占用 0 到 163，自定义从 164 起。 */
  private format(code: string): number {
    let id = this.formats.get(code)
    // 第一次见这个格式代码
    if (id === undefined) {
      id = 164 + this.formats.size
      this.formats.set(code, id)
    }
    return id
  }

  /** 输出 styles.xml：自定义数字格式、常规与加粗两种字体、基础填充与边框，以及按登记顺序排列的单元格样式。 */
  xml(): string {
    const numFmts = [...this.formats].map(([code, id]) => `<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`).join('')
    const xfs = this.styles.map((style) => {
      const attrs = `numFmtId="${style.numFmt}" fontId="${style.bold ? 1 : 0}" fillId="0" borderId="0" xfId="0"`
        + `${style.numFmt ? ' applyNumberFormat="1"' : ''}${style.bold ? ' applyFont="1"' : ''}${style.align ? ' applyAlignment="1"' : ''}`
      return style.align ? `<xf ${attrs}><alignment horizontal="${style.align}" vertical="center"/></xf>` : `<xf ${attrs}/>`
    }).join('')
    return `${XML_HEAD}<styleSheet xmlns="${MAIN_NS}">`
      + `${this.formats.size > 0 ? `<numFmts count="${this.formats.size}">${numFmts}</numFmts>` : ''}`
      + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>'
      + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
      + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + `<cellXfs count="${this.styles.length}">${xfs}</cellXfs>`
      + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
      + '</styleSheet>'
  }
}

/** 构造带出错位置（表、行、列）的单元格非法错误。 */
function invalidCell(sheet: number, row: number, column: number): XlsxError {
  return new XlsxError('invalid-cell', { sheet, row, column })
}

/** 输出一个单元格的 XML；值与类型对不上时抛 invalid-cell。文本写成内联字符串，日期换成 Excel 序列值。 */
function cellXml(cell: XlsxCell, sheet: number, row: number, column: number, styles: StyleRegistry): string {
  const ref = cellRef(row, column)
  const format = cell.type === 'number' || cell.type === 'date' ? cell.format : undefined
  // 按单元格类型分别校验并输出
  switch (cell.type) {
    case 'text': {
      // 文本必须是字符串且不超过单元格长度上限
      if (typeof cell.value !== 'string' || cell.value.length > MAX_TEXT)
        throw invalidCell(sheet, row, column)
      const s = styles.index(undefined, cell.bold === true, cell.align)
      return `<c r="${ref}"${s ? ` s="${s}"` : ''} t="inlineStr"><is><t xml:space="preserve">${escapeCellText(cell.value)}</t></is></c>`
    }
    case 'number': {
      // 数字必须是有限数
      if (typeof cell.value !== 'number' || !Number.isFinite(cell.value))
        throw invalidCell(sheet, row, column)
      const s = styles.index(format, cell.bold === true, cell.align)
      return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${cell.value}</v></c>`
    }
    case 'date': {
      const serial = typeof cell.value === 'object' && cell.value !== null ? excelSerial(cell.value) : null
      // 值不是对象，或不是合法日期
      if (serial === null)
        throw invalidCell(sheet, row, column)
      // 没指定格式时：带时分秒的用日期时间格式，否则只用日期格式
      const s = styles.index(format ?? (hasTime(cell.value) ? 'yyyy-mm-dd hh:mm:ss' : 'yyyy-mm-dd'), cell.bold === true, cell.align)
      return `<c r="${ref}" s="${s}"><v>${serial}</v></c>`
    }
    case 'boolean': {
      // 布尔值必须是真正的布尔
      if (typeof cell.value !== 'boolean')
        throw invalidCell(sheet, row, column)
      const s = styles.index(undefined, cell.bold === true, cell.align)
      return `<c r="${ref}"${s ? ` s="${s}"` : ''} t="b"><v>${cell.value ? 1 : 0}</v></c>`
    }
    default:
      throw invalidCell(sheet, row, column)
  }
}

/** 校验合并区：四个数都是整数、起点非负、跨度至少 1 且总共不止一格，并且彼此不重叠。 */
function checkMerges(sheet: XlsxSheet): void {
  const merges = sheet.merges ?? []
  merges.forEach((merge, index) => {
    const valid = [merge.row, merge.column, merge.rowSpan, merge.columnSpan].every(n => Number.isInteger(n))
      && merge.row >= 0 && merge.column >= 0 && merge.rowSpan >= 1 && merge.columnSpan >= 1
      && merge.rowSpan * merge.columnSpan > 1
    // 合并区本身不合法
    if (!valid)
      throw new XlsxError('invalid-merge', { sheet: sheet.name, merge: index })
    // 与前面已经通过的合并区逐个比对
    for (let other = 0; other < index; other++) {
      const b = merges[other]!
      // 两个矩形在行和列上都有交集：重叠
      if (merge.row < b.row + b.rowSpan && b.row < merge.row + merge.rowSpan && merge.column < b.column + b.columnSpan && b.column < merge.column + merge.columnSpan)
        throw new XlsxError('invalid-merge', { sheet: sheet.name, merge: index })
    }
  })
}

/** 输出工作表 XML：冻结窗格、列宽、行数据、合并区，按 OOXML 要求的顺序排列。 */
function sheetXml(sheet: XlsxSheet, index: number, styles: StyleRegistry): string {
  const parts: string[] = [`${XML_HEAD}<worksheet xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">`]
  const frozenRows = Math.max(0, Math.floor(sheet.frozen?.rows ?? 0))
  const frozenColumns = Math.max(0, Math.floor(sheet.frozen?.columns ?? 0))
  // 有冻结行或冻结列：写冻结窗格，滚动时留在原地
  if (frozenRows > 0 || frozenColumns > 0) {
    // 活动窗格：行列都冻结取右下，只冻行取左下，只冻列取右上
    const pane = frozenRows > 0 && frozenColumns > 0 ? 'bottomRight' : frozenRows > 0 ? 'bottomLeft' : 'topRight'
    const split = `${frozenColumns > 0 ? ` xSplit="${frozenColumns}"` : ''}${frozenRows > 0 ? ` ySplit="${frozenRows}"` : ''}`
    parts.push(`<sheetViews><sheetView workbookViewId="0"><pane${split} topLeftCell="${cellRef(frozenRows, frozenColumns)}" activePane="${pane}" state="frozen"/>`
      + `<selection pane="${pane}"/></sheetView></sheetViews>`)
  }
  // 没有冻结
  else {
    parts.push('<sheetViews><sheetView workbookViewId="0"/></sheetViews>')
  }
  parts.push('<sheetFormatPr defaultRowHeight="15"/>')
  const widths = (sheet.columnWidths ?? [])
    .map((width, column) => (typeof width === 'number' && Number.isFinite(width) && width > 0
      ? `<col min="${column + 1}" max="${column + 1}" width="${Math.min(width, 255)}" customWidth="1"/>`
      : ''))
    .join('')
  // 有给出列宽才输出 cols；只收正的有限数，最宽 255
  if (widths !== '')
    parts.push(`<cols>${widths}</cols>`)
  parts.push('<sheetData>')
  sheet.rows.forEach((row, r) => {
    const cells = row.map((cell, c) => (cell ? cellXml(cell, index, r, c, styles) : '')).join('')
    // 整行都是空：不输出这一行
    if (cells !== '')
      parts.push(`<row r="${r + 1}">${cells}</row>`)
  })
  parts.push('</sheetData>')
  const merges = sheet.merges ?? []
  // 有合并区才输出
  if (merges.length > 0) {
    const refs = merges.map(merge => `<mergeCell ref="${cellRef(merge.row, merge.column)}:${cellRef(merge.row + merge.rowSpan - 1, merge.column + merge.columnSpan - 1)}"/>`).join('')
    parts.push(`<mergeCells count="${merges.length}">${refs}</mergeCells>`)
  }
  parts.push('</worksheet>')
  return parts.join('')
}

/** 校验工作簿：至少一张表、表名合法且互不重名、各表的合并区合法。 */
function checkSheets(workbook: XlsxWorkbook): void {
  // 一张表都没有
  if (workbook.sheets.length === 0)
    throw new XlsxError('empty-workbook')
  const names = new Set<string>()
  workbook.sheets.forEach((sheet, index) => {
    const { name } = sheet
    // 表名须是 1 到 31 个字符的字符串，不含非法字符，也不能以单引号开头或结尾
    if (typeof name !== 'string' || name.length === 0 || name.length > 31 || INVALID_NAME.test(name) || name.startsWith('\'') || name.endsWith('\''))
      throw new XlsxError('invalid-sheet-name', { sheet: index, name })
    const key = name.toLowerCase()
    // Excel 的表名不区分大小写，同名视为重复
    if (names.has(key))
      throw new XlsxError('duplicate-sheet-name', { sheet: index, name })
    names.add(key)
    checkMerges(sheet)
  })
}

/**
 * 把工作簿写成 xlsx 文件的字节。只写最小的 OOXML 部件：内容类型、关系、工作簿、样式表与各工作表；
 * 文本用内联字符串，不写共享字符串表。表名、合并区或单元格不合法时抛出 XlsxError。
 */
export async function writeXlsx(workbook: XlsxWorkbook, options: XlsxWriteOptions = {}): Promise<Uint8Array<ArrayBuffer>> {
  checkSheets(workbook)
  const styles = new StyleRegistry()
  const sheets = workbook.sheets.map((sheet, index) => sheetXml(sheet, index, styles))
  const contentTypes = [
    `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`,
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    ...sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`),
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '</Types>',
  ].join('')
  const rootRels = [
    `${XML_HEAD}<Relationships xmlns="${PACKAGE_REL_NS}">`,
    `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/>`,
    '</Relationships>',
  ].join('')
  const workbookXml = [
    `${XML_HEAD}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><bookViews><workbookView/></bookViews><sheets>`,
    ...workbook.sheets.map((sheet, i) => `<sheet name="${escapeXml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`),
    '</sheets></workbook>',
  ].join('')
  const workbookRels = [
    `${XML_HEAD}<Relationships xmlns="${PACKAGE_REL_NS}">`,
    ...sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL_NS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`),
    `<Relationship Id="rId${sheets.length + 1}" Type="${REL_NS}/styles" Target="styles.xml"/>`,
    '</Relationships>',
  ].join('')
  const encoder = new TextEncoder()
  return writeZip([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypes) },
    { name: '_rels/.rels', data: encoder.encode(rootRels) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRels) },
    { name: 'xl/styles.xml', data: encoder.encode(styles.xml()) },
    ...sheets.map((xml, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: encoder.encode(xml) })),
  ], options)
}

/** 把 xlsx 字节包成 Blob。 */
export function xlsxBlob(bytes: Uint8Array<ArrayBuffer>): Blob {
  return new Blob([bytes], { type: XLSX_MIME })
}
