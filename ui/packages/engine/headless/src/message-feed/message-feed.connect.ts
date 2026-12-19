/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FocusableElement, NavIntent, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { MessageFeedApi, MessageFeedSchema, MessageFeedStatus } from './message-feed.types'
import { contains, dataAttr, focusItem, getTabbables, ITEM_VALUE_ATTR, itemValue, navigateItems, queryItems } from '@xihan-ui/core'
import { MESSAGE_FEED_EN_US } from '../locale/en-US'
import { floatingSizeBelow } from '../shared/action-float-size'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { messageFeedAnatomy, messageFeedItemQuery } from './message-feed.anatomy'

const parts = messageFeedAnatomy.build()

/** 焦点走出消息流时落到哪一侧。 */
type ExitEdge = 'before' | 'after'

/** 把消息流机器连成 DOM 属性与命令：返回状态读数、命令方法和各部件的属性生成器。 */
export function connectMessageFeed<T extends PropTypes>(
  service: Service<MessageFeedSchema>,
  normalize: NormalizeProps<T>,
): MessageFeedApi<T> {
  const { context, prop, send, refs, scope } = service
  const atBottom = context.get('atBottom')
  // 键盘 / 触屏按住期间的按压面；指针按住由 :active 表出，家族配方两者同一档
  const press = pressHandlers(service)
  const sticking = context.get('sticking')
  const focusedId = context.get('focusedId')
  const status: MessageFeedStatus = prop('status') ?? 'idle'
  const loop = prop('loop') ?? false
  const count = prop('count')
  const translations = resolveTranslations(MESSAGE_FEED_EN_US, prop('translations'))
  const unreadCount = context.get('unread') ?? 0

  const itemLabel = translations.item

  /**
   * 条目集合只在事件处理器与命令式方法里查活 DOM，顺序即文档序。
   * 渲染期不得调用：connect 在 Vue 的 render 期求值，此时 DOM 尚不存在。
   */
  const items = (container: HTMLElement | null): HTMLElement[] => queryItems(container, messageFeedItemQuery)

  const itemById = (id: string): HTMLElement | null =>
    items(refs.get('getRootEl')()).find(el => itemValue(el) === id) ?? null

  /**
   * 走一步。
   *
   * PageUp / PageDown 不能经 navIntentFromKey：它只认四个方向键与 Home/End。
   * 这里自己把按键映成意图再交给 navigateItems。
   */
  const navigate = (container: HTMLElement, intent: NavIntent): void => {
    // 落焦即触发条目的 onFocus，锚点由那一处记，这里不重复发
    focusItem(navigateItems(items(container), focusedId, intent, { loop }))
  }

  /**
   * 焦点走出消息流：按文档序挑 root 之后的第一个 / 之前的最后一个可聚焦元素。
   * 会话界面里前者通常就是输入框。
   */
  const exit = (container: HTMLElement, edge: ExitEdge): void => {
    const doc = container.ownerDocument
    const outside = getTabbables(doc.body).filter(el => !container.contains(el))
    const after = edge === 'after'
    let picked: FocusableElement | null = null
    // 在流外可聚焦元素里挑落点：往后走取 root 之后的第一个；往前走一路覆盖，留下 root 之前的最后一个
    for (const el of outside) {
      const position = container.compareDocumentPosition(el)
      const isAfter = (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      if (after) {
        if (isAfter) {
          picked = el
          break
        }
      }
      else if (!isAfter) {
        picked = el
      }
    }
    // 流外没有可聚焦元素：焦点留在原处
    if (picked)
      focusItem(picked)
  }

  return {
    status,
    atBottom,
    sticking,
    focusedId,
    // 只看在不在底：粘着但内容还没追上时按钮不该冒出来
    showScrollToEndTrigger: !atBottom,
    unreadCount,
    scrollToBottom: () => send({ type: 'SCROLL_TO_BOTTOM' }),
    scrollToItem: (id) => {
      itemById(id)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    },
    // 命令式聚焦某条消息：落焦后显式记一次锚点，不依赖 onFocus 是否触发
    focusItem: (id) => {
      const el = itemById(id)
      // id 对不上任何在场的条目：忽略
      if (!el)
        return
      focusItem(el)
      send({ type: 'ITEM.FOCUS', id })
    },

    // root 是键盘宿主与唯一的 Tab 停靠点，集合语义落在直接包着条目的 list 上：
    // role=feed 只认 article 子节点，而播报区与回到底部按钮都是 root 的孩子。
    // 不发 aria-busy：它会压住同子树内 live-region 的播报。
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 整份消息列表只占一个 Tab 停靠位。
      // 判据用 focusedId 而非锚点元素：锚点可能指向已被删掉的消息，那时无人认领 tabindex=0
      'tabindex': focusedId == null ? 0 : -1,
      'data-state': status,
      'data-size': prop('size'),
      // PageDown / PageUp 在条目间前后移动，Ctrl/Cmd+End / Home 把焦点移出消息流
      'onKeyDown': (event: KeyboardEvent) => {
        // 带 Alt 或 Shift 的组合不归消息流管
        if (event.altKey || event.shiftKey)
          return
        const container = event.currentTarget as HTMLElement
        const mod = event.ctrlKey || event.metaKey
        // PageDown：焦点移到下一条消息
        if (!mod && event.key === 'PageDown') {
          event.preventDefault()
          navigate(container, 'next')
          return
        }
        // PageUp：焦点移到上一条消息
        if (!mod && event.key === 'PageUp') {
          event.preventDefault()
          navigate(container, 'prev')
          return
        }
        // Ctrl/Cmd+End：焦点移出消息流，去往它之后的第一个可聚焦元素
        if (mod && event.key === 'End') {
          event.preventDefault()
          exit(container, 'after')
          return
        }
        // Ctrl/Cmd+Home：焦点移出消息流，去往它之前的最后一个可聚焦元素
        if (mod && event.key === 'Home') {
          event.preventDefault()
          exit(container, 'before')
        }
      },
      // root 自己得焦（Tab 从流外进入）时转投给锚点条目，没有锚点就给第一条
      'onFocus': (event: FocusEvent) => {
        const container = event.currentTarget as HTMLElement
        // 只接管从流外进来的焦点：流内 Shift+Tab 往外退时转投会把人困住
        if (contains(container, event.relatedTarget as Node | null))
          return
        const list = items(container)
        // 转投给锚点条目，锚点悬空时退回第一条；落焦之后由条目自己的 onFocus 记锚点，
        // 这里再发一次会让宿主收到两条一模一样的通知
        const target = list.find(el => itemValue(el) === focusedId) ?? navigateItems(list, null, 'first', { loop })
        focusItem(target)
      },
      // 焦点离开：去向不在流内时清掉锚点，让 root 重新认领 Tab 停靠位
      'onFocusOut': (event: FocusEvent) => {
        const container = event.currentTarget as HTMLElement
        // 焦点只是在流内移动：不算离场
        if (contains(container, event.relatedTarget as Node | null))
          return
        send({ type: 'FEED.BLUR' })
      },
    }),

    // 只有几何：不给 role、不给 aria-live、不给 tabindex
    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
    }),

    // 内容包裹层。条目必须是它的直接子节点：向上插入历史消息时的滚动补偿只在直接子节点里挑锚
    // role=feed 自带 article 集合语义与 W3C 定义的键盘模式，且不是活区——
    // 播报另设一个原子区，不必像 role=log 那样先把隐含的 polite 关掉
    getListProps: () => normalize.element({
      ...parts.list.attrs,
      // 到达追踪接上之前：首帧（含服务端渲染）的历史消息不播进场
      'data-instant': dataAttr(!context.get('arrivalsTracked')),
      'role': 'feed',
      'aria-label': translations.feed,
    }),

    getItemProps: item => normalize.element({
      ...parts.item.attrs,
      'role': 'article',
      [ITEM_VALUE_ATTR]: item.id,
      'aria-posinset': item.index + 1,
      // -1 是 ARIA 规定的「总数未知」
      'aria-setsize': count ?? -1,
      // 二选一：指向没渲出来的 id 会让读屏读空
      'aria-labelledby': item.labelled === true ? scope.partId('message-feed', `item-label:${item.id}`) : undefined,
      'aria-label': item.labelled === true ? undefined : itemLabel(item.index + 1, count ?? -1, item.role),
      // roving tabindex：整份消息流只有锚点那一条留在 Tab 序列内
      'tabindex': focusedId === item.id ? 0 : -1,
      'data-role': item.role,
      'data-streaming': dataAttr(item.streaming),
      'onFocus': () => send({ type: 'ITEM.FOCUS', id: item.id }),
    }),

    getItemLabelProps: ({ id }) => normalize.element({
      ...parts['item-label'].attrs,
      id: scope.partId('message-feed', `item-label:${id}`),
    }),

    // 回底钮是浮在内容之上的单图标动作：接 Action Control 的 floating 档（circle 正方盒），ghost 形态、
    // 比消息流的尺寸低一档、最低 sm（缺省 32px），材质由皮肤按角落浮钮族给 frosted
    getScrollToEndTriggerProps: () => normalize.button({
      ...parts['scroll-to-end-trigger'].attrs,
      'type': 'button',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'floating',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': floatingSizeBelow(prop('size')),
      // 浮在内容之上的导航层部件：data-material="liquid" 下换成液态面，standard 档下这个标记没人读
      'data-xh-liquid': '',
      // frosted 材质面：皮肤按材质家族配方取面，液态档由配方换值
      'data-xh-material': 'frosted',
      'id': scope.partId('message-feed', 'scroll-to-end-trigger'),
      // 有未读时名字里带上条数：未读数本身是给眼睛看的角标，对读屏隐藏
      'aria-label': unreadCount > 0 ? translations.scrollToBottomUnread(unreadCount) : translations.scrollToBottom,
      'data-state': atBottom ? 'hidden' : 'visible',
      // 收起不卸载：按钮反复建删会让它的进场动画每次从头播。回底后先播完退场再藏起
      'hidden': (atBottom && !context.get('triggerRendered')) || undefined,
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；在底收起时不进
      'data-pressed': dataAttr(context.get('pressed')),
      'onClick': () => send({ type: 'SCROLL_TO_BOTTOM' }),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
    }),

    getUnreadCountProps: () => normalize.element({
      ...parts['unread-count'].attrs,
      'aria-hidden': true,
      'hidden': unreadCount === 0 || undefined,
    }),

    getSeparatorProps: () => normalize.element({
      ...parts.separator.attrs,
      'aria-hidden': true,
    }),

    /**
     * 已发送、等首个片段：列表之后一颗呼吸的圆点，表达「正在进行、给不出进度」。
     * 只在 status 为 submitted 时出现；首个片段一到（streaming）就撤，由正在长出来的那条消息接着表达。
     * 对读屏隐藏：进度由宿主写进播报区，圆点只是给眼睛看的
     */
    getPendingIndicatorProps: () => normalize.element({
      ...parts['pending-indicator'].attrs,
      'aria-hidden': true,
      'data-state': status,
      'hidden': status !== 'submitted' || undefined,
    }),

    // 一份会话只该有这一个活区：N 条消息各开一个会互相打断
    // 不写 role=status：它与下面两条 aria-* 等价，而 role=feed 只认 article 子节点，
    // 播报区带着角色待在流里会让集合语义判为不合法
    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    }),
  }
}
