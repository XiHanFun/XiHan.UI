/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 citation 上下文。

import type { CitationSourceItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { CitationContext } from './use-citation'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<CitationContext>('xh-citation', '[xh] Citation 部件必须用在 XhCitationRoot 内')
const sourceCtx = createStrictContext<ComputedRef<CitationSourceItemProps>>('xh-citation-source', '[xh] Citation 来源子部件必须用在 XhCitationSource 内')

export const provideCitation = ctx.provide

export const useCitationContext = ctx.use

export const provideCitationSource = sourceCtx.provide

export const useCitationSource = sourceCtx.use
