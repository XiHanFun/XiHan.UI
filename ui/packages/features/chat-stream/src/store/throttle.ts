/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 帧批处理器：把一帧内的多次调度合并成一次执行，无 rAF 时退化为 setTimeout。

/** 无 rAF 时的退化间隔，约合 60fps 的一帧。 */
const FALLBACK_FRAME_MS = 16

export interface FrameBatcherOptions {
  /** 自定义帧调度，默认 globalThis.requestAnimationFrame，缺席时用 setTimeout(fn, 16)。 */
  requestFrame?: (fn: () => void) => number
  cancelFrame?: (handle: number) => void
}

export interface FrameBatcher {
  /** 请求一次批处理，一帧内多次调用只执行一次。 */
  schedule: () => void
  /** 立刻执行待处理的批。 */
  flush: () => void
  cancel: () => void
}

/** 建一个按帧合并的发布器：同一帧内多次 schedule 只执行一次 run；有 requestAnimationFrame 就用它，否则用定时器兜底。 */
export function createFrameBatcher(run: () => void, options?: FrameBatcherOptions): FrameBatcher {
  // 请求与取消成对选取同一套实现
  const nativeRaf = typeof globalThis.requestAnimationFrame === 'function'
    && typeof globalThis.cancelAnimationFrame === 'function'
  const requestFrame = options?.requestFrame
    ?? (nativeRaf
      ? (fn: () => void): number => globalThis.requestAnimationFrame(fn)
      : (fn: () => void): number => setTimeout(fn, FALLBACK_FRAME_MS))
  const cancelFrame = options?.cancelFrame
    ?? (nativeRaf
      ? (handle: number): void => globalThis.cancelAnimationFrame(handle)
      : (handle: number): void => clearTimeout(handle))

  let handle: number | null = null
  // 自增令牌，用于作废注入的 cancelFrame 没能取消掉的帧
  let token = 0

  // 取消已排上的那一帧；令牌加一，让没能真正取消的帧回调失效
  const drop = (): void => {
    // 没有排着的帧
    if (handle === null)
      return
    cancelFrame(handle)
    handle = null
    token += 1
  }

  // 排一帧；已经排着就不重复
  const schedule = (): void => {
    if (handle !== null)
      return
    const current = token
    handle = requestFrame(() => {
      // 这一帧在排好之后被取消过（令牌换了）：不执行
      if (current !== token)
        return
      // 先清 handle 再执行，使 run 内部的 schedule 能排上下一帧
      handle = null
      run()
    })
  }

  // 立刻执行：有排着的帧就取消并马上 run，没有就什么都不做
  const flush = (): void => {
    // 没有排着的帧：不用补发
    if (handle === null)
      return
    drop()
    run()
  }

  return { schedule, flush, cancel: drop }
}
