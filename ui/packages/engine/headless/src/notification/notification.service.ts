/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 通知服务的控制器：把命令式 API 接到 notificationMachine 持有的记录队列，另给合并计数的标题显示规则。

export interface NotificationServiceRecord {
  id?: string
}

/** 记录队列仍由 notificationMachine 持有；控制器只经这个端口调用它。 */
export interface NotificationServiceQueue<TCreate extends NotificationServiceRecord, TUpdate> {
  create: (options: TCreate) => string
  update: (id: string, options: TUpdate) => void
  dismiss: (id: string) => void
  dismissAll: () => void
}

export interface NotificationServiceControllerState {
  /** 服务级暂停，与单条的指针/焦点暂停并存。 */
  readonly paused: boolean
}

export interface NotificationServiceControllerOptions {
  /** 用于已卸载错误，例如 notification / dialog。 */
  name: string
  /** 单条退场后是否还要经队列端口删除记录，缺省需要。 */
  dismissOnUnmounted?: boolean
  /** 服务级暂停变化后通知宿主重渲或 paint。 */
  onStateChange?: (state: NotificationServiceControllerState) => void
}

export interface NotificationServiceController<TCreate extends NotificationServiceRecord, TUpdate> {
  readonly state: NotificationServiceControllerState
  attach: (queue: NotificationServiceQueue<TCreate, TUpdate> | null) => void
  create: (options: TCreate, onAction?: () => void) => string
  update: (id: string, options: TUpdate) => void
  dismiss: (id: string) => void
  dismissAll: () => void
  /** 队列因 maxVisible/priority 挤条后，用实际存活 id 回收孤立动作。 */
  syncItems: (ids: Iterable<string>) => void
  /** 单条真实退场完成：清动作表，并按宿主队列形态决定是否补删记录。 */
  unmounted: (id: string) => void
  invokeAction: (id: string) => void
  pauseAll: () => void
  resumeAll: () => void
  /** 已求值的 Promise 三态；input 函数的调用时机仍由公开适配器合同决定。 */
  trackPromise: <T>(
    input: Promise<T>,
    loading: TCreate,
    success: (value: T) => TUpdate,
    error: (reason: unknown) => TUpdate,
    onAction?: () => void,
  ) => Promise<T>
  dispose: () => void
}

/** 通知命令式服务的框架无关生命周期控制器：动作回调表、整组暂停与 Promise 三态。 */
export function createNotificationServiceController<TCreate extends NotificationServiceRecord, TUpdate>(
  options: NotificationServiceControllerOptions,
): NotificationServiceController<TCreate, TUpdate> {
  let queue: NotificationServiceQueue<TCreate, TUpdate> | null = null
  const actions = new Map<string, () => void>()
  let paused = false
  let disposed = false
  let state = snapshot()

  // 取当前对外可读的状态快照
  function snapshot(): NotificationServiceControllerState {
    return { paused }
  }

  // 刷新快照并通知订阅者
  function notify(): void {
    state = snapshot()
    options.onStateChange?.(state)
  }

  // 取队列：已卸载则抛错，还没接入（attach 之前）返回 null
  function useQueue(): NotificationServiceQueue<TCreate, TUpdate> | null {
    if (disposed)
      throw new Error(`${options.name} 服务已卸载`)
    return queue
  }

  // 入队并记下动作回调；队列还没接入时返回空串
  function create(record: TCreate, onAction?: () => void): string {
    const current = useQueue()
    // 队列还没接入（attach 之前）：什么也不做
    if (!current)
      return ''
    // 没给 id 时由队列机器按实例流水号生成，命令返回的就是它
    const id = current.create(record)
    // 给了动作回调才登记
    if (onAction)
      actions.set(id, onAction)
    return id
  }

  const controller: NotificationServiceController<TCreate, TUpdate> = {
    // 当前状态快照
    get state() {
      return state
    },
    // 接入队列；已卸载则忽略
    attach(next) {
      if (!disposed)
        queue = next
    },
    create,
    // 改写一条
    update(id, patch) {
      useQueue()?.update(id, patch)
    },
    // 撤掉一条，并丢掉它的动作回调
    dismiss(id) {
      const current = useQueue()
      // 队列还没接入：无事可做
      if (!current)
        return
      actions.delete(id)
      current.dismiss(id)
    },
    // 清空队列，并丢掉全部动作回调
    dismissAll() {
      const current = useQueue()
      // 队列还没接入：无事可做
      if (!current)
        return
      actions.clear()
      current.dismissAll()
    },
    // 队列里已不存在的条目：清掉它的动作回调
    syncItems(ids) {
      // 已卸载：不再整理
      if (disposed)
        return
      const living = new Set(ids)
      // 对照队列里现存的 id，清掉已不存在条目的动作回调
      for (const id of actions.keys()) {
        if (!living.has(id))
          actions.delete(id)
      }
    },
    // 条目退场完成：丢掉它的动作回调，按配置（缺省是）从队列里删掉记录
    unmounted(id) {
      actions.delete(id)
      // 未卸载且配置允许（缺省允许）时，顺带从队列里删掉记录
      if (!disposed && (options.dismissOnUnmounted ?? true))
        queue?.dismiss(id)
    },
    // 触发某条通知登记的动作回调
    invokeAction(id) {
      // 已卸载：不再触发
      if (!disposed)
        actions.get(id)?.()
    },
    // 整组暂停：队列已接入才生效，并通知状态变化
    pauseAll() {
      // 队列还没接入：不改暂停态
      if (!useQueue())
        return
      paused = true
      notify()
    },
    // 整组恢复：队列已接入才生效，并通知状态变化
    resumeAll() {
      // 队列还没接入：不改暂停态
      if (!useQueue())
        return
      paused = false
      notify()
    },
    // 队列还没接入就原样返回 Promise；否则先入队 loading 那一条，落定后改写成成功 / 失败那一条
    trackPromise(input, loading, success, error, onAction) {
      // 队列还没接入：不入队，原样返回
      if (!useQueue())
        return input
      const id = create(loading, onAction)
      return input.then(
        (value) => {
          // 已卸载：不再改写
          if (!disposed)
            queue?.update(id, success(value))
          return value
        },
        (reason: unknown) => {
          // 已卸载：不再改写
          if (!disposed)
            queue?.update(id, error(reason))
          throw reason
        },
      )
    },
    // 卸载：断开队列、清掉动作回调并复位暂停，之后再用会抛错
    dispose() {
      // 已经卸载过：忽略重复调用
      if (disposed)
        return
      disposed = true
      queue = null
      actions.clear()
      paused = false
      state = snapshot()
    },
  }

  return controller
}

/** 带合并计数的通知标题；通知的两种预设使用同一条显示规则。 */
export interface NotificationServiceTitleRecord {
  title?: string
  count?: number
}

/** 合并过的条目在标题后追加计数，没并过或没有标题时保持原值。 */
export function resolveNotificationServiceTitle(record: NotificationServiceTitleRecord): string | undefined {
  const count = record.count ?? 1
  // 只有合并过的条目（count > 1）才在标题后追加 ×N
  if (count <= 1 || record.title == null)
    return record.title
  return `${record.title} ×${count}`
}
