/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CascaderGroupProps, CascaderItemProps } from '@xihan-ui/headless'
import type { ComputedRef, Ref } from 'vue'
import type { CascaderContext } from './use-cascader'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值，供 item-text / item-indicator 复用同一份声明；所在列、路径、禁用与标签查询 collection。 */
export interface CascaderItemContext {
  item: ComputedRef<CascaderItemProps>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface CascaderGroupContext {
  group: ComputedRef<CascaderGroupProps>
}

/** Content 局部登记：隔着 Fragment、普通元素或业务组件包装，Loading 仍归最近的 Content 所有。 */
export interface CascaderContentContext {
  authoredLoadingCount: Ref<number>
  registerLoading: () => () => void
}

/** 标签声明的路径比较键，供标签中的删除按钮复用同一份声明。 */
export interface CascaderTagContext {
  value: () => string
}

const ctx = createStrictContext<CascaderContext>('xh-cascader', '[xh] Cascader 部件必须用在 XhCascaderRoot 内')
const tagCtx = createStrictContext<CascaderTagContext>('xh-cascader-tag', '[xh] Cascader 标签子部件必须用在 XhCascaderTag 内')
const itemCtx = createStrictContext<CascaderItemContext>('xh-cascader-item', '[xh] Cascader 条目子部件必须用在 XhCascaderItem 内')
const groupCtx = createStrictContext<CascaderGroupContext>('xh-cascader-group', '[xh] Cascader 分组标题必须用在 XhCascaderGroup 内')
const contentCtx = createStrictContext<CascaderContentContext>('xh-cascader-content', '[xh] Cascader Loading 必须用在 XhCascaderContent 内')

export const provideCascader = ctx.provide

export const useCascaderContext = ctx.use

export const provideCascaderTag = tagCtx.provide

export const useCascaderTagContext = tagCtx.use

export const provideCascaderContent = contentCtx.provide

export const useCascaderContentContext = contentCtx.use

export const provideCascaderGroup = groupCtx.provide

export const useCascaderGroupContext = groupCtx.use

export const provideCascaderItem = itemCtx.provide

export const useCascaderItemContext = itemCtx.use
