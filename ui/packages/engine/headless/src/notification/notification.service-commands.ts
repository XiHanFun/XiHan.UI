/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 通知服务的命令面：create、四个语气糖、loading 与 promise 三态。三端的服务只差宿主怎么渲染，命令本身共用这一份。

import type { NotificationServiceController } from './notification.service'
import type { NotificationOptions, NotificationTone } from './notification.types'

/**
 * create 的入参。`actionLabel` 是卡片上行内动作按钮的文案，`onAction` 是按下它执行的动作：
 * 回调不进入队列记录（该记录要能被整份替换、序列化、比对），服务按 id 单独保存一张表。
 */
export interface NotificationCreateOptions extends NotificationOptions {
  onAction?: () => void
}

/** 语气糖的入参：只差 tone / loading 与 title，其余同 create。 */
export type NotificationMessageOptions = Omit<NotificationCreateOptions, 'tone' | 'loading' | 'title'>

/** promise 三态的标题：成功与失败可以传函数，拿到结果后再拼装标题。 */
export interface NotificationPromiseOptions<T> extends Omit<NotificationMessageOptions, 'duration'> {
  loading: string
  success: string | ((value: T) => string)
  error: string | ((reason: unknown) => string)
}

export interface NotificationServiceCommands {
  /** 入队并返回 id；同 id 已存在则就地改写，被合并的返回被并入的那一条。 */
  create: (options?: NotificationCreateOptions) => string
  update: (id: string, options: Partial<NotificationOptions>) => void
  /** 立即从队列中删除，不播退场动画。卡片自己的关闭按钮先播退场动画再移出。 */
  dismiss: (id: string) => void
  dismissAll: () => void
  info: (title: string, options?: NotificationMessageOptions) => string
  success: (title: string, options?: NotificationMessageOptions) => string
  warning: (title: string, options?: NotificationMessageOptions) => string
  danger: (title: string, options?: NotificationMessageOptions) => string
  /** 以 loading 态弹出一条并返回 id，之后用 update(id, { loading: false, tone: 'success', title: … }) 收尾。 */
  loading: (title: string, options?: NotificationMessageOptions) => string
  /**
   * 先弹出一条 loading，Promise 落定后就地改写为 success / danger；说明等其余字段三态共用。
   * Promise 的结果原样交回调用方，拒绝也照旧拒绝。
   */
  promise: <T>(input: Promise<T> | (() => Promise<T>), options: NotificationPromiseOptions<T>) => Promise<T>
}

/**
 * 通知服务的命令面，建在控制器上。
 *
 * @param controller 服务的控制器
 * @param afterCommand 每条改动队列的命令之后调一次；宿主不随队列自动重绘时（Web Components 按命令铺节点）用它当场画出来
 */
export function notificationServiceCommands(
  controller: NotificationServiceController<NotificationOptions, Partial<NotificationOptions>>,
  afterCommand: () => void = () => {},
): NotificationServiceCommands {
  /** 入队一条；回调另存一张表，队列记录中只保留文案。 */
  const create = (options: NotificationCreateOptions = {}): string => {
    const { onAction, ...record } = options
    const id = controller.create(record, onAction)
    afterCommand()
    return id
  }
  const sugar = (tone: NotificationTone) =>
    (title: string, options: NotificationMessageOptions = {}): string => create({ ...options, tone, title })

  return {
    create,
    // 改写队列里的一条，再让宿主当场重绘
    update(id, options) {
      controller.update(id, options)
      afterCommand()
    },
    // 撤掉一条，再让宿主当场重绘
    dismiss(id) {
      controller.dismiss(id)
      afterCommand()
    },
    // 清空队列，再让宿主当场重绘
    dismissAll() {
      controller.dismissAll()
      afterCommand()
    },
    info: sugar('info'),
    success: sugar('success'),
    warning: sugar('warning'),
    danger: sugar('danger'),
    loading: (title, options = {}) => create({ ...options, loading: true, title }),
    // 把 Promise 的三态映射成同一条通知：先是 loading，成功改写成 success，失败改写成 danger 并把原错误抛出去
    promise(input, options) {
      const { loading, success, error, onAction, ...record } = options
      const running = typeof input === 'function' ? input() : input
      const tracked = controller.trackPromise(
        running,
        { ...record, loading: true, title: loading },
        value => ({ loading: false, tone: 'success', title: typeof success === 'function' ? success(value) : success }),
        reason => ({ loading: false, tone: 'danger', title: typeof error === 'function' ? error(reason) : error }),
        onAction,
      )
      // 与 create 一样当场铺出 loading 那一条；落定后的改写由宿主随队列变化重绘
      afterCommand()
      return tracked
    },
  }
}
