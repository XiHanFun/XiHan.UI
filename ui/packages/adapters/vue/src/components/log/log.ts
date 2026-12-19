/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { CollectionVirtualizer, LogAnsiSegment, LogApi, LogLevel, LogProps, LogSchema, LogTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { parseAnsi } from '@xihan-ui/headless'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { provideLog, useLogContext } from './context'
import { useLog } from './use-log'

/** 默认插槽的载荷：行数与载入态、粘底状态与按钮的显示情况，以及滚动到底部的句柄。 */
export type LogRootSlotProps = Pick<
  LogApi,
  | 'rows'
  | 'loading'
  | 'atBottom'
  | 'sticking'
  | 'showScrollToEndTrigger'
  | 'scrollToBottom'
>

export const XhLogRoot = defineComponent({
  name: 'XhLogRoot',
  // 有 connect 兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    rows: { type: Number },
    loading: Boolean,
    size: { type: String as PropType<Size> },
    /** 只显示这几个级别的行，缺省全部显示。 */
    levels: { type: Array as PropType<readonly LogLevel[]> },
    /** 距底部多少 px 仍算在底部，缺省 64。 */
    threshold: { type: Number },
    /** 与虚拟滚动接线：传入 XhVirtualizerRoot 插槽里的 collectionVirtualizer。 */
    virtualizer: { type: Object as PropType<CollectionVirtualizer> },
    translations: { type: Object as PropType<Partial<LogTranslations>> },
  },
  // stick-change 携带 { atBottom, sticking }，无对应的 v-model
  emits: {
    'stick-change': (_details: PayloadOf<LogSchema['props'], 'onStickChange'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: LogRootSlotProps) => VNode[]
  }>,
  // 依次：把粘底变化转成组件事件、合并全局配置、建状态机并连接、提供上下文，渲染根 div 并把状态交给默认插槽
  setup(props, { slots, emit }) {
    const notify: LogSchema['props']['onStickChange'] = details => emit('stick-change', details)
    const ctx = useLog(withXhConfig('log', props) as LogProps, notify)
    provideLog(ctx)
    return () => h('div', ctx.api.value.getRootProps(), slots.default?.({
      rows: ctx.api.value.rows,
      loading: ctx.api.value.loading,
      atBottom: ctx.api.value.atBottom,
      sticking: ctx.api.value.sticking,
      showScrollToEndTrigger: ctx.api.value.showScrollToEndTrigger,
      scrollToBottom: ctx.api.value.scrollToBottom,
    }))
  },
})

export const XhLogViewport = defineComponent({
  name: 'XhLogViewport',
  // 取日志上下文，渲染滚动视口
  setup(_, { slots }) {
    const ctx = useLogContext()
    // 把视口节点交给机器，由粘底句柄监听滚动
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: ctx.viewportRef,
    }, slots.default?.())
  },
})

export const XhLogContent = defineComponent({
  name: 'XhLogContent',
  // 取日志上下文，渲染内容层
  setup(_, { slots }) {
    const ctx = useLogContext()
    // 把内容节点交给机器，由粘底句柄观察尺寸
    return () => h('div', {
      ...ctx.api.value.getContentProps(),
      ref: ctx.contentRef,
    }, slots.default?.())
  },
})

export const XhLogSegment = defineComponent({
  name: 'XhLogSegment',
  props: {
    /** parseAnsi 拆出的一段。 */
    segment: { type: Object as PropType<LogAnsiSegment>, required: true },
  },
  // 取日志上下文，渲染一段着色文字；没写插槽就显示这段自己的文字
  setup(props, { slots }) {
    const ctx = useLogContext()
    return () => h('span', ctx.api.value.getSegmentProps(props.segment), slots.default?.() ?? props.segment.text)
  },
})

export const XhLogLine = defineComponent({
  name: 'XhLogLine',
  props: {
    level: { type: String as PropType<LogLevel> },
    /** 带 ANSI 转义的一行原文：按 SGR 拆成着色的段；写了插槽时以插槽为准。 */
    ansi: { type: String },
  },
  // 取日志上下文，渲染一行：插槽优先，其次按 ansi 原文拆段着色
  setup(props, { slots }) {
    const ctx = useLogContext()
    // 一行的文本与标注由作者写在插槽里，级别落成行上的 data-level
    return () => h(
      'div',
      ctx.api.value.getLineProps({ level: props.level }),
      slots.default?.() ?? (props.ansi === undefined ? undefined : parseAnsi(props.ansi).map(segment => h(XhLogSegment, { segment }))),
    )
  },
})

export const XhLogScrollToEndTrigger = defineComponent({
  name: 'XhLogScrollToEndTrigger',
  // 取日志上下文，渲染「回到底部」按钮
  setup(_, { slots }) {
    const ctx = useLogContext()
    // 收起时走 hidden 属性，节点不卸载；插槽留空则由皮肤画兜底字形
    return () => h('button', ctx.api.value.getScrollToEndTriggerProps(), slots.default?.())
  },
})

export const XhLogLiveRegion = defineComponent({
  name: 'XhLogLiveRegion',
  // 取日志上下文，渲染读屏播报区
  setup(_, { slots }) {
    const ctx = useLogContext()
    // 内容由宿主写入，念哪一句、什么时候念都归宿主定
    return () => h('div', ctx.api.value.getLiveRegionProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhLogContentProps = PropsOf<typeof XhLogContent>
export type XhLogLineProps = PropsOf<typeof XhLogLine>
export type XhLogLiveRegionProps = PropsOf<typeof XhLogLiveRegion>
export type XhLogRootProps = PropsOf<typeof XhLogRoot>
export type XhLogScrollToEndTriggerProps = PropsOf<typeof XhLogScrollToEndTrigger>
export type XhLogSegmentProps = PropsOf<typeof XhLogSegment>
export type XhLogViewportProps = PropsOf<typeof XhLogViewport>
