/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TreeNodeProps } from '@xihan-ui/headless'
import type { TreeContext } from './use-tree'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TreeContext>('[xh] Tree 部件必须用在 XhTreeRoot 内')
const nodeCtx = createStrictContext<TreeNodeProps>('[xh] Tree 节点子部件必须用在 XhTreeItem 或 XhTreeBranch 内')

export const TreeProvider = ctx.context
export const TreeNodeProvider = nodeCtx.context

export const useTreeContext = ctx.use

export const useTreeNodeContext = nodeCtx.use
