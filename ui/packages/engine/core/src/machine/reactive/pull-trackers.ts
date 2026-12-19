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

/** 创建「拉取式」追踪器：不依赖响应式推送，由调用方在合适的时机调 run，逐个比对依赖有没有变化再触发回调。 */
export function createPullTrackers(): PullTrackers {
  let trackers: Tracker[] = []
  return {
    // 登记一个追踪：记下依赖的当前值作为比较基线
    track(deps, fn) {
      trackers.push({ deps, fn, last: deps.map(d => d()) })
    },
    // 逐个追踪比对依赖，有变化才触发回调；回调抛错不影响其余追踪，最后统一抛出
    run() {
      let errors: unknown[] | undefined
      // 每个追踪各自处理
      for (const t of trackers) {
        const next = t.deps.map(d => d())
        // 依赖都没变：跳过
        if (!next.some((v, i) => !Object.is(v, t.last[i])))
          continue
        const prev = t.last
        // 跑之前先推进：回调里若又进到 run，不会拿同一次变化再触发一遍
        t.last = next
        // 回调抛错：基线退回去，下次还能再触发；错误先收集
        try {
          t.fn()
        }
        catch (error) {
          t.last = prev
          errors ??= []
          errors.push(error)
        }
      }
      // 全部跑完再抛：一个错误原样抛，多个合并
      if (errors !== undefined)
        throw errors.length === 1 ? errors[0] : new AggregateError(errors, 'tracker 抛错')
    },
    // 清空所有追踪
    reset() {
      trackers = []
    },
  }
}
