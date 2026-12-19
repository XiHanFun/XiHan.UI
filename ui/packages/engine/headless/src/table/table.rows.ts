/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CascadeNodeLike } from '@xihan-ui/core'
import type {
  TableRowDef,
  TableSelection,
  TableSelectionMode,
  TableSelectionState,
  TableVisibleRow,
} from './table.types'

/**
 * 行集合的纯算法：摊平与选择集合的推导，不碰 DOM、不认识状态机。
 * 连接层在 Vue 的 render 期就要用到它们，此时 DOM 尚不存在。
 */

/**
 * 全部展开要展开的行，按定义序：有子行的，与声明了 expandable 的（详情行）。
 * 与摊平同一套判据：id 重复只认先出现的那一行，parentId 指向不存在的行不算数。
 */
export function expandableTableRows(rows: readonly TableRowDef[]): string[] {
  const seen = new Set<string>()
  const unique: TableRowDef[] = []
  // 同一个 id 只认先出现的行
  for (const row of rows) {
    if (seen.has(row.id))
      continue
    seen.add(row.id)
    unique.push(row)
  }
  const parents = new Set<string>()
  // 记下被子行指向的父行（父行必须存在）
  for (const row of unique) {
    if (row.parentId != null && seen.has(row.parentId))
      parents.add(row.parentId)
  }
  return unique.filter(row => parents.has(row.id) || !!row.expandable).map(row => row.id)
}

/**
 * 把行定义摊平成可见行序列：数据行逐条排开，展开着的行紧随其后插一条详情行。
 * 这是行号（aria-rowindex）的算法源头，方向键与 Home/End 也在这个序列上走。
 * 不可展开的行即便在展开集合里也不出详情行。
 * id 重复时只认先出现的那一行，否则两行会在 DOM 上抢同一个 data-value。
 */
export function flattenTableRows(
  rows: readonly TableRowDef[],
  expandedValue: readonly string[],
): TableVisibleRow[] {
  const expanded = new Set(expandedValue)

  // 先按定义序建父子。id 重复只认先出现的那一行，否则两行会在 DOM 上抢同一个 data-value
  const seen = new Set<string>()
  const unique: TableRowDef[] = []
  // 同一个 id 只认先出现的行
  for (const row of rows) {
    if (seen.has(row.id))
      continue
    seen.add(row.id)
    unique.push(row)
  }

  const childrenOf = new Map<string, TableRowDef[]>()
  // 解析过的父行 id：作者写的 parentId 可能指向不存在的行，这里记的是判过之后的那个
  const parentOf = new Map<string, string | null>()
  const roots: TableRowDef[] = []
  // 建父子关系：父行不存在的子行按根行处理
  for (const row of unique) {
    // 父行不存在时按根行处理：吞掉这一行会让数据凭空少一条，比排错位置更难查
    const parent = row.parentId != null && seen.has(row.parentId) ? row.parentId : null
    parentOf.set(row.id, parent)
    // 根行
    if (parent == null) {
      roots.push(row)
      continue
    }
    const list = childrenOf.get(parent)
    // 这个父行已有孩子列表：追加，否则新建
    if (list)
      list.push(row)
    else
      childrenOf.set(parent, [row])
  }

  const out: TableVisibleRow[] = []

  const walk = (list: readonly TableRowDef[], level: number, prefix: string): void => {
    list.forEach((row, i) => {
      const kids = childrenOf.get(row.id)
      const hasKids = !!kids && kids.length > 0
      // 有子行的行以子行为展开对象；没有子行的才看 expandable（详情行）
      const expandable = hasKids || !!row.expandable
      const isExpanded = expandable && expanded.has(row.id)
      const disabled = !!row.disabled
      // 编号取定义序里的下标，不取可见序：收起某一枝时仍在场的行编号一个都不变
      const outline = prefix ? `${prefix}.${i + 1}` : String(i + 1)

      out.push({
        id: row.id,
        kind: 'data',
        disabled,
        expandable,
        expanded: isExpanded,
        index: out.length,
        parentId: parentOf.get(row.id) ?? null,
        level,
        posInSet: i + 1,
        setSize: list.length,
        outline,
      })

      // 没展开：不出子行与详情行
      if (!isExpanded)
        return
      // 有子行：展开的是子行，递归往下排
      if (hasKids) {
        walk(kids, level + 1, outline)
        return
      }
      // 一行不可能既展开出子行、又展开出一块详情，两者互斥
      out.push({
        id: row.id,
        kind: 'expanded',
        disabled,
        expandable,
        expanded: true,
        index: out.length,
        parentId: row.id,
        level: level + 1,
        posInSet: 1,
        setSize: 1,
        outline,
      })
    })
  }

  walk(roots, 1, '')
  return out
}

/**
 * 用户能不能展开这一行：与摊平同一口径，有子行或标了 expandable 才算可展开，再除去禁用行。
 * 子行同样只认先出现的那一份 id；不在 rows 里的行一律不可展开。
 */
export function tableRowCanExpand(rows: readonly TableRowDef[], id: string): boolean {
  const seen = new Set<string>()
  let target: TableRowDef | undefined
  let hasKids = false
  // 只看先出现的行：找目标行，并看有没有行把它当父
  for (const row of rows) {
    if (seen.has(row.id))
      continue
    seen.add(row.id)
    if (row.id === id)
      target = row
    else if (row.parentId === id)
      hasKids = true
  }
  return !!target && !target.disabled && (hasKids || !!target.expandable)
}

/**
 * 把带 parentId 的扁平行摊回树，喂给级联算法：它只认 value / disabled / children。
 * 指向不存在的父行按根行算，与摊平的口径一致；id 重复只认先出现的那一行。
 */
export function tableCascadeRoots(rows: readonly TableRowDef[]): CascadeNodeLike[] {
  interface Node { value: string, disabled?: boolean, children: Node[] }
  const nodes = new Map<string, Node>()
  // 每个 id 建一个节点，重复的取先出现的
  for (const row of rows) {
    if (!nodes.has(row.id))
      nodes.set(row.id, { value: row.id, disabled: row.disabled, children: [] })
  }
  const roots: Node[] = []
  const placed = new Set<string>()
  // 按定义序把节点挂到父节点下
  for (const row of rows) {
    if (placed.has(row.id))
      continue
    placed.add(row.id)
    const node = nodes.get(row.id)!
    const parent = row.parentId != null && row.parentId !== row.id ? nodes.get(row.parentId) : undefined
    // 找到父节点：挂成孩子，否则当根
    if (parent)
      parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

/**
 * 级联下全选能够得着的叶行：没有子行、自己不禁用、祖先也不禁用。
 * 禁用行的子树整棵冻结，它的父行因此永远勾不满——全选的基数与三态只能按这些叶行算。
 */
export function tableCascadeSelectableLeaves(rows: readonly TableRowDef[]): string[] {
  const out: string[] = []
  // 收集够得着的叶行
  const walk = (nodes: readonly CascadeNodeLike[]): void => {
    for (const node of nodes) {
      // 禁用的行连同它的子树一起跳过
      if (node.disabled)
        continue
      const kids = node.children ?? []
      // 没有子行：是叶行，收下；否则往下找
      if (kids.length === 0)
        out.push(node.value)
      else walk(kids)
    }
  }
  walk(tableCascadeRoots(rows))
  return out
}

/**
 * 可选行：未禁用的数据行，全选的基数与三态都按它算。
 * id 重复同样只认先出现的那一行。
 */
export function tableSelectableRowIds(rows: readonly TableRowDef[]): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  // 同一个 id 只认先出现的行
  for (const row of rows) {
    if (seen.has(row.id))
      continue
    seen.add(row.id)
    // 禁用的行不可选
    if (!row.disabled)
      out.push(row.id)
  }
  return out
}

/**
 * 把选中集合摊成显式 id 数组；'all' 摊成当前可选行全集，跨页的部分在摊平那一刻丢失。
 */
export function tableSelectionIds(
  selection: TableSelection,
  ids: readonly string[],
): string[] {
  return [...new Set(selection === 'all' ? ids : selection)]
}

/** 这一行在选中集合里吗：裸 'all' 时全部算选中。 */
export function tableRowSelected(selection: TableSelection, id: string): boolean {
  return selection === 'all' || selection.includes(id)
}

/**
 * 全选把手的三态。ids 是可选行全集。
 * 一行可选的都没有时恒为 unchecked，此时 'all' 也无从落地。
 */
export function tableSelectionState(
  selection: TableSelection,
  ids: readonly string[],
): TableSelectionState {
  // 没有可选行：恒为未选
  if (ids.length === 0)
    return 'unchecked'
  // 裸 'all'：全选
  if (selection === 'all')
    return 'checked'
  const hit = ids.filter(id => selection.includes(id)).length
  // 一行都没选中
  if (hit === 0)
    return 'unchecked'
  return hit === ids.length ? 'checked' : 'indeterminate'
}

/**
 * 切换单行选中。ids 是可选行全集（'all' 摊平的基准）。
 * 单选也允许再点一次取消。
 */
export function tableToggleRowSelection(
  selection: TableSelection,
  id: string,
  mode: TableSelectionMode,
  ids: readonly string[],
): string[] {
  const current = tableSelectionIds(selection, ids)
  // 不可选：原样返回
  if (mode === 'none')
    return current
  // 已选中：取消选中
  if (current.includes(id))
    return current.filter(v => v !== id)
  return mode === 'single' ? [id] : [...current, id]
}

/**
 * 全选把手：当前可选行全被选中就整段摘掉，否则整段并进来。
 * 摘掉那一路只动可选行，选中着的禁用行留在集合里。
 */
export function tableToggleSelectAll(
  selection: TableSelection,
  ids: readonly string[],
): string[] {
  const current = tableSelectionIds(selection, ids)
  const all = ids.length > 0 && ids.every(id => current.includes(id))
  // 可选行已全选：只摘掉可选行（选中着的禁用行留着）；否则并入
  if (all)
    return current.filter(v => !ids.includes(v))
  return [...new Set([...current, ...ids])]
}
