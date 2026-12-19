/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Bindable, CellParams, ReactiveRuntime } from '@xihan-ui/core'
import { createCell, createPullTrackers } from '@xihan-ui/core'
import { flushSync } from 'react-dom'

// 把机器的 ReactiveRuntime 契约桥到 React 的「整体重渲 + 提交后拉取」模型。
// cell 变化走一个版本号 + 订阅集合喂 useSyncExternalStore；
// track 是拉式的，由宿主每次提交后逐项比对；
// flush 用 flushSync 把排队的更新同步提交完再跑回调。

/** 一轮 drain 最多强制提交的次数；回调互相排队时到此为止，剩余的照常运行，不会死锁。 */
const MAX_FLUSH_ROUNDS = 100

/**
 * 任意一台机器的 cell 变过一次就自增。
 *
 * useMachine 的 props 记忆拿它当第二把钥匙：同一组件里嵌套的机器（取色器里的滑杆、
 * 分页里的页长下拉）从别的机器现读派生 props，那些值在两次渲染之间也会变，
 * 只按渲染轮次记忆会把它们冻住。
 */
let machineEpoch = 0

/** 读当前的机器版本号。 */
export function machineVersion(): number {
  return machineEpoch
}

/**
 * 机器与渲染之外还有一处现读来源刚刚变了，让所有 props 记忆当场作废。
 *
 * 只给「必须在同一拍生效、等不到下一轮渲染」的那类状态用：气泡确认把挂起态同步落进 ref，
 * 确认回调返回 thenable 的同一拍里 Escape 与层外交互就可能到达机器，而 React 的重渲排在
 * 这次事件派发之后。除此之外的 props 都应当是渲染可见的，不该用这个口子。
 */
export function invalidateMachineProps(): void {
  machineEpoch += 1
}

/** 空函数：flushSync 只为把排队的更新同步提交，不需要回调体。 */
function noop(): void {}

export interface ReactRuntime extends ReactiveRuntime {
  /** 订阅任意 cell 变化，配合 useSyncExternalStore 的 subscribe。 */
  subscribe: (fn: () => void) => VoidFunction
  /** 快照：任意 cell 变化即自增的版本号，配合 useSyncExternalStore 的 getSnapshot。 */
  getVersion: () => number
  /** 自增版本号并通知订阅者，不修改任何值。 */
  notify: () => void
  /** 组件渲染体调用：标记当前处于渲染中并记录本次渲染读到的版本号。 */
  beginRender: () => void
  /** 提交后调用，运行排队的 onMount。 */
  mount: () => void
  /** 卸载时调用：逆序运行 cleanup，并丢弃队列中未运行的 flush 回调。 */
  unmount: () => void
  /** 每次提交后调用，逐 tracker 拉取比对依赖、有变化则触发。 */
  runTrackers: () => void
  /** 每次提交后调用，运行本轮排队的 flush 回调（此时 DOM 已落定）。 */
  flushCommitted: () => void
  /** 清空钩子与 tracker 登记，供重建状态机前复位；订阅者与版本号保留。 */
  reset: () => void
}

/** 建一份 React 运行时：把状态机的 cell、tracker、挂载与清理钩子、异步回调接到 React 的渲染与提交周期上；服务端不挂载。 */
export function createReactRuntime(): ReactRuntime {
  const isServer = typeof window === 'undefined'

  const subscribers = new Set<() => void>()
  let version = 0
  /** 最近一次渲染读到的版本号；与 version 不等即说明还有一次提交尚未完成。 */
  let renderedVersion = 0

  let mounts: Array<() => void> = []
  let cleanups: Array<() => void> = []
  const trackers = createPullTrackers()
  let mounted = false
  let disposed = false

  // flushSync 禁区：渲染体里与我们自己的 effect 里都不能调
  let rendering = false
  let effectDepth = 0

  const pending: Array<() => void> = []
  let draining = false
  let microtaskScheduled = false

  // 任一 cell 变化：版本号与全局机器版本号各加一，再通知订阅者（useSyncExternalStore 据此重渲）
  function notify(): void {
    version += 1
    machineEpoch += 1
    for (const fn of subscribers) fn()
  }

  /** 当前处于渲染中或自己的 effect 内，调用 flushSync 会触发 React 的警告。 */
  function blocked(): boolean {
    return rendering || effectDepth > 0
  }

  /**
   * 在 effect 回调外围加禁区标记，effect 内发起的 flush 因此改走微任务。
   * effect 运行即说明本轮渲染已经提交，同时撤销渲染中标记。
   */
  function inEffect(fn: () => void): void {
    rendering = false
    effectDepth += 1
    try {
      fn()
    }
    finally {
      effectDepth -= 1
    }
  }

  /** 取走当前这一批并逐个运行；卸载后立即停止，剩余的作废。 */
  function runBatch(): void {
    const batch = pending.splice(0, pending.length)
    for (const fn of batch) {
      // 已卸载：这一批剩余的回调作废
      if (disposed)
        return
      fn()
    }
  }

  /** 强制路径：先用 flushSync 把排队的更新同步提交，再运行回调。 */
  function drainForced(): void {
    // 已卸载、正在排空，或队列为空：不重复进入
    if (disposed || draining || pending.length === 0)
      return
    draining = true
    try {
      let rounds = 0
      // disposed 由 runBatch 跑出去的回调间接置位（回调里卸载组件），静态看不出这一路
      // eslint-disable-next-line no-unmodified-loop-condition
      while (pending.length > 0 && !disposed && rounds < MAX_FLUSH_ROUNDS) {
        rounds += 1
        // 客户端且不在渲染或 effect 里：先同步提交排队的更新，回调才读得到落定的 DOM
        if (!isServer && !blocked())
          flushSync(noop)
        runBatch()
      }
    }
    finally {
      draining = false
    }
  }

  /** 提交后路径：本轮的 DOM 已落定，直接运行；回调自身再排队的留给下一轮。 */
  function drainAfterCommit(): void {
    // 已卸载、正在排空，或队列为空：不重复进入
    if (disposed || draining || pending.length === 0)
      return
    draining = true
    try {
      runBatch()
    }
    finally {
      draining = false
    }
    // 回调运行期间又排了新的：留给下一轮
    if (!disposed && pending.length > 0)
      schedule()
  }

  // 不在调用点直接跑：机器写状态 cell 是在转移的最后一步，
  // 调用点此刻还没有可提交的更新。等提交后的 effect 或这条微任务来收。
  function schedule(): void {
    // 已在排空，或微任务已排好：不重复排
    if (draining || microtaskScheduled)
      return
    microtaskScheduled = true
    queueMicrotask(() => {
      microtaskScheduled = false
      drainForced()
    })
  }

  // 建一个 cell；值变化时通知订阅者
  function cell<V>(params: () => CellParams<V>): Bindable<V> {
    return createCell(params, { changed: notify, notify })
  }

  return {
    name: 'react',
    isServer,
    cell,

    track: trackers.track,

    // 排队一个等 DOM 落定后运行的回调；已卸载则丢弃
    flush(fn) {
      // 排队一个等 DOM 落定后运行的回调；已卸载则丢弃
      if (disposed)
        return
      pending.push(fn)
      schedule()
    },

    // 登记挂载回调：服务端不跑；已挂载就立即运行，否则等 mount 统一跑
    onMount(fn) {
      // 登记挂载回调：服务端不跑；已挂载就立即运行，否则等 mount 统一跑
      if (isServer)
        return
      mounts.push(fn)
      if (mounted)
        fn()
    },

    // 登记卸载时的清理，卸载时逆序运行
    onCleanup(fn) {
      // 登记卸载时的清理，卸载时逆序运行
      cleanups.push(fn)
    },

    // 订阅 cell 变化，返回取消订阅函数
    subscribe(fn) {
      // 订阅 cell 变化，返回取消订阅函数
      subscribers.add(fn)
      return () => void subscribers.delete(fn)
    },

    getVersion: () => version,
    notify,

    // 开始一次渲染：打上渲染中标记并记下读到的版本号
    beginRender() {
      // 开始一次渲染：打上渲染中标记并记下读到的版本号
      rendering = true
      renderedVersion = version
      // 渲染体没有收尾钩子。正常路径由随后的 effect 撤旗（见 inEffect）；
      // 这条微任务只兜「渲染被丢弃、始终没提交」的情况，免得标记永久卡住
      queueMicrotask(() => {
        rendering = false
      })
    },

    // 提交后挂载：运行登记的挂载回调，并撤掉卸载旗
    mount() {
      // 服务端或已挂载过：不重复挂载
      if (isServer || mounted)
        return
      mounted = true
      disposed = false
      inEffect(() => {
        // oxlint-disable-next-line unicorn/no-useless-spread -- 挂载中登记的回调由 onMount 立即调用，直接遍历会再调一次
        for (const fn of [...mounts]) fn()
      })
    },

    // 卸载：先立卸载旗作废排队的回调，再逆序运行清理
    unmount() {
      // 没挂载过：不用卸载
      if (!mounted)
        return
      mounted = false
      // 先立旗再跑 cleanup：卸载后队列里没跑的回调一律作废
      disposed = true
      pending.length = 0
      inEffect(() => {
        for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]!()
      })
      cleanups.length = 0
    },

    // 每次提交后调用：撤掉渲染中标记；这一轮渲染之后没有新变化才运行排队的回调
    flushCommitted() {
      rendering = false
      // 刚落定的这一轮渲染是在版本号还是 renderedVersion 时算出来的。
      // 两者不等说明这次提交之后又有 cell 变了，DOM 还欠一轮，
      // 回调留给下一次提交（微任务只做兜底，接不上时用 flushSync 逼出来）
      if (version !== renderedVersion) {
        // 还欠一轮渲染：有排队的回调就排上兜底，等下一次提交再跑；本次不运行
        if (pending.length > 0)
          schedule()
        return
      }
      inEffect(drainAfterCommit)
    },

    // 逐个 tracker 拉取依赖比对，有变化则触发；放在 effect 禁区里，其内部发起的 flush 改走微任务
    runTrackers() {
      // 逐个 tracker 拉取依赖比对，有变化则触发；放在 effect 禁区里，其内部发起的 flush 改走微任务
      inEffect(trackers.run)
    },

    // 重建机器前复位：清空钩子与 tracker、各种旗标，丢弃排队的回调；订阅者与版本号保留
    reset() {
      // 重建机器前复位：清空钩子与 tracker、各种旗标，丢弃排队的回调；订阅者与版本号保留
      mounts = []
      cleanups = []
      trackers.reset()
      mounted = false
      disposed = false
      pending.length = 0
    },
  }
}
