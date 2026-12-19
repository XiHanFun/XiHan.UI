/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NotificationDedupe, NotificationPlacement, NotificationRecord, NotificationSchema } from './notification.types'
import { setup, trackListMotion } from '@xihan-ui/core'
import { NOTIFICATION_PRESETS, notificationPresetOf } from './notification.presets'
import { trackNotificationStacks } from './notification.stack'

const { createMachine } = setup<NotificationSchema>()

/** 九个位的固定顺序：placements 与分组遍历都按它走，界面顺序不随插入次序漂。 */
export const NOTIFICATION_PLACEMENTS: readonly NotificationPlacement[] = [
  'top-start',
  'top',
  'top-end',
  'middle-start',
  'middle',
  'middle-end',
  'bottom-start',
  'bottom',
  'bottom-end',
]

/** 单条落位：自己写了就听自己的，否则用 notification 的默认。 */
export function notificationPlacementOf(item: NotificationRecord, fallback: NotificationPlacement): NotificationPlacement {
  return item.placement ?? fallback
}

/** 单条优先级：自己写了就听自己的，否则按语气派生。 */
export function notificationPriorityOf(item: NotificationRecord): number {
  // 作者显式给了有限的优先级：以它为准
  if (item.priority != null && Number.isFinite(item.priority))
    return item.priority
  // 没写优先级就按语气派生：danger 为 2、warning 为 1，其余为 0
  if (item.tone === 'danger')
    return 2
  if (item.tone === 'warning')
    return 1
  return 0
}

/** 两条通知说的是不是同一件事：语气、加载态与两层文本全同即算一条。 */
export function sameNotificationContent(a: NotificationRecord, b: NotificationRecord): boolean {
  return a.title === b.title && a.description === b.description && (a.tone ?? 'info') === (b.tone ?? 'info') && !!a.loading === !!b.loading
}

/**
 * 新来的这条要并进队列里哪一条，没有就返回 undefined。
 * 同 id 是寻址（loading 转 success 走的那条路），不是重复，因此先让位给就地改写。
 * connect 与机器读同一份判断：命令返回的 id 与队列里真正落到的那一条才对得上。
 */
export function notificationMergeTarget(
  list: readonly NotificationRecord[],
  item: NotificationRecord,
  dedupe: NotificationDedupe | undefined,
): NotificationRecord | undefined {
  // 不按内容去重，或队列里已有同 id 的条目（那是就地改写）：没有可并入的对象
  if (dedupe !== 'content' || list.some(existing => existing.id === item.id))
    return undefined
  return list.find(existing => sameNotificationContent(existing, item))
}

/**
 * 按 maxVisible 挤掉每个位置上多出来的条目，保持原有先后次序。
 * create 之后落一次，队列才不会无界地长；connect 读的时候再落一次，受控队列同样只显示窗口内的。
 *
 * 每个位置最新的那一条不进挤的名单：它是刚才那个操作的反馈，满员时先挤别人，不能一进来就被挤掉
 * （满屏警告时再点一下「保存成功」，成功那条不该凭空消失）。其余的挤的次序是「先低优先级、同优先级里先最旧」：
 * 一条报错不该被随后的五条提示顶掉；只留一格时最新一条照样留下，旧的报错让位。
 * 不给 maxVisible 用卡片预设的上限；Infinity 即不限，<=0 与 NaN 一并按不限处理。
 */
export function visibleNotifications(
  list: readonly NotificationRecord[],
  maxVisible: number | undefined,
  fallback: NotificationPlacement,
): NotificationRecord[] {
  const limit = maxVisible ?? NOTIFICATION_PRESETS.card.maxVisible
  // 不限上限：全部可见
  if (!Number.isFinite(limit) || limit <= 0)
    return [...list]

  const overflow = new Set<NotificationRecord>()
  // 每个位置各自挤：超出上限的数量从非最新的条目里挑出局，先低优先级、同级先最旧
  for (const placement of NOTIFICATION_PLACEMENTS) {
    const group = list.filter(item => notificationPlacementOf(item, fallback) === placement)
    const drop = group.length - limit
    if (drop <= 0)
      continue
    // 加入次序当稳定键：同优先级里排在前面的（更旧的）先出局；最新的那一条不参与排名
    const ranked = group
      .slice(0, -1)
      .map((item, at) => ({ item, at }))
      .sort((a, b) => notificationPriorityOf(a.item) - notificationPriorityOf(b.item) || a.at - b.at)
    for (const { item } of ranked.slice(0, drop))
      overflow.add(item)
  }
  return list.filter(item => !overflow.has(item))
}

// 逐条排开的那几摞做到达、换位与离场替身；叠放的一摞只放离场替身，排位由叠摞测量自己管，两套位移叠在一起会打架
const ARRIVING_ITEM = '[data-scope="notification"][data-part="group"]:not([data-stacked]) [data-scope="notification"][data-part="item"]'
const STACKED_ITEM = '[data-scope="notification"][data-part="group"][data-stacked] [data-scope="notification"][data-part="item"]'

export const notificationMachine = createMachine({
  name: 'notification',
  context: ({ prop, cell }) => ({
    // 队列是数组，走 cell 原生受控，不需要影子事件那一套
    items: cell<NotificationRecord[]>(() => ({
      value: prop('items'),
      defaultValue: prop('defaultItems') ?? [],
      onChange: items => prop('onItemsChange')?.({ items }),
    })),
    seq: cell<number>(() => ({ defaultValue: 0 })),
    expanded: cell<NotificationPlacement[]>(() => ({ defaultValue: [] })),
  }),
  refs: () => ({ getRootEl: () => null }),
  initialState: () => 'idle',
  effects: ['trackArrivals', 'trackStacks'],
  // 这几个入口从哪个状态发出都一样，因此挂根级
  on: {
    'ITEMS.CREATE': { actions: ['createItem'] },
    'ITEMS.UPDATE': { actions: ['updateItem'] },
    'ITEMS.DISMISS': { actions: ['dismissItem'] },
    'ITEMS.DISMISS_ALL': { actions: ['dismissAllItems'] },
    'STACK.EXPAND': { actions: ['expandStack'] },
    'STACK.COLLAPSE': { actions: ['collapseStack'] },
  },
  // 单一状态：队列逻辑全在 context 与 actions 里
  states: { idle: {} },
  implementations: {
    effects: {
      /**
       * 条目到达：同一批新到的卡片按到达顺序错开进场，不按它在那一摞里排第几。每一条通知都是一件新事，
       * 接上时已在的卡片也算第一批，照常进场。React 的祖先 ref 在子组件 layout effect 之后才附着，
       * 延到提交后的微任务再取，仍在首帧绘制之前。通知队列也会在没有 DOM 的宿主里单独跑，
       * 这里不经 Scope 取窗口：没有根节点就不接。
       */
      trackArrivals: ({ refs, flush }) => {
        let disposed = false
        let stops: Array<() => void> = []
        flush(() => {
          queueMicrotask(() => {
            const root = refs.get('getRootEl')()
            // 已卸载或没有根节点（无 DOM 宿主）：不接入到达追踪
            if (disposed || !root)
              return
            // 卡片自己带退场、播完收起后才被宿主移出队列：那时它已隐藏、不在排布里，不放替身，其余卡片从旧位置
            // 过渡到新位置。还在台上就被移出的（超出上限被挤掉、dismiss / dismissAll 直接删）没有自己的退场，
            // 由离场替身在原处播完退场再撤，整摞不跳。Web Components 删的是包着卡片的元素，外壳里的卡片同样认
            // 自己播完退场、与宿主删节点落在同一次渲染里的卡片还没来得及藏起：认它的生命周期，不再放替身重播一遍
            const exiting = (el: HTMLElement): boolean => el.dataset.state === 'dismissing' || el.dataset.state === 'unmounted'
            stops = [
              // 换位走 transform：卡片进场关键帧写的是 translate，快速连发时上一张还在推入就碰上上限挤出的换位，
              // 走 translate 会被关键帧盖掉、原地一跳；transform 上的换位与关键帧叠加，推入途中照样跟着挪
              trackListMotion(root, { item: ARRIVING_ITEM, initial: 'arrive', wrapped: true, exiting, channel: 'transform' }),
              trackListMotion(root, { item: STACKED_ITEM, initial: 'arrive', wrapped: true, reflow: false, exiting }),
            ]
          })
        })
        return () => {
          disposed = true
          stops.forEach(stop => stop())
        }
      },
      /**
       * 叠放的那几摞：量每条的高度写成层深与偏移，指针或焦点进入就展开，展开期间整摞的计时按住。
       * 摞是否叠放由连接层的 data-stacked 说了算，这里跟着 DOM 走，stacked 改了不必重接。
       */
      trackStacks: ({ refs, flush, prop, send }) => {
        let disposed = false
        let stop: (() => void) | undefined
        flush(() => {
          queueMicrotask(() => {
            const root = refs.get('getRootEl')()
            // 已卸载或没有根节点（无 DOM 宿主）：不接入叠摞测量
            if (disposed || !root)
              return
            stop = trackNotificationStacks(root, {
              gap: () => prop('gap') ?? notificationPresetOf(prop('preset')).gap,
              // 停机途中收掉的那几摞不再回报：机器已经不收事件了
              onInteractionChange: (placement, active) => {
                if (!disposed)
                  send({ type: active ? 'STACK.EXPAND' : 'STACK.COLLAPSE', placement })
              },
            })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
    },
    actions: {
      // 入队一条：同 id 就地改写；同内容且开了去重则并成一条加计数；否则追加并按 maxVisible 挤掉多余的
      createItem: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ITEMS.CREATE')
          return
        // 号照走，即便这次是作者自带的 id：漏掉自增会让下一条自动 id 撞上刚才那条
        context.set('seq', context.get('seq') + 1)

        const list = context.get('items')
        const at = list.findIndex(item => item.id === e.item.id)
        if (at >= 0) {
          // 同 id 就地改写，位置保持不动，否则 loading 转 success 时那条通知会跳到队尾
          const next = [...list]
          next[at] = { ...list[at]!, ...e.item }
          context.set('items', next)
          return
        }
        // 说的是同一件事就并成一条并累加计数，位置不动：连发五次的同一句报错不该占五格
        const merge = notificationMergeTarget(list, e.item, prop('dedupe'))
        // 并入已有那一条：计数加一，位置不动
        if (merge) {
          const next = list.map(item =>
            item === merge ? { ...item, count: (item.count ?? 1) + 1 } : item)
          context.set('items', next)
          return
        }
        const preset = notificationPresetOf(prop('preset'))
        const fallback = prop('placement') ?? preset.placement
        context.set('items', visibleNotifications([...list, e.item], prop('maxVisible') ?? preset.maxVisible, fallback))
      },
      // 按 id 就地改写一条，id 保持不变
      updateItem: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ITEMS.UPDATE')
          return
        const list = context.get('items')
        const at = list.findIndex(item => item.id === e.id)
        // 改一条已经走掉的通知是空操作，不把它重新变出来
        if (at < 0)
          return
        const next = [...list]
        next[at] = { ...list[at]!, ...e.patch, id: e.id }
        context.set('items', next)
      },
      // 按 id 撤掉一条
      dismissItem: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ITEMS.DISMISS')
          return
        const list = context.get('items')
        const next = list.filter(item => item.id !== e.id)
        // 没命中就不写，否则会白白惊动一次 onItemsChange
        if (next.length !== list.length)
          context.set('items', next)
      },
      // 清空队列；已经是空的就不写
      dismissAllItems: ({ context }) => {
        // 已经是空的：不写，免得白白触发 onItemsChange
        if (context.get('items').length)
          context.set('items', [])
      },
      // 记下某个位置的一摞被展开
      expandStack: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'STACK.EXPAND')
          return
        const expanded = context.get('expanded')
        // 已记过：不重复写
        if (!expanded.includes(e.placement))
          context.set('expanded', [...expanded, e.placement])
      },
      // 撤销某个位置的展开记录
      collapseStack: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'STACK.COLLAPSE')
          return
        const expanded = context.get('expanded')
        // 没记过：不重复写
        if (expanded.includes(e.placement))
          context.set('expanded', expanded.filter(placement => placement !== e.placement))
      },
    },
  },
})
