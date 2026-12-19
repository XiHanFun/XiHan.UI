/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局命令式通知服务：自带一个挂到 body 的宿主树与默认卡片模板，
// info/success 等命令在任意模块作用域可调（推送回调、请求拦截器），
// 不要求调用点在组件树内。卡片与轻提示是同一个服务的两种预设，preset 在创建时定下。
import type {
  NotificationApi,
  NotificationDedupe,
  NotificationOptions,
  NotificationPlacement,
  NotificationPreset,
  NotificationServiceCommands,
  NotificationTranslations,
  ResolvedNotification,
} from '@xihan-ui/headless'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import type { XhConfigSource } from './service-config'
import { ensurePortalRoot } from '@xihan-ui/core'
import { connectNotification, createNotificationServiceController, notificationMachine, notificationServiceCommands, resolveNotificationServiceTitle } from '@xihan-ui/headless'
import { Fragment, useSyncExternalStore } from 'react'
import {
  XhNotificationItem,
  XhNotificationItemActionTrigger,
  XhNotificationItemCloseTrigger,
  XhNotificationItemContent,
  XhNotificationItemDescription,
  XhNotificationItemIndicator,
  XhNotificationItemTitle,
} from '../components/notification/notification'
import { XhConfigProvider } from '../config/config'
import { reactNormalize } from '../runtime/normalize-props'
import { createOwnedMachine, useOwnedMachine } from '../runtime/owned-machine'
import { mountServiceHost } from './mount-host'
import { createServiceConfig } from './service-config'

/** 文案可以传常量，也可以传取值函数：堆叠中的卡片会跨过一次语言切换。 */
export type NotificationTranslationsSource
  = | Partial<NotificationTranslations>
    | (() => Partial<NotificationTranslations>)

export interface NotificationServiceOptions {
  /** 形态预设，默认 card；轻提示传 'toast'。决定下面几项没写时的缺省值与卡片排版。 */
  preset?: NotificationPreset
  /** 默认落位：card 为 bottom-end，toast 为 bottom；单条可用 options.placement 覆盖。 */
  placement?: NotificationPlacement
  /** 每个位置最多同时保留几条，超出时先移除低优先级的、同级中移除最旧的：card 为 5、toast 为 3；传 Infinity 即不限。 */
  maxVisible?: number
  /** 重复的判定方式，默认 'id'；传 'content' 则同一内容合并为一条并计数。 */
  dedupe?: NotificationDedupe
  /** 同一堆叠内的间距（px）：card 为 16、toast 为 12。 */
  gap?: number
  /** 单条未写 duration 时的停留毫秒：card 为 5000、toast 为 4000。 */
  duration?: number
  /** 同一位置的几条叠成一摞：card 默认不叠，toast 默认叠。 */
  stacked?: boolean
  /** 页面切到后台时暂停计时：card 默认关闭，toast 默认开启。 */
  pauseOnPageIdle?: boolean
  /** 通知的文案：堆叠区的读屏名与卡片上关闭按钮的读屏名，统一在一个桶中。 */
  translations?: NotificationTranslationsSource
  /**
   * 提供给通知子树的全局配置（locale / translations / size / portalContainer）。
   * 本服务自带宿主树，无法接收组件树中的 XhConfigProvider，需要与应用同语言时从这里提供；
   * 传取值函数即可在运行期跟随切换语言，也可以之后用 setConfig 推送。
   */
  config?: XhConfigSource
  /** 宿主容器；未提供时在 body 下新建一个。 */
  target?: HTMLElement
}

export type { NotificationCreateOptions, NotificationMessageOptions, NotificationPromiseOptions } from '@xihan-ui/headless'

export interface NotificationService extends NotificationServiceCommands {
  /** 暂停当前这些卡片的计时，'service' 这一路与指针、焦点并存。 */
  pauseAll: () => void
  resumeAll: () => void
  /** 更换全局配置源。 */
  setConfig: (next: XhConfigSource) => void
  /** 卸载宿主树并移除容器。 */
  dispose: () => void
}

/** 默认通知卡片：渲染标准结构，退场走完时通知服务移除这一条，点动作按钮时通知服务。 */
function DefaultCard(props: {
  item: ResolvedNotification
  translations: Partial<NotificationTranslations> | undefined
  paused: boolean
  onUnmounted: (id: string) => void
  onAction: (id: string) => void
}): ReactNode {
  const { item } = props
  return (
    <XhNotificationItem
      id={item.id}
      preset={item.preset}
      title={resolveNotificationServiceTitle(item)}
      description={item.description}
      tone={item.tone}
      loading={item.loading}
      duration={item.duration}
      closable={item.closable}
      pauseOnPageIdle={item.pauseOnPageIdle}
      paused={props.paused}
      translations={props.translations}
      onStatusChange={({ id, status }: { id: string, status: string }) => {
        // 状态走到 unmounted：退场已播完，通知服务把这一条移除
        if (status === 'unmounted')
          props.onUnmounted(id)
      }}
      onAction={({ id }: { id: string }) => props.onAction(id)}
    >
      {/* 两种预设同一份结构，排版归皮肤按 data-preset 给。
          指示符与说明都恒渲染——皮肤的 :empty 规则负责把空盒收走，
          而 aria-describedby 无条件指着说明那一个，节点缺席就成了悬空引用 */}
      <XhNotificationItemIndicator />
      <XhNotificationItemContent>
        <XhNotificationItemTitle />
        <XhNotificationItemDescription />
      </XhNotificationItemContent>
      {item.actionLabel ? <XhNotificationItemActionTrigger>{item.actionLabel}</XhNotificationItemActionTrigger> : null}
      {item.closable ? <XhNotificationItemCloseTrigger /> : null}
    </XhNotificationItem>
  )
}

/** 创建命令式通知服务：队列机器归服务自己持有并立即启动，宿主树挂在独立的 React 根上渲染。 */
export function createNotificationService(options: NotificationServiceOptions = {}): NotificationService {
  // 服务只能在客户端建；服务端渲染阶段直接报错
  if (typeof document === 'undefined')
    throw new Error('[xh] createNotificationService 需要 document；SSR 里请等到客户端再创建')

  const { target, config, ...queueProps } = options
  const configSource = createServiceConfig(config)
  const holder = target ?? document.createElement('div')
  // 没指定 target：自建容器挂到公共 Portal 根下
  if (!target)
    ensurePortalRoot(document).append(holder)

  // 宿主树在组件树之外，暂停一类的状态只能自己存一份并推给它重渲
  let version = 0
  const subs = new Set<() => void>()
  // 状态变化：版本号加一并通知宿主重渲
  const notify = (): void => {
    version += 1
    for (const fn of subs) fn()
  }
  const subscribe = (fn: () => void): (() => void) => {
    subs.add(fn)
    return () => void subs.delete(fn)
  }
  const controller = createNotificationServiceController<NotificationOptions, Partial<NotificationOptions>>({
    name: 'notification',
    onStateChange: notify,
  })

  const readTranslations = (): Partial<NotificationTranslations> | undefined =>
    typeof queueProps.translations === 'function' ? queueProps.translations() : queueProps.translations

  // 队列机器归服务持有、建好即 start，端口随即接上：宿主树何时提交不再影响命令能否入队。
  // 从业务组件的 effect 里懒建本服务时 flushSync 只能排队，宿主要等那轮 effect 跑完才渲，
  // 机器与端口若跟着宿主的渲染体走，createNotificationService() 之后紧接着那条命令就被当成宿主没挂而丢掉。
  // props 每次现展开：文案是取值函数时才跟得上运行期切语言
  const queue = createOwnedMachine(
    notificationMachine,
    () => ({ ...queueProps, translations: readTranslations() }),
    configSource.read,
  )
  // 条目到达与叠摞都挂在作用域包装上；机器的追踪在宿主首次提交之后才去取它
  let rootEl: HTMLElement | null = null
  queue.service.refs.set('getRootEl', () => rootEl)
  const bindRoot = (el: HTMLDivElement | null): void => {
    rootEl = el
  }
  const queueApi = (): NotificationApi => connectNotification(queue.service, reactNormalize)
  controller.attach({
    create: opts => queueApi().create(opts),
    update: (id, opts) => queueApi().update(id, opts),
    dismiss: id => queueApi().dismiss(id),
    dismissAll: () => queueApi().dismissAll(),
  })

  // 宿主组件：订阅版本号重渲，按队列机器的可见通知分组渲染卡片
  function Host(): ReactNode {
    useSyncExternalStore(subscribe, () => version, () => version)
    // 部件不经上下文取队列：本服务自己收 status-change 把走完退场的那条删掉，
    // 卡片与队列之间因此没有第二条隐式链路
    const api = connectNotification(useOwnedMachine(queue), reactNormalize)
    controller.syncItems(api.visibleNotifications.map(item => item.id))
    return (
      <XhConfigProvider config={configSource.read()}>
        <div {...api.getRootProps()} ref={bindRoot}>
          {api.placements.map(placement => (
            <div key={placement} {...api.getGroupProps({ placement })}>
              {/* 按队列身份 id 给 key，避免节点被就地复用 */}
              {api.getItemsByPlacement(placement).map(item => (
                <Fragment key={item.id}>
                  <DefaultCard
                    item={item}
                    translations={readTranslations()}
                    paused={controller.state.paused}
                    onUnmounted={controller.unmounted}
                    onAction={controller.invokeAction}
                  />
                </Fragment>
              ))}
            </div>
          ))}
        </div>
      </XhConfigProvider>
    )
  }

  const root: Root | null = mountServiceHost(holder, <Host />, 'notification')
  // 宿主没挂起来：断开控制器端口并释放队列机器，命令随即成为空操作
  if (!root) {
    controller.attach(null)
    queue.dispose()
  }
  const stopConfig = configSource.subscribe(notify)

  return {
    ...notificationServiceCommands(controller),
    pauseAll: controller.pauseAll,
    resumeAll: controller.resumeAll,
    setConfig: next => configSource.set(next),
    // 销毁：停掉配置订阅、卸载根，再释放控制器与队列机器
    dispose: () => {
      stopConfig()
      root?.unmount()
      controller.dispose()
      queue.dispose()
      // 自建的容器才由本服务摘除；外部传入的 target 归调用方
      if (!target)
        holder.remove()
    },
  }
}
