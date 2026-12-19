/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Tone } from '@xihan-ui/core'

export interface LoadingBarServiceControllerState {
  /** 当前在途任务数；恒为非负整数。 */
  readonly pending: number
  /** 当前收尾或加载语气。 */
  readonly tone: Tone
  /** 确定进度；undefined 表示交给 LoadingBar 自行爬升。 */
  readonly value: number | undefined
}

export interface LoadingBarServiceControllerOptions {
  /** 正常加载与收尾语气，缺省 brand。 */
  tone?: Tone
  /** error() 收尾语气，缺省 danger。 */
  errorTone?: Tone
  /** 状态快照变化后通知宿主。 */
  onStateChange?: (state: LoadingBarServiceControllerState) => void
}

export interface LoadingBarServiceController {
  readonly state: LoadingBarServiceControllerState
  start: () => void
  finish: () => void
  error: () => void
  finishAll: () => void
  set: (value: number) => void
  dispose: () => void
}

/** 命令式 LoadingBar 服务的框架无关计数与状态控制器。 */
export function createLoadingBarServiceController(
  options: LoadingBarServiceControllerOptions = {},
): LoadingBarServiceController {
  const tone = options.tone ?? 'brand'
  const errorTone = options.errorTone ?? 'danger'
  // pending：在途请求数；currentTone：当前语气；value：手动指定的进度（未指定时由加载条自己爬升）
  let pending = 0
  let currentTone = tone
  let value: number | undefined
  let disposed = false
  let state = snapshot()

  // 把当前计数、语气与进度打成一份不可变快照
  function snapshot(): LoadingBarServiceControllerState {
    return { pending, tone: currentTone, value }
  }

  // 刷新快照并通知订阅方
  function notify(): void {
    state = snapshot()
    options.onStateChange?.(state)
  }

  // 一次性收尾：清零在途计数与手动进度，语气换成指定的
  function settle(nextTone: Tone): void {
    // 已销毁：不再变化
    if (disposed)
      return
    pending = 0
    currentTone = nextTone
    value = undefined
    notify()
  }

  return {
    // 当前快照
    get state() {
      return state
    },
    // 开始一个请求：在途计数加一，语气回到默认并清掉手动进度
    start() {
      // 已销毁：忽略
      if (disposed)
        return
      pending += 1
      currentTone = tone
      value = undefined
      notify()
    },
    // 结束一个请求：计数减一（不低于 0），全部结束后清掉手动进度
    finish() {
      // 已销毁：忽略
      if (disposed)
        return
      pending = Math.max(0, pending - 1)
      // 在途清零：手动进度不再有意义
      if (pending === 0)
        value = undefined
      notify()
    },
    error: () => settle(errorTone),
    finishAll: () => settle(tone),
    // 手动指定进度
    set(next) {
      // 已销毁：忽略
      if (disposed)
        return
      value = next
      notify()
    },
    // 销毁：清零并冻结快照，之后所有调用都被忽略
    dispose() {
      // 已销毁过：不重复处理
      if (disposed)
        return
      disposed = true
      pending = 0
      value = undefined
      state = snapshot()
    },
  }
}
