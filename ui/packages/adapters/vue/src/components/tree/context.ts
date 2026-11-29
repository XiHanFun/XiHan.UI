/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TreeNodeProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { TreeContext } from './use-tree'
import { createStrictContext } from '../../runtime/strict-context'

/** 节点声明的值，供 item / branch 的子部件复用同一份声明；层级、禁用与标签查询 collection。 */
export interface TreeNodeContext {
  node: ComputedRef<TreeNodeProps>
}

const ctx = createStrictContext<TreeContext>('xh-tree', '[xh] Tree 部件必须用在 XhTreeRoot 内')
const nodeCtx = createStrictContext<TreeNodeContext>('xh-tree-node', '[xh] Tree 节点子部件必须用在 XhTreeItem 或 XhTreeBranch 内')

export const provideTree = ctx.provide

export const useTreeContext = ctx.use

export const provideTreeNode = nodeCtx.provide

export const useTreeNodeContext = nodeCtx.use
