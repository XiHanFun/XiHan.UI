/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 树形的层级键：往里 / 往外那一对方向键落到哪一行、做什么。Tree、TreeSelect、JsonViewer 共用。

/** 判层级键要的那一行的最小形状。 */
export interface TreeNavRow {
  readonly value: string
  readonly branch: boolean
  readonly expanded: boolean
  /** 禁用的分支展不开也收不起；没有禁用语义的树（JsonViewer）不给。 */
  readonly disabled?: boolean
  readonly parent: string | null
}

export type TreeArrowIntent
  = | { readonly kind: 'expand' | 'collapse', readonly value: string }
    | { readonly kind: 'focus', readonly value: string }

/**
 * 往里键：收起的分支展开，展开的分支进入首个子项；往外键：展开的分支收起，收起的分支与叶子回到父项。
 * 禁用的分支展不开也收不起，进出子项照常走（移动焦点不是对节点的操作）。
 * 返回 null 表示无事可做（没有焦点行、叶子上按往里键、根层按往外键、展开的分支没有子项），调用方放行这个键。
 */
export function treeArrowIntent(
  toward: 'forward' | 'backward',
  row: TreeNavRow | undefined,
  firstChildOf: (value: string) => string | undefined,
): TreeArrowIntent | null {
  if (toward === 'forward') {
    if (!row?.branch)
      return null
    if (!row.expanded)
      return row.disabled ? null : { kind: 'expand', value: row.value }
    const child = firstChildOf(row.value)
    return child === undefined ? null : { kind: 'focus', value: child }
  }
  if (row?.branch && row.expanded)
    return row.disabled ? null : { kind: 'collapse', value: row.value }
  return row?.parent == null ? null : { kind: 'focus', value: row.parent }
}
