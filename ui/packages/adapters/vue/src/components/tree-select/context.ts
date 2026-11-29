/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TreeSelectNodeProps } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { TreeSelectContext } from './use-tree-select'
import { createStrictContext } from '../../runtime/strict-context'

/** 节点声明的值，供 item / branch 的子部件复用同一份声明；层级、禁用与标签查询 collection。 */
export interface TreeSelectNodeContext {
  node: ComputedRef<TreeSelectNodeProps>
}

export interface TreeSelectContentContext {
  authoredEmptyCount: Ref<number>
  authoredLoadingCount: Ref<number>
  registerEmpty: () => () => void
  registerLoading: () => () => void
}

const ctx = createStrictContext<TreeSelectContext>('xh-tree-select', '[xh] TreeSelect 部件必须用在 XhTreeSelectRoot 内')
const nodeCtx = createStrictContext<TreeSelectNodeContext>('xh-tree-select-node', '[xh] TreeSelect 节点子部件必须用在 XhTreeSelectItem 或 XhTreeSelectBranch 内')
const contentCtx = createStrictContext<TreeSelectContentContext>('xh-tree-select-content', '[xh] TreeSelect Empty / Loading 必须用在 XhTreeSelectContent 内')

export const provideTreeSelect = ctx.provide

export const useTreeSelectContext = ctx.use

export const provideTreeSelectNode = nodeCtx.provide

export const useTreeSelectNodeContext = nodeCtx.use

export const provideTreeSelectContent = contentCtx.provide

/** 标签声明的值，供标签中的删除按钮复用同一份声明。 */
export interface TreeSelectTagContext {
  value: () => string
}

const tagCtx = createStrictContext<TreeSelectTagContext>('xh-tree-select-tag', '[xh] TreeSelect 标签子部件必须用在 XhTreeSelectTag 内')

export const provideTreeSelectTag = tagCtx.provide

export const useTreeSelectTagContext = tagCtx.use

export const useTreeSelectContentContext = contentCtx.use
