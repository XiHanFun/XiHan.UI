/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 拉式 track：宿主每轮更新后逐项比对依赖，变了才触发。React 与自定义元素的运行时共用这一份。

import type { Dep } from '../types'

export interface PullTrackers {
  /** 登记一组依赖与回调；登记时先记下依赖的当前值，之后只在值变了时触发。 */
  track: (deps: Dep[], fn: () => void) => void
  /**
   * 逐项拉取依赖、按 Object.is 比对，变了就触发。
   * 回调抛错时这次变化回滚成未消费，留给下一轮补跑；错误攒到余下各项跑完再抛，只有一个就原样抛。
   */
  run: () => void
  /** 清空登记，供重建状态机前复位。 */
  reset: () => void
}

interface Tracker {
  deps: Dep[]
  fn: () => void
  last: unknown[]
}

export function createPullTrackers(): PullTrackers {
  let trackers: Tracker[] = []
  return {
    track(deps, fn) {
      trackers.push({ deps, fn, last: deps.map(d => d()) })
    },
    run() {
      let errors: unknown[] | undefined
      for (const t of trackers) {
        const next = t.deps.map(d => d())
        if (!next.some((v, i) => !Object.is(v, t.last[i])))
          continue
        const prev = t.last
        // 跑之前先推进：回调里若又进到 run，不会拿同一次变化再触发一遍
        t.last = next
        try {
          t.fn()
        }
        catch (error) {
          t.last = prev
          errors ??= []
          errors.push(error)
        }
      }
      if (errors !== undefined)
        throw errors.length === 1 ? errors[0] : new AggregateError(errors, 'tracker 抛错')
    },
    reset() {
      trackers = []
    },
  }
}
