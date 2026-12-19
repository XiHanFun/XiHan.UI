/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局命令式通知服务：自带一个挂到浮层落点的 `<xh-notification>` 与默认模板。
// 卡片与轻提示是同一个服务的两种预设，preset 在创建时定下。
//
// 通知常常不是从某个组件里发出来的——推送连接的回调、后台任务的收尾、拦截器里的
// 一条系统消息，调用点都在文档树之外。队列由这个元素持有，业务代码只管发。
//
// 队列要长在页面结构里（比如通知中心那一栏自己排版）时，直接写 `<xh-notification>`，
// 那是另一条路，两者不共享队列。
import type { NotificationOptions, NotificationPlacement, ResolvedNotification } from '@xihan-ui/headless'
import type { XhNotificationElement, XhNotificationItemElement } from '../elements/notification'
import type { NotificationService, NotificationServiceOptions } from './types'
import { createNotificationServiceController, NOTIFICATION_PLACEMENTS, notificationPresetOf, notificationServiceCommands, resolveNotificationServiceTitle } from '@xihan-ui/headless'
import { createServiceHolder, partNode, reportServiceFailure } from './host'
import { defineFeedbackElements } from './register'

/** 创建命令式通知服务：用 xh-notification 元素搭队列，控制器管理条目、暂停与关闭。 */
export function createNotificationService(options: NotificationServiceOptions = {}): NotificationService {
  if (typeof document === 'undefined')
    throw new Error('[xh] createNotificationService 需要 document；SSR 里请等到客户端再创建')

  defineFeedbackElements()

  const { target, translations, ...queueProps } = options
  const { holder, release } = createServiceHolder(target)

  const queue = document.createElement('xh-notification') as XhNotificationElement
  const root = partNode('div', 'root')
  queue.appendChild(root)

  const groups = new Map<NotificationPlacement, HTMLElement>()
  const nodes = new Map<string, XhNotificationItemElement>()
  const shapes = new Map<string, string>()
  let mounted = true
  const controller = createNotificationServiceController<NotificationOptions, Partial<NotificationOptions>>({
    name: 'notification',
    dismissOnUnmounted: false,
    onStateChange: () => render(),
  })

  queue.preset = queueProps.preset
  queue.placement = queueProps.placement
  queue.maxVisible = queueProps.maxVisible
  queue.dedupe = queueProps.dedupe
  queue.gap = queueProps.gap
  queue.duration = queueProps.duration
  queue.stacked = queueProps.stacked
  queue.pauseOnPageIdle = queueProps.pauseOnPageIdle
  queue.translations = translations

  // 默认那一摞先建出来：group 是元素契约里的必需部件，一条通知都没有时也得在
  ensureGroup(queueProps.placement ?? notificationPresetOf(queueProps.preset).placement).hidden = true

  // 把队列元素挂进容器；失败发诊断并标记为未挂上，同时释放自建容器
  try {
    holder.appendChild(queue)
  }
  catch (error) {
    mounted = reportServiceFailure('notification', error)
    release()
  }
  // 挂上了才接上控制器端口
  if (mounted) {
    controller.attach({
      create: opts => queue.create(opts),
      update: (id, opts) => queue.updateItem(id, opts),
      dismiss: id => queue.dismiss(id),
      dismissAll: () => queue.dismissAll(),
    })
  }

  /**
   * 堆叠区。每个位置一个，按九宫格固定顺序插入 root：
   * 不按出现次序，否则同一批通知更换先后就会让整块界面重排。
   */
  function ensureGroup(placement: NotificationPlacement): HTMLElement {
    const existing = groups.get(placement)
    // 这个位置的分组已建过：复用
    if (existing)
      return existing
    const group = partNode('div', 'group')
    group.setAttribute('placement', placement)
    groups.set(placement, group)
    const order = NOTIFICATION_PLACEMENTS.indexOf(placement)
    const after = NOTIFICATION_PLACEMENTS
      .slice(order + 1)
      .map(name => groups.get(name))
      .find(node => node != null)
    root.insertBefore(group, after ?? null)
    return group
  }

  // 取或建这一条通知对应的元素，并把条目的各项属性写上去
  function ensureNode(item: ResolvedNotification): XhNotificationItemElement {
    let node = nodes.get(item.id)
    // 第一次见这条通知：建元素
    if (!node) {
      node = document.createElement('xh-notification-item') as XhNotificationItemElement
      nodes.set(item.id, node)
    }
    const shape = `${item.closable ? 'c' : ''}${item.actionLabel ? 'a' : ''}`
    // 有无动作钮、关闭钮的形态变了才重建卡片内部结构
    if (shapes.get(item.id) !== shape) {
      shapes.set(item.id, shape)
      const card = partNode('div', 'item')
      // 两种预设同一份结构，排版归皮肤按 data-preset 给。
      // 指示符与说明都恒渲染——皮肤的 :empty 规则负责把空盒收走，
      // 而 aria-describedby 无条件指着说明那一个，节点缺席就成了悬空引用
      card.appendChild(partNode('span', 'item-indicator'))
      const content = partNode('div', 'item-content')
      content.appendChild(partNode('div', 'item-title'))
      content.appendChild(partNode('div', 'item-description'))
      card.appendChild(content)
      // 有动作文案才放动作钮
      if (item.actionLabel)
        card.appendChild(partNode('button', 'item-action-trigger'))
      // 可关闭才放关闭钮
      if (item.closable)
        card.appendChild(partNode('button', 'item-close-trigger'))
      node.replaceChildren(card)
    }
    const action = node.querySelector<HTMLElement>('[data-xh-part="item-action-trigger"]')
    // 动作文案变了才写
    if (action && action.textContent !== (item.actionLabel ?? ''))
      action.textContent = item.actionLabel ?? ''

    node.itemId = item.id
    node.preset = item.preset
    node.titleText = resolveNotificationServiceTitle(item)
    node.description = item.description
    node.tone = item.tone
    node.loading = item.loading
    node.duration = item.duration
    node.closable = item.closable
    node.pauseOnPageIdle = item.pauseOnPageIdle
    node.paused = controller.state.paused
    node.translations = translations
    return node
  }

  // 按队列重绘：删掉已不在的元素，补齐各位置的分组，再按次序排好每组里的卡片
  function render(): void {
    // 服务已销毁：不画
    if (!mounted)
      return
    const items = queue.visibleNotifications
    controller.syncItems(items.map(item => item.id))
    const living = new Set(items.map(item => item.id))
    // 删掉队列里已不存在的通知元素及其记录
    for (const [id, node] of nodes) {
      if (living.has(id))
        continue
      node.remove()
      nodes.delete(id)
      shapes.delete(id)
    }
    // 补齐各位置的分组
    for (const placement of queue.placements)
      ensureGroup(placement)
    // 逐个分组：没有通知就收起，有则按队列次序排好卡片
    for (const [placement, group] of groups) {
      const list = queue.getItemsByPlacement(placement)
      // 空掉的那一摞收起而不是撤走：地标念不出内容就该退出无障碍树，
      // 但默认那一摞是元素契约里的必需部件，撤了整个通知就不再接线
      group.hidden = list.length === 0
      let previous: Element | null = null
      // 卡片逐个排到位，已在位的不动
      for (const item of list) {
        const node = ensureNode(item)
        const anchor: Element | null = previous ? previous.nextElementSibling : group.firstElementChild
        if (anchor !== node)
          group.insertBefore(node, anchor)
        previous = node
      }
    }
  }

  /** 队列一变化就重绘。元素自己发出该事件，服务不必再监视状态机。 */
  const onItems = (): void => render()
  /** 走完退场的那条从队列里删掉；元素自己也收这条，这里只清回调表。 */
  const onStatus = (event: Event): void => {
    const detail = (event as CustomEvent<{ id: string, status: string }>).detail
    // 走完退场（unmounted）的那条从队列里删掉
    if (detail?.status === 'unmounted')
      controller.unmounted(detail.id)
  }
  // 点了动作钮：按条目 id 通知控制器
  const onPress = (event: Event): void => {
    const el = event.target as Element | null
    // 不是通知卡片触发的：忽略
    if (el?.tagName.toLowerCase() !== 'xh-notification-item')
      return
    const id = (el as XhNotificationItemElement).itemId
    // 取得到条目 id 才处理
    if (id)
      controller.invokeAction(id)
  }
  queue.addEventListener('items-change', onItems)
  queue.addEventListener('status-change', onStatus)
  queue.addEventListener('action', onPress)

  return {
    ...notificationServiceCommands(controller, render),
    pauseAll: controller.pauseAll,
    resumeAll: controller.resumeAll,
    // 销毁：标记未挂载，摘掉监听，释放控制器与元素，释放自建容器
    dispose: () => {
      mounted = false
      queue.removeEventListener('items-change', onItems)
      queue.removeEventListener('status-change', onStatus)
      queue.removeEventListener('action', onPress)
      controller.dispose()
      nodes.clear()
      shapes.clear()
      groups.clear()
      queue.remove()
      release()
    },
  }
}
