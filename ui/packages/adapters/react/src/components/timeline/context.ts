/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimelineApi, TimelineItemProps } from '@xihan-ui/headless'
import { createStrictContext } from '../../runtime/strict-context'

export interface TimelineContext {
  api: TimelineApi
}

const ctx = createStrictContext<TimelineContext>('[xh] Timeline 部件必须用在 XhTimelineRoot 内')
/** 条目的语气下传给它自己的圆点。 */
const itemCtx = createStrictContext<TimelineItemProps>('[xh] Timeline 圆点必须用在 XhTimelineItem 内')

export const TimelineProvider = ctx.context
export const TimelineItemProvider = itemCtx.context

export const useTimelineContext = ctx.use

export const useTimelineItemContext = itemCtx.use
