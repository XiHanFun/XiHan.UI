/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { InjectionKey } from 'vue'
import type { SideNavContext } from './use-side-nav'
import { inject, provide } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<SideNavContext>('xh-side-nav', '[xh] SideNav 部件必须用在 XhSideNavRoot 内')

export const provideSideNav = ctx.provide

export const useSideNavContext = ctx.use

/** 分支上下文：子部件从中取所属分支的 value，不必逐个再声明。 */
const NODE_KEY: InjectionKey<{ value: string }> = Symbol.for('xh-side-nav-node')

/** 提供分支身份，供分支内的部件取用 */
export function provideSideNavNode(node: { value: string }): void {
  provide(NODE_KEY, node)
}

/** 取所在分支的身份；不在 XhSideNavBranch 里使用会直接报错 */
export function useSideNavNodeContext(): { value: string } {
  const node = inject(NODE_KEY, null)
  // 没有分支上下文：分支部件放错了位置，直接报错提示
  if (!node)
    throw new Error('[xh] SideNav 分支部件必须用在 XhSideNavBranch 内')
  return node
}

/** 列表项接住它包着的那条链接报上来的身份：搜索时按它决定整行收不收。链接卸下时报 null。 */
type ReportItemValue = (value: string | null) => void
const ITEM_KEY: InjectionKey<ReportItemValue> = Symbol.for('xh-side-nav-item')

/** 提供列表项的身份登记函数，由其内的链接把自己的 value 报上来 */
export function provideSideNavItem(report: ReportItemValue): void {
  provide(ITEM_KEY, report)
}

/** 链接没包在列表项里时取不到，即不报。 */
export function useSideNavItemContext(): ReportItemValue | null {
  return inject(ITEM_KEY, null)
}

/**
 * 分组上下文：value 是分组身份，group-list 据此与 group-label 配对；
 * join 收集成员：链接与分支挂上时登记自己的 value，返回撤销函数。
 */
export interface SideNavGroupContext {
  readonly value: string
  join: (value: string) => () => void
}
const GROUP_KEY: InjectionKey<SideNavGroupContext> = Symbol.for('xh-side-nav-group')

/** 提供分组身份与成员登记函数，供组内的链接与分支登记自己 */
export function provideSideNavGroup(group: SideNavGroupContext): void {
  provide(GROUP_KEY, group)
}

/** 不在分组里的链接与分支取不到，不登记。 */
export function useSideNavGroupContext(): SideNavGroupContext | null {
  return inject(GROUP_KEY, null)
}
