/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TransferGroupProps, TransferItemProps, TransferPanelProps } from '@xihan-ui/headless'
import type { TransferContext } from './use-transfer'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<TransferContext>('[xh] Transfer 部件必须用在 XhTransferRoot 内')
const panelCtx = createStrictContext<TransferPanelProps>('[xh] Transfer 面板子部件必须用在 XhTransferSourcePanel / XhTransferTargetPanel 内')
const groupCtx = createStrictContext<TransferGroupProps>('[xh] Transfer 分组标题必须用在 XhTransferGroup 内')
const itemCtx = createStrictContext<TransferItemProps>('[xh] Transfer 条目子部件必须用在 XhTransferItem 内')

export const TransferProvider = ctx.context
export const TransferPanelProvider = panelCtx.context
export const TransferGroupProvider = groupCtx.context
export const TransferItemProvider = itemCtx.context

export const useTransferContext = ctx.use

/** 面板声明的身份，供面板内两侧共用的角色节点区分自己所属的一侧。 */
export const useTransferPanelContext = panelCtx.use

/** 分组声明的值与所属面板，供分组标题取到同一份身份（标题的 id 由它派生）。 */
export const useTransferGroupContext = groupCtx.use

/** 条目声明的值与所属面板，供 item-text / item-checkbox 复用同一份声明。 */
export const useTransferItemContext = itemCtx.use
