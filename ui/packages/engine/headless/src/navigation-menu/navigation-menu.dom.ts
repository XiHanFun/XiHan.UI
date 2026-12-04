/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 机器与连接层共用的子级 DOM 读侧：只在事件处理器与动作里调用，渲染期（Vue 的 computed / WC 的 wire）不得调用。

import type { PositionOptions, Scope } from '@xihan-ui/core'
import { contains, isItemDisabled, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { navigationMenuAnatomy, navigationMenuPartId } from './navigation-menu.anatomy'

const scoped = (part: string): string => `[data-scope="${navigationMenuAnatomy.name}"][data-part="${part}"]`

const BRANCH_CONTENT = scoped('branch-content')
/** 子级与面板：往上找子级时以面板为界，不越出这一张面板。 */
const BRANCH_OR_PANEL = `${BRANCH_CONTENT}, ${scoped('content')}`

/**
 * 一个节点所在的子级路径，由外到内：它外面套着的每一层子级容器的 value。直接放在面板里的为空。
 * 节点自己是子级容器时不算它自己
 */
export function branchChainOf(el: Element): string[] {
  const chain: string[] = []
  let node = el.parentElement?.closest<HTMLElement>(BRANCH_OR_PANEL) ?? null
  while (node && node.matches(BRANCH_CONTENT)) {
    chain.unshift(node.getAttribute(ITEM_VALUE_ATTR) ?? '')
    node = node.parentElement?.closest<HTMLElement>(BRANCH_OR_PANEL) ?? null
  }
  return chain
}

/** 焦点落在展开路径上的哪一枝里：由内往外找第一枝装着焦点的，报它的 value 与开关；焦点不在任何一枝里时为 null。 */
export function branchHoldingFocus(scope: Scope, path: readonly string[]): { value: string, trigger: HTMLElement | null } | null {
  const active = scope.getActiveElement()
  for (let index = path.length - 1; index >= 0; index--) {
    const value = path[index]!
    const content = scope.getById(navigationMenuPartId(scope, 'branch-content', value))
    if (content && contains(content, active))
      return { value, trigger: scope.getById(navigationMenuPartId(scope, 'branch-trigger', value)) }
  }
  return null
}

/** 从 from 收到 to 时被收起的那几枝里有没有装着焦点的：收起的子级撤出交互，焦点会跟着掉出文档。 */
export function closingHoldsFocus(scope: Scope, from: readonly string[], to: readonly string[]): boolean {
  return branchHoldingFocus(scope, from.filter(value => !to.includes(value))) != null
}

/**
 * 一张面板里当前页链接所在的那几层子级，由外到内；当前页不在子级里时为空。路上哪一层的开关禁用，
 * 就停在它外面一层：禁用的那一枝展不开。以 aria-current 为准：手写部件与按 collection 铺开的结构都由连接层写它，
 * 两条路一个判据
 */
export function currentBranchPathIn(scope: Scope, value: string): string[] {
  const content = scope.getById(navigationMenuPartId(scope, 'content', value))
  const current = content?.querySelector<HTMLElement>(`${scoped('link')}[aria-current="page"]`) ?? null
  if (!current)
    return []
  const path: string[] = []
  for (const branch of branchChainOf(current)) {
    const trigger = scope.getById(navigationMenuPartId(scope, 'branch-trigger', branch))
    if (!trigger || isItemDisabled(trigger))
      break
    path.push(branch)
  }
  return path
}

/**
 * 侧向弹出的子级贴着开关落位的参数。浮面的起始缘压在开关所在那块浮面（面板外壳、面板或外一层子级）的外缘上，
 * 两道描边叠成一道、中间不留缝，指针从开关横着划进子级不会离开导航；首行与开关同高，浮面的上描边与内边距往上让出去。
 * 坐标走包含块（外一层浮面）的布局系，随面板一起进退场缩放
 */
export function branchPopoutOptions(scope: Scope, value: string, dir: string | undefined): PositionOptions {
  const trigger = scope.getById(navigationMenuPartId(scope, 'branch-trigger', value))
  const floating = scope.getById(navigationMenuPartId(scope, 'branch-content', value))
  const win = scope.getWin()
  const rtl = (dir ?? (trigger ? win.getComputedStyle(trigger).direction : 'ltr')) === 'rtl'
  let offset = 0
  let crossOffset = 0
  if (trigger) {
    const panel = trigger.closest<HTMLElement>(scoped('content'))
    const surface = trigger.parentElement?.closest<HTMLElement>(BRANCH_OR_PANEL) ?? null
    // 面板装在共享外壳里时，看得见的那块浮面是外壳
    const outer = surface && surface !== panel ? surface : (trigger.closest<HTMLElement>(scoped('viewport')) ?? panel)
    if (outer) {
      const edge = outer.getBoundingClientRect()
      const own = trigger.getBoundingClientRect()
      const style = win.getComputedStyle(outer)
      offset = rtl
        ? own.left - edge.left - (Number.parseFloat(style.borderLeftWidth) || 0)
        : edge.right - own.right - (Number.parseFloat(style.borderRightWidth) || 0)
    }
  }
  if (floating) {
    const style = win.getComputedStyle(floating)
    crossOffset = -((Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.borderTopWidth) || 0))
  }
  return {
    placement: rtl ? 'left-start' : 'right-start',
    offset: Math.max(0, offset),
    crossOffset,
    strategy: 'absolute',
    dir: rtl ? 'rtl' : 'ltr',
  }
}
