/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { MessageFeedApi, MessageFeedItemRole, MessageFeedSchema, MessageFeedStatus, MessageFeedTranslations } from '@xihan-ui/headless'
import type { PropType, Ref, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import type { MessageFeedContext } from './use-message-feed'
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withXhConfig } from '../../config/config'
import {
  provideMessageFeed,
  provideMessageFeedItem,
  useMessageFeedContext,
  useMessageFeedItemContext,
} from './context'
import { useMessageFeed } from './use-message-feed'

type Props = MessageFeedSchema['props']

/** 本条持有焦点时，id 变更重新报告锚点，卸载时上报整份消息流失焦 */
function reportItemFocus(ctx: MessageFeedContext, el: Ref<HTMLElement | null>, id: () => string): void {
  watch(id, (next, prev) => {
    // id 没变：锚点不用重报
    if (next === prev)
      return
    const { service } = ctx
    // 根机器没在运行（还没启动或已停机）：此刻送事件会失败
    if (service.getStatus() !== 'Started')
      return
    // 本条当下正持有焦点而 id 变了：把新 id 重新报给机器当锚点
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'ITEM.FOCUS', id: next })
  })
  onBeforeUnmount(() => {
    const { service } = ctx
    // 整份消息流一起卸载时根部件先停机，此刻送事件会在 dev 下抛
    if (service.getStatus() !== 'Started')
      return
    // 按「本条当下正持有焦点」判定，不按 id 比对
    if (el.value && service.scope.getActiveElement() === el.value)
      service.send({ type: 'FEED.BLUR' })
  })
}

/** 默认插槽的载荷：粘底状态、锚点，以及三个命令式入口。 */
export type MessageFeedRootSlotProps = Pick<
  MessageFeedApi,
  | 'status'
  | 'atBottom'
  | 'sticking'
  | 'focusedId'
  | 'showScrollToEndTrigger'
  | 'scrollToBottom'
  | 'scrollToItem'
  | 'focusItem'
>

export const XhMessageFeedRoot = defineComponent({
  name: 'XhMessageFeedRoot',
  // 缺省值由机器、connect 与粘底句柄给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    count: { type: Number },
    status: { type: String as PropType<MessageFeedStatus> },
    threshold: { type: Number },
    loop: { type: Boolean, default: undefined },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<MessageFeedTranslations>> },
  },
  emits: {
    'stick-change': (_details: PayloadOf<Props, 'onStickChange'>) => true,
    'item-focus': (_details: PayloadOf<Props, 'onItemFocus'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: MessageFeedRootSlotProps) => VNode[]
  }>,
  // 创建机器并提供给子部件；渲染根 div，把状态与命令作为默认插槽参数交给作者
  setup(props, { slots, emit }) {
    const ctx = useMessageFeed(withXhConfig('message-feed', props) as Props, {
      onStickChange: details => emit('stick-change', details),
      onItemFocus: details => emit('item-focus', details),
    })
    provideMessageFeed(ctx)
    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: ctx.rootRef,
    }, slots.default?.({
      status: ctx.api.value.status,
      atBottom: ctx.api.value.atBottom,
      sticking: ctx.api.value.sticking,
      focusedId: ctx.api.value.focusedId,
      showScrollToEndTrigger: ctx.api.value.showScrollToEndTrigger,
      scrollToBottom: ctx.api.value.scrollToBottom,
      scrollToItem: ctx.api.value.scrollToItem,
      focusItem: ctx.api.value.focusItem,
    }))
  },
})

export const XhMessageFeedViewport = defineComponent({
  name: 'XhMessageFeedViewport',
  // 渲染视口 div，节点交给上下文
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    // 把视口节点交给机器，由粘底句柄监听滚动
    return () => h('div', {
      ...ctx.api.value.getViewportProps(),
      ref: ctx.viewportRef,
    }, slots.default?.())
  },
})

export const XhMessageFeedList = defineComponent({
  name: 'XhMessageFeedList',
  // 渲染内容 div，节点交给上下文
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    // 把内容节点交给机器，由粘底句柄观察尺寸；条目必须是它的直接子节点
    return () => h('div', {
      ...ctx.api.value.getListProps(),
      ref: ctx.contentRef,
    }, slots.default?.())
  },
})

export const XhMessageFeedItem = defineComponent({
  name: 'XhMessageFeedItem',
  // 属性名一律带 item- 前缀：id 与 role 是 HTML 全局属性，落到节点上会与 role=article 打架
  props: {
    itemId: { type: String, required: true },
    // 收字符串是为了让作者能直接写在标记上（`item-index="0"`），与自定义元素那侧同形
    itemIndex: { type: [Number, String] as PropType<number | string>, required: true },
    itemRole: { type: String as PropType<MessageFeedItemRole> },
    itemStreaming: Boolean,
  },
  // 提供条目身份与标题计数给子部件；渲染 article，有标题时改用 aria-labelledby
  setup(props, { slots }) {
    const ctx = useMessageFeedContext()
    const labelCount = ref(0)
    const el = ref<HTMLElement | null>(null)
    provideMessageFeedItem({ id: () => props.itemId, labelCount })
    reportItemFocus(ctx, el, () => props.itemId)
    return () => h('article', {
      ...ctx.api.value.getItemProps({
        id: props.itemId,
        index: Number(props.itemIndex),
        role: props.itemRole,
        streaming: props.itemStreaming,
        labelled: labelCount.value > 0,
      }),
      ref: el,
    }, slots.default?.())
  },
})

export const XhMessageFeedItemLabel = defineComponent({
  name: 'XhMessageFeedItemLabel',
  // 挂载时向所在条目登记标题，卸载时撤销，条目据此决定可访问名的写法
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    const item = useMessageFeedItemContext()
    // 渲出来了才登记：条目的 aria-labelledby 只在这个节点真在场时才指过来
    onMounted(() => {
      item.labelCount.value++
    })
    onBeforeUnmount(() => {
      item.labelCount.value--
    })
    return () => h(
      'span',
      ctx.api.value.getItemLabelProps({ id: item.id() }),
      slots.default?.(),
    )
  },
})

export const XhMessageFeedScrollToEndTrigger = defineComponent({
  name: 'XhMessageFeedScrollToEndTrigger',
  // 渲染回到底部按钮
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    return () => h('button', ctx.api.value.getScrollToEndTriggerProps(), slots.default?.())
  },
})

/** 回到底部按钮上的未读数：放进按钮里；插槽留空时显示条数，没有未读时收起。 */
export const XhMessageFeedUnreadCount = defineComponent({
  name: 'XhMessageFeedUnreadCount',
  // 渲染未读数；插槽留空就显示机器算出的条数
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    return () => h('span', ctx.api.value.getUnreadCountProps(), slots.default?.() ?? String(ctx.api.value.unreadCount))
  },
})

/** 消息之间的分隔（按日期分组）：是内容层的直接子节点、与条目平级，对读屏隐藏。 */
export const XhMessageFeedSeparator = defineComponent({
  name: 'XhMessageFeedSeparator',
  // 渲染日期分隔
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    return () => h('div', ctx.api.value.getSeparatorProps(), slots.default?.())
  },
})

/** 已发送、等首个片段时的呼吸点：放在列表之后，只在 status 为 submitted 时出现。 */
export const XhMessageFeedPendingIndicator = defineComponent({
  name: 'XhMessageFeedPendingIndicator',
  // 渲染等待首个片段的呼吸点
  setup() {
    const ctx = useMessageFeedContext()
    return () => h('span', ctx.api.value.getPendingIndicatorProps())
  },
})

export const XhMessageFeedLiveRegion = defineComponent({
  name: 'XhMessageFeedLiveRegion',
  // 渲染播报区
  setup(_, { slots }) {
    const ctx = useMessageFeedContext()
    // 播报文本由宿主在一轮流结束时写进来
    return () => h('div', ctx.api.value.getLiveRegionProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhMessageFeedItemProps = PropsOf<typeof XhMessageFeedItem>
export type XhMessageFeedItemLabelProps = PropsOf<typeof XhMessageFeedItemLabel>
export type XhMessageFeedListProps = PropsOf<typeof XhMessageFeedList>
export type XhMessageFeedLiveRegionProps = PropsOf<typeof XhMessageFeedLiveRegion>
export type XhMessageFeedPendingIndicatorProps = PropsOf<typeof XhMessageFeedPendingIndicator>
export type XhMessageFeedRootProps = PropsOf<typeof XhMessageFeedRoot>
export type XhMessageFeedScrollToEndTriggerProps = PropsOf<typeof XhMessageFeedScrollToEndTrigger>
export type XhMessageFeedSeparatorProps = PropsOf<typeof XhMessageFeedSeparator>
export type XhMessageFeedUnreadCountProps = PropsOf<typeof XhMessageFeedUnreadCount>
export type XhMessageFeedViewportProps = PropsOf<typeof XhMessageFeedViewport>
