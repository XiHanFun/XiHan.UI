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

export function createElementRuntime(host: ReactiveControllerHost): ElementRuntime {
  const mounts: Array<() => void> = []
  const cleanups: Array<() => void> = []
  const trackers = createPullTrackers()
  let mounted = false
  let settled = false
  let written = false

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
    flush(fn) {
      void (async () => {
        // 先让出一次微任务，等这次转移把宿主的更新排上队，再去读 updateComplete
        await Promise.resolve()
        // updateComplete resolve 成 false 表示更新途中又排了新一轮，DOM 还没落定，接着等下一轮。
        let rounds = 0
        while (!(await host.updateComplete) && rounds < MAX_FLUSH_ROUNDS)
          rounds += 1
        fn()
      })()
    },
    onMount(fn) {
      mounts.push(fn)
      if (mounted)
        fn()
    },
    onCleanup(fn) {
      cleanups.push(fn)
    },
    mount() {
      if (mounted)
        return
      mounted = true
      for (const fn of mounts) fn()
      settled = true
    },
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
