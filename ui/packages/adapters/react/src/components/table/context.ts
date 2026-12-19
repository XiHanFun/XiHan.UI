/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { TableColumnProps, TableRowProps } from '@xihan-ui/headless'
import type { TableContext } from './use-table'
import { createContext, useContext } from 'react'
import { createStrictContext } from '../../runtime/strict-context'

/** 行所在的区段，决定同一个 row 部件渲染为表头行、数据行还是脚注行。 */
export type TableSection = 'body' | 'footer' | 'header'

const ctx = createStrictContext<TableContext>('[xh] Table 部件必须用在 XhTableRoot 内')
const SectionCtx = createContext<TableSection>('body')
const RowCtx = createContext<TableRowProps | undefined>(undefined)
const ColumnCtx = createContext<TableColumnProps | undefined>(undefined)
/** 表头行写明的层号，供行里的列头定位自己在多级表头里的哪一格。 */
const HeaderLevelCtx = createContext<number | undefined>(undefined)
/** 表尾行写明的层号，供行里的格子按 footerCellSpan 定位自己在第几行表尾。 */
const FooterLevelCtx = createContext<number | undefined>(undefined)

export const TableProvider = ctx.context
export const TableSectionProvider = SectionCtx
export const TableRowProvider = RowCtx
export const TableColumnProvider = ColumnCtx
export const TableHeaderLevelProvider = HeaderLevelCtx
export const TableFooterLevelProvider = FooterLevelCtx

/** 读所在表头行写明的层号；不在表头行里时为 undefined。 */
export function useOptionalTableHeaderLevel(): number | undefined {
  return useContext(HeaderLevelCtx)
}

/** 读所在表尾行写明的层号；不在表尾行里时为 undefined。 */
export function useOptionalTableFooterLevel(): number | undefined {
  return useContext(FooterLevelCtx)
}

export const useTableContext = ctx.use

/** 取所在区段，无区段声明时按数据行处理。 */
export function useTableSection(): TableSection {
  return useContext(SectionCtx)
}

/** 取所在数据行的上下文（行 id），供行内的把手与格子定位；脱离数据行使用时直接报错。 */
export function useTableRowContext(): TableRowProps {
  const row = useContext(RowCtx)
  // 没有行上下文：部件放错了位置，报错提示而不是渲出一个没有行身份的节点
  if (!row)
    throw new Error('[xh] 行内部件要放在 XhTableRow 里')
  return row
}

/** 取行上下文，表头与脚注单元格不在行内时返回 undefined。 */
export function useOptionalTableRowContext(): TableRowProps | undefined {
  return useContext(RowCtx)
}

/** 取所在列头的上下文（列 id 与层号），供排序、改宽、拖拽把手定位；脱离列头使用时直接报错。 */
export function useTableColumnContext(): TableColumnProps {
  const column = useContext(ColumnCtx)
  // 没有列上下文：把手没放进列头里，报错提示
  if (!column)
    throw new Error('[xh] 排序把手要放在 XhTableColumnHeader 里')
  return column
}

/** 取列上下文，列设置区中的操作按钮不在列标题内时返回 undefined，列身份改由自己的 value 声明。 */
export function useOptionalTableColumnContext(): TableColumnProps | undefined {
  return useContext(ColumnCtx)
}
