/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供自定义元素的响应式运行时。

import type { Bindable, CellParams, ReactiveRuntime } from '@xihan-ui/core'
import type { ReactiveControllerHost } from '../reactive'
import { createCell, createPullTrackers } from '@xihan-ui/core'

// 把机器的 ReactiveRuntime 契约桥到自定义元素基类的 controller 生命周期。

export interface ElementRuntime extends ReactiveRuntime {
  /** hostConnected 调用，跑排队的 onMount。 */
  mount: () => void
  /** hostDisconnected 调用，逆序跑一次 cleanup。 */
  unmount: () => void
  /** hostUpdate 调用，逐 tracker 比对依赖、变则触发。 */
  runTrackers: () => void
  /**
   * 挂载完成之后，有没有对外报告变化的 cell（带 onChange 的那类，即 default* / 受控值对应的状态）被写过。
   * 挂载途中 entry 动作的写入不算：那是在按初值排初态。
   */
  written: () => boolean
}

/** flush 最多等这么多轮更新；宿主一直自排新一轮时到此为止，回调照跑不吊死。 */
const MAX_FLUSH_ROUNDS = 100

/** 给 Web Components 宿主建运行时：cell 写入时请求宿主更新，mount / unmount 对应控制器的连接与断开，flush 等宿主更新落定后再回调。 */
export function createElementRuntime(host: ReactiveControllerHost): ElementRuntime {
  const mounts: Array<() => void> = []
  const cleanups: Array<() => void> = []
  const trackers = createPullTrackers()
  let mounted = false
  let settled = false
  let written = false

  // 建 cell：写入时记下「挂载完成后是否被写过」，变化时请求宿主更新
  function cell<V>(params: () => CellParams<V>): Bindable<V> {
    return createCell(params, {
      reporting: () => {
        written ||= settled
      },
      changed: () => host.requestUpdate(),
      notify: () => host.requestUpdate(),
    })
  }

  return {
    name: 'wc',
    isServer: false,
    cell,
    track: trackers.track,
    // 排队一个等宿主更新落定后运行的回调
    flush(fn) {
      void (async () => {
        // 先让出一次微任务，等这次转移把宿主的更新排上队，再去读 updateComplete
        await Promise.resolve()
        // updateComplete resolve 成 false 表示更新途中又排了新一轮，DOM 还没落定，接着等下一轮。
        let rounds = 0
        // 更新途中又排了新一轮：接着等，最多等一百轮
        while (!(await host.updateComplete) && rounds < MAX_FLUSH_ROUNDS)
          rounds += 1
        fn()
      })()
    },
    // 登记挂载回调：已挂载就立即运行
    onMount(fn) {
      mounts.push(fn)
      if (mounted)
        fn()
    },
    // 登记卸载清理，卸载时逆序运行
    onCleanup(fn) {
      cleanups.push(fn)
    },
    // 挂载：只挂一次；运行登记的回调后标记「已稳定」，之后的写入才算被写过
    mount() {
      if (mounted)
        return
      mounted = true
      for (const fn of mounts) fn()
      settled = true
    },
    // 卸载：逆序运行清理并清空
    unmount() {
      if (!mounted)
        return
      mounted = false
      for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]!()
      cleanups.length = 0
    },
    runTrackers: trackers.run,
    written: () => written,
  }
}
