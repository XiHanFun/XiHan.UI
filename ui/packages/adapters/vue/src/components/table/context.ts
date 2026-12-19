/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { TableColumnProps, TableRowProps } from '@xihan-ui/headless'
import type { ComputedRef, InjectionKey } from 'vue'
import type { TableContext } from './use-table'
import { inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

/** 行所在的区段，决定同一个 row 部件渲染为表头行、数据行还是脚注行。 */
export type TableSection = 'header' | 'body' | 'footer'

/** 行声明的值，供行内的操作按钮与单元格复用同一份声明。 */
export interface TableRowContext {
  row: ComputedRef<TableRowProps>
}

/** 列声明的值，供列标题中的排序按钮复用同一份声明。 */
export interface TableColumnContext {
  column: ComputedRef<TableColumnProps>
}

const ctx = createStrictContext<TableContext>('xh-table', '[xh] Table 部件必须用在 XhTableRoot 内')
const SECTION_KEY: InjectionKey<TableSection> = Symbol.for('xh-table-section')
const rowCtx = createStrictContext<TableRowContext>('xh-table-row', '[xh] Table 行内部件必须用在 XhTableRow 或 XhTableExpandedRow 内')
const columnCtx = createStrictContext<TableColumnContext>('xh-table-column', '[xh] Table 排序把手必须用在 XhTableColumnHeader 内')
const HEADER_LEVEL_KEY: InjectionKey<ComputedRef<number | undefined>> = Symbol.for('xh-table-header-level')
const FOOTER_LEVEL_KEY: InjectionKey<ComputedRef<number | undefined>> = Symbol.for('xh-table-footer-level')

/** 表头行写明的层号，供行里的列头定位自己在多级表头里的哪一格。 */
export function provideTableHeaderLevel(level: ComputedRef<number | undefined>): void {
  provide(HEADER_LEVEL_KEY, level)
}

/** 读所在表头行的层号（响应式）；不在表头行里时为 null。 */
export function useOptionalTableHeaderLevel(): ComputedRef<number | undefined> | null {
  return inject(HEADER_LEVEL_KEY, null)
}

/** 表尾行写明的层号，供行里的格子按 footerCellSpan 定位自己在第几行表尾。 */
export function provideTableFooterLevel(level: ComputedRef<number | undefined>): void {
  provide(FOOTER_LEVEL_KEY, level)
}

/** 读所在表尾行的层号（响应式）；不在表尾行里时为 null。 */
export function useOptionalTableFooterLevel(): ComputedRef<number | undefined> | null {
  return inject(FOOTER_LEVEL_KEY, null)
}

export const provideTable = ctx.provide

export const useTableContext = ctx.use

/** 向后代提供当前所在的区段（表头 / 表体 / 表尾）。 */
export function provideTableSection(section: TableSection): void {
  provide(SECTION_KEY, section)
}

/** 取所在区段，无区段声明时按数据行处理。 */
export function useTableSection(): TableSection {
  return inject(SECTION_KEY, 'body')
}

export const provideTableRow = rowCtx.provide

export const useTableRowContext = rowCtx.use

/** 注入行上下文，表头与脚注单元格不在行内时返回 null。 */
export const useOptionalTableRowContext = rowCtx.useOptional

export const provideTableColumn = columnCtx.provide

export const useTableColumnContext = columnCtx.use

/** 注入列上下文，列设置区中的操作按钮不在列标题内时返回 null，列身份改由自己的 value 声明。 */
export const useOptionalTableColumnContext = columnCtx.useOptional
