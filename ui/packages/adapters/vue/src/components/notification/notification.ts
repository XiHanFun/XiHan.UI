/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  NotificationDedupe,
  NotificationItemApi,
  NotificationItemSchema,
  NotificationOptions,
  NotificationPlacement,
  NotificationPreset,
  NotificationRecord,
  NotificationSchema,
  NotificationTone,
  NotificationTranslations,
  ResolvedNotification,
} from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, Fragment, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useDescriptionPart, useTitleDescriptionPart } from '../../runtime/title-description'
import { provideNotification, provideNotificationItem, useNotificationContext, useNotificationItemContext } from './context'
import { useNotification, useNotificationItem } from './use-notification'

type NotificationProps = NotificationSchema['props']
type NotificationItemProps = NotificationItemSchema['props']

/** 默认插槽的载荷：当前可见的通知队列与它的落位分组，以及入队、改写、关闭的命令。 */
export interface NotificationRootSlotProps {
  items: ResolvedNotification[]
  placements: NotificationPlacement[]
  count: number
  getItemsByPlacement: (placement: NotificationPlacement) => ResolvedNotification[]
  create: (options?: NotificationOptions) => string
  update: (id: string, options: Partial<NotificationOptions>) => void
  dismiss: (id: string) => void
  dismissAll: () => void
}

export const XhNotificationRoot = defineComponent({
  name: 'XhNotificationRoot',
  // 缺省值由 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    items: { type: Array as PropType<NotificationRecord[]> },
    defaultItems: { type: Array as PropType<NotificationRecord[]> },
    preset: { type: String as PropType<NotificationPreset> },
    placement: { type: String as PropType<NotificationPlacement> },
    maxVisible: { type: Number },
    dedupe: { type: String as PropType<NotificationDedupe> },
    gap: { type: Number },
    duration: { type: Number },
    stacked: { type: Boolean, default: undefined },
    pauseOnPageIdle: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<NotificationTranslations>> },
  },
  // items-change 携带 { items }，update:items 携带裸队列以支持 v-model:items
  emits: {
    'items-change': (_details: PayloadOf<NotificationProps, 'onItemsChange'>) => true,
    'update:items': (_items: PayloadOf<NotificationProps, 'onItemsChange'>['items']) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: NotificationRootSlotProps) => VNode[]
  }>,
  // 转发队列变化事件，建立队列机器并提供给子部件；渲染根 div，把队列与增删改命令交给默认插槽
  setup(props, { slots, emit }) {
    const notify: NotificationProps['onItemsChange'] = (details) => {
      emit('items-change', details)
      emit('update:items', details.items)
    }
    const ctx = useNotification(withXhConfig('notification', props) as NotificationProps, notify)
    provideNotification(ctx)
    // 根节点是地标容器，插槽作用域里一并暴露队列与增删改命令
    return () => h('div', { ...ctx.api.value.getRootProps(), ref: ctx.rootRef }, slots.default?.({
      items: ctx.api.value.visibleNotifications,
      placements: ctx.api.value.placements,
      count: ctx.api.value.count,
      getItemsByPlacement: ctx.api.value.getItemsByPlacement,
      create: ctx.create,
      update: ctx.update,
      dismiss: ctx.dismiss,
      dismissAll: ctx.dismissAll,
    }))
  },
})

/** 默认插槽的载荷：该组中逐条铺开的通知。 */
export interface NotificationGroupSlotProps {
  item: ResolvedNotification
}

export const XhNotificationGroup = defineComponent({
  name: 'XhNotificationGroup',
  props: {
    // 不写就用 notification 的 placement；写了就只收这个位置上的条目
    placement: { type: String as PropType<NotificationPlacement> },
  },
  slots: Object as SlotsType<{
    default?: (props: NotificationGroupSlotProps) => VNode[]
  }>,
  // 取出这个位置上的条目，逐条交给默认插槽渲染
  setup(props, { slots }) {
    const ctx = useNotificationContext()
    return () => {
      const api = ctx.api.value
      const groupProps = api.getGroupProps({ placement: props.placement })
      // 落位从 group 自己的产出里读回，不在这边重算缺省
      const placement = groupProps['data-placement'] as NotificationPlacement
      const list = api.getItemsByPlacement(placement)
      // 每条通知按队列身份 id 给 key，避免节点被就地复用
      return h(
        'div',
        groupProps,
        slots.default ? list.map(item => h(Fragment, { key: item.id }, slots.default!({ item }))) : undefined,
      )
    }
  },
})

/** 默认插槽的载荷：该卡片自己的 api。 */
export interface NotificationItemSlotProps {
  item: NotificationItemApi
}

/** 单条卡片：到期自行消失的一条消息，计时、暂停、按压与退场都在它自己身上。 */
export const XhNotificationItem = defineComponent({
  name: 'XhNotificationItem',
  // 缺省值由 connect 决定；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    // 队列身份，不是 DOM id；不给则回落到实例的 scope id
    id: { type: String },
    preset: { type: String as PropType<NotificationPreset> },
    title: { type: String },
    description: { type: String },
    tone: { type: String as PropType<NotificationTone> },
    loading: { type: Boolean, default: undefined },
    duration: { type: Number },
    closable: { type: Boolean, default: undefined },
    pauseOnPageIdle: { type: Boolean, default: undefined },
    // 由宿主整摞一起按住计时；与指针、焦点那几路并存，最后一个松开才继续走
    paused: { type: Boolean, default: undefined },
    translations: { type: Object as PropType<Partial<NotificationTranslations>> },
  },
  // status-change 携带 { id, status }，action 携带 { id }
  emits: {
    'status-change': (_details: PayloadOf<NotificationItemProps, 'onStatusChange'>) => true,
    'action': (_details: PayloadOf<NotificationItemProps, 'onAction'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: NotificationItemSlotProps) => VNode[]
  }>,
  // 建立单条卡片机器并提供给子部件；渲染卡片根节点
  setup(props, { slots, emit }) {
    const ctx = useNotificationItem(
      withXhConfig('notification', props) as NotificationItemProps,
      details => emit('status-change', details),
      details => emit('action', details),
    )
    provideNotificationItem(ctx)
    return () => h(
      'div',
      { ...ctx.api.value.getItemProps(), ref: ctx.rootRef },
      slots.default?.({ item: ctx.api.value }),
    )
  },
})

/** 语气指示符。作者未写内容时由皮肤按 data-tone 绘制兜底字形，data-loading 时换为加载环。 */
export const XhNotificationItemIndicator = defineComponent({
  name: 'XhNotificationItemIndicator',
  // 渲染语气指示符
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    return () => h('span', ctx.api.value.getItemIndicatorProps(), slots.default?.())
  },
})

/** 标题与说明的文本列。 */
export const XhNotificationItemContent = defineComponent({
  name: 'XhNotificationItemContent',
  // 渲染标题与说明的文本列
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    return () => h('div', ctx.api.value.getItemContentProps(), slots.default?.())
  },
})

export const XhNotificationItemTitle = defineComponent({
  name: 'XhNotificationItemTitle',
  // 渲染标题；向所在卡片登记「标题在场」，没写内容就用记录里的标题
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    useTitleDescriptionPart(ctx.presence, 'title')
    // 作者没写内容就用队列里那条记录的标题
    return () => h(
      'div',
      ctx.api.value.getItemTitleProps(),
      slots.default?.() ?? ctx.api.value.title,
    )
  },
})

export const XhNotificationItemDescription = defineComponent({
  name: 'XhNotificationItemDescription',
  // 渲染说明；向所在卡片登记「说明在场」，没写内容就用记录里的说明
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    // 读不出一句话的说明不进描述链：记录没写 description 时它是空的
    const el = useDescriptionPart(ctx.presence)
    return () => h(
      'div',
      { ...ctx.api.value.getItemDescriptionProps(), ref: el },
      slots.default?.() ?? ctx.api.value.description,
    )
  },
})

export const XhNotificationItemActionTrigger = defineComponent({
  name: 'XhNotificationItemActionTrigger',
  // 渲染动作按钮
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    // 原生 <button>，激活行为交给平台
    return () => h('button', ctx.api.value.getItemActionTriggerProps(), slots.default?.())
  },
})

export const XhNotificationItemProgress = defineComponent({
  name: 'XhNotificationItemProgress',
  // 渲染倒计时条
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    return () => h('div', ctx.api.value.getItemProgressProps(), slots.default?.())
  },
})

export const XhNotificationItemCloseTrigger = defineComponent({
  name: 'XhNotificationItemCloseTrigger',
  // 渲染关闭按钮
  setup(_, { slots }) {
    const ctx = useNotificationItemContext()
    return () => h('button', ctx.api.value.getItemCloseTriggerProps(), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhNotificationGroupProps = PropsOf<typeof XhNotificationGroup>
export type XhNotificationItemProps = PropsOf<typeof XhNotificationItem>
export type XhNotificationItemActionTriggerProps = PropsOf<typeof XhNotificationItemActionTrigger>
export type XhNotificationItemCloseTriggerProps = PropsOf<typeof XhNotificationItemCloseTrigger>
export type XhNotificationItemContentProps = PropsOf<typeof XhNotificationItemContent>
export type XhNotificationItemDescriptionProps = PropsOf<typeof XhNotificationItemDescription>
export type XhNotificationItemIndicatorProps = PropsOf<typeof XhNotificationItemIndicator>
export type XhNotificationItemProgressProps = PropsOf<typeof XhNotificationItemProgress>
export type XhNotificationItemTitleProps = PropsOf<typeof XhNotificationItemTitle>
export type XhNotificationRootProps = PropsOf<typeof XhNotificationRoot>
