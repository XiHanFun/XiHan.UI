/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CascaderGroupProps, CascaderItemProps } from '@xihan-ui/headless'
import type { CascaderContext } from './use-cascader'
import { createStrictContext } from '../../runtime/strict-context'

export interface CascaderContentContext {
  /** 每次 Content render 独有的登记对象；中断或并发 render 不会改写另一棵待提交树。 */
  renderRegistration: { authoredLoading: boolean }
  authoredLoadingCount: number
  registerLoading: () => () => void
}

const ctx = createStrictContext<CascaderContext>('[xh] Cascader 部件必须用在 XhCascaderRoot 内')
const groupCtx = createStrictContext<CascaderGroupProps>('[xh] Cascader 分组标题必须用在 XhCascaderGroup 内')
const itemCtx = createStrictContext<CascaderItemProps>('[xh] Cascader 条目子部件必须用在 XhCascaderItem 内')
const contentCtx = createStrictContext<CascaderContentContext>('[xh] Cascader Loading 必须用在 XhCascaderContent 内')
const tagCtx = createStrictContext<string>('[xh] Cascader 标签子部件必须用在 XhCascaderTag 内')

export const CascaderProvider = ctx.context
export const CascaderGroupProvider = groupCtx.context
export const CascaderItemProvider = itemCtx.context
export const CascaderContentProvider = contentCtx.context
export const CascaderTagProvider = tagCtx.context

/** 标签声明的路径比较键，供标签中的删除按钮复用同一份声明。 */
export const useCascaderTagContext = tagCtx.use

export const useCascaderContext = ctx.use

export const useCascaderContentContext = contentCtx.use

export const useCascaderGroupContext = groupCtx.use

export const useCascaderItemContext = itemCtx.use
