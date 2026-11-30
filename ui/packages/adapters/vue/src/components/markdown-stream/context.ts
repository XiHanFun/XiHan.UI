/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MarkdownStreamContext } from './use-markdown-stream'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<MarkdownStreamContext>('xh-markdown-stream', '[xh] MarkdownStream 部件必须用在 XhMarkdownStreamRoot 内')

export const provideMarkdownStream = ctx.provide

export const useMarkdownStreamContext = ctx.use
