/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TreeSelectNodeProps } from '@xihan-ui/headless'
import type { TreeSelectContext } from './use-tree-select'
import { createStrictContext } from '../../runtime/strict-context'

export interface TreeSelectContentContext {
  renderRegistration: { authoredEmpty: boolean, authoredLoading: boolean }
  authoredEmptyCount: number
  authoredLoadingCount: number
  registerEmpty: () => () => void
  registerLoading: () => () => void
}

const ctx = createStrictContext<TreeSelectContext>('[xh] TreeSelect 部件必须用在 XhTreeSelectRoot 内')
const nodeCtx = createStrictContext<TreeSelectNodeProps>('[xh] TreeSelect 节点子部件必须用在 XhTreeSelectItem 或 XhTreeSelectBranch 内')
const contentCtx = createStrictContext<TreeSelectContentContext>('[xh] TreeSelect Empty / Loading 必须用在 XhTreeSelectContent 内')
const tagCtx = createStrictContext<string>('[xh] TreeSelect 标签子部件必须用在 XhTreeSelectTag 内')

export const TreeSelectProvider = ctx.context
export const TreeSelectNodeProvider = nodeCtx.context
export const TreeSelectContentProvider = contentCtx.context
export const TreeSelectTagProvider = tagCtx.context

export const useTreeSelectContext = ctx.use

export const useTreeSelectNodeContext = nodeCtx.use

export const useTreeSelectTagContext = tagCtx.use

export const useTreeSelectContentContext = contentCtx.use
