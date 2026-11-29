/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { TimelineApi, TimelineItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import { createStrictContext } from '../../runtime/strict-context'

export interface TimelineContext {
  api: ComputedRef<TimelineApi>
}

const ctx = createStrictContext<TimelineContext>('xh-timeline', '[xh] Timeline 部件必须用在 XhTimelineRoot 内')
/** 条目的语气下传给圆点，用 getter 以跟随 tone 变更。 */
const itemCtx = createStrictContext<() => TimelineItemProps>('xh-timeline-item', '[xh] Timeline 圆点必须用在 XhTimelineItem 内')

export const provideTimeline = ctx.provide

export const useTimelineContext = ctx.use

export const provideTimelineItem = itemCtx.provide

export const useTimelineItemContext = itemCtx.use
