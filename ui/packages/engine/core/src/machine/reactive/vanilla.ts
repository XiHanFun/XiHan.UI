/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 内置参考运行时：同步 dirty 循环的微 signal，叠加受控语义。
// set → 通知局部订阅者 → flushGlobal 全局同步冲刷，直到没有新的脏标记。
import type { Bindable, CellParams, MachineSchema, ReactiveRuntime, Service } from '../types'
import { createCell } from './cell'

export interface Signal<V> {
  get: () => V
  set: (next: V | ((prev: V) => V)) => void
  subscribe: (fn: () => void) => VoidFunction
  version: () => number
}

export interface VanillaRuntime extends ReactiveRuntime {
  /** 裸 signal 工厂：测试服务用它承载 props（写它才触发 track）。 */
  signal: <V>(initial: V) => Signal<V>
  /** 手动启停：驱动 onMount/onCleanup 钩子。 */
  start: () => void
  stop: () => void
  /** 订阅面：任一 cell 变化都通知（Web Components 整体重渲用）。 */
  subscribe: (fn: () => void) => VoidFunction
}

/** 创建不依赖框架的响应式运行时：信号、单元格（cell）、依赖追踪与挂载生命周期，供没有框架的宿主与测试使用。 */
export function createVanillaRuntime(opts: { isServer?: boolean } = {}): VanillaRuntime {
  const isServer = opts.isServer ?? false
  const mountHooks: Array<() => void> = []
  const cleanupHooks: Array<() => void> = []
  const globalSubs = new Set<() => void>()
  let notifying = false
  let dirty = false

  // 冲刷全局订阅者：通知期间又有变化就记下，等这一轮结束后再来一轮，直到稳定
  function flushGlobal(): void {
    // 已在通知中：只记下「还要再来一轮」
    if (notifying) {
      dirty = true
      return
    }
    notifying = true
    // 反复通知直到没有新的变化
    try {
      do {
        dirty = false
        // 逐个全局订阅者检查
        for (const fn of globalSubs) fn()
      } while (dirty)
    }
    finally {
      notifying = false
    }
  }

  // 信号：值、版本号与订阅者；值真的变了才通知
  function signal<V>(initial: V): Signal<V> {
    let value = initial
    let ver = 0
    const subs = new Set<() => void>()
    return {
      get: () => value,
      // 写入：可以传新值或「由旧值算新值」的函数
      set(next) {
        const v = typeof next === 'function' ? (next as (p: V) => V)(value) : next
        // 新旧值相同：不通知
        if (Object.is(v, value))
          return
        value = v
        ver += 1
        // 先通知本信号的订阅者，再冲刷全局订阅者
        for (const fn of subs) fn()
        flushGlobal()
      },
      // 订阅信号变化，返回取消订阅函数
      subscribe(fn) {
        subs.add(fn)
        return () => void subs.delete(fn)
      },
      version: () => ver,
    }
  }

  // 单元格：存储用信号承载，信号写入时自己会冲刷全局订阅
  function cell<V>(params: () => CellParams<V>): Bindable<V> {
    // signal 写入时自己冲刷全局订阅，真变之后不必再通知
    return createCell(params, {
      store: (initial) => {
        const inner = signal<V>(initial)
        return { get: inner.get, set: value => inner.set(() => value) }
      },
      notify: () => flushGlobal(),
    })
  }

  return {
    name: 'vanilla',
    isServer,
    cell,
    signal,
    // 依赖追踪：登记到全局订阅，每次全局冲刷时比对依赖，有变化才触发回调
    track(deps, fn) {
      let last = deps.map(d => d())
      // 比对依赖；与上次不同才更新基线并触发回调
      const check = (): void => {
        const next = deps.map(d => d())
        if (next.some((v, i) => !Object.is(v, last[i]))) {
          last = next
          fn()
        }
      }
      globalSubs.add(check)
    },
    // 异步冲刷：放到微任务里执行
    flush(fn) {
      queueMicrotask(fn)
    },
    // 挂载钩子：服务端不挂载
    onMount(fn) {
      // 服务端不登记挂载钩子
      if (!isServer)
        mountHooks.push(fn)
    },
    // 登记清理钩子
    onCleanup(fn) {
      cleanupHooks.push(fn)
    },
    // 启动：依次执行挂载钩子；服务端什么都不做
    start() {
      // 服务端渲染不启动
      if (isServer)
        return
      // 依次执行挂载钩子
      for (const fn of mountHooks) fn()
    },
    // 停止：依次执行清理钩子
    stop() {
      for (const fn of cleanupHooks) fn()
    },
    // 订阅全局变化，返回取消订阅函数
    subscribe(fn) {
      globalSubs.add(fn)
      return () => void globalSubs.delete(fn)
    },
  }
}

/** 把一台 service + vanilla runtime 包成 subscribe/start/stop/getState 形状（Web Components 用）。 */
export function createSignalScope<T extends MachineSchema>(
  service: Service<T>,
  runtime: VanillaRuntime,
): { subscribe: (fn: () => void) => VoidFunction, start: () => void, stop: () => void, getState: () => T['state'] } {
  return {
    subscribe: runtime.subscribe,
    start: runtime.start,
    stop: runtime.stop,
    getState: () => service.state.get(),
  }
}
