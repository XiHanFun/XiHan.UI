/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { CommandGroupProps, CommandItemProps } from '@xihan-ui/headless'
import type { CommandContext } from './use-command'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CommandContext>('[xh] Command 部件必须用在 XhCommandRoot 内')
const groupCtx = createStrictContext<CommandGroupProps>('[xh] Command 分组标题必须用在 XhCommandGroup 内')
const itemCtx = createStrictContext<CommandItemProps>('[xh] Command 条目子部件必须用在 XhCommandItem 内')

export const CommandProvider = ctx.context
export const CommandGroupProvider = groupCtx.context
export const CommandItemProvider = itemCtx.context

export const useCommandContext = ctx.use

export const useCommandGroupContext = groupCtx.use

export const useCommandItemContext = itemCtx.use
