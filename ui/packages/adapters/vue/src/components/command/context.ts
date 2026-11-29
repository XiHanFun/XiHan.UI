/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CommandGroupProps, CommandItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { CommandContext } from './use-command'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的值与禁用，供 item-text 等子部件复用同一份声明。 */
export interface CommandItemContext {
  item: ComputedRef<CommandItemProps>
}

/** 分组声明的身份，供分组标题取到同一个值（标题的 id 由它派生）。 */
export interface CommandItemGroupContext {
  group: ComputedRef<CommandGroupProps>
}

const ctx = createStrictContext<CommandContext>('xh-command', '[xh] Command 部件必须用在 XhCommandRoot 内')
const itemCtx = createStrictContext<CommandItemContext>('xh-command-item', '[xh] Command 条目子部件必须用在 XhCommandItem 内')
const groupCtx = createStrictContext<CommandItemGroupContext>('xh-command-item-group', '[xh] Command 分组标题必须用在 XhCommandGroup 内')

export const provideCommand = ctx.provide

export const useCommandContext = ctx.use

export const provideCommandItem = itemCtx.provide

export const useCommandItemContext = itemCtx.use

export const provideCommandItemGroup = groupCtx.provide

export const useCommandGroupContext = groupCtx.use
