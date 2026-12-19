/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 受控 / 非受控桥：各运行时的 cell 共用这一份读写规则，只各自交出「值存在哪儿」与「变了通知谁」。

import type { Bindable, CellParams } from '../types'

/** 非受控值的容器。 */
export interface CellStore<V> {
  get: () => V
  set: (value: V) => void
}

export interface CellHost<V> {
  /** 建非受控值的容器；缺省存在闭包变量里。容器自己会按引用触发响应（如 Vue 的 shallowRef）时，changed 就不必再通知。 */
  store?: (initial: V) => CellStore<V>
  /** 写入了新引用或报告了变化之后调：让宿主排一次更新。 */
  changed?: () => void
  /** 要调宿主的 onChange 之前调；没传 onChange 的 cell 不调。 */
  reporting?: () => void
  /** Bindable.notify：不改值，强制宿主刷新。 */
  notify: () => void
}

/** 缺省存储：只存一个值，没有响应式。 */
function plainStore<V>(initial: V): CellStore<V> {
  let value = initial
  return {
    get: () => value,
    set: (next) => {
      value = next
    },
  }
}

/**
 * 按 CellParams 建一个 Bindable。
 * - 受控判定每次现读：宿主中途开始传 value 就立刻按受控走。
 * - 响应跟引用、报告跟 isEqual：非受控时换了引用就落内部值并通知宿主，盯引用的 track 据此能看到
 *   「内容一样的另一份」（清空时 [] 换成另一份 []，日历区间靠它作废挑到一半的起点）；
 *   按 isEqual 真变了才报 onChange。次序是先落值、再报告、最后通知。
 * - version 按值拉取比对，不数 set 调用次数：受控值不经过 set。
 */
export function createCell<V>(params: () => CellParams<V>, host: CellHost<V>): Bindable<V> {
  const p0 = params()
  const eq = p0.isEqual ?? Object.is
  // 缺省值优先；没写缺省值或缺省为 null 时由受控值起，两样都没有才落缺省值本身。
  // 单写 defaultValue ?? value 会把 defaultValue: null 当成没给，初值落成 undefined
  const initial = (p0.defaultValue ?? (p0.value === undefined ? p0.defaultValue : p0.value)) as V
  const store = (host.store ?? plainStore)(initial)
  let lastSeen = initial
  let version = 0

  const isControlled = (): boolean => params().value !== undefined
  const read = (): V => (isControlled() ? (params().value as V) : store.get())

  // 写入：可传新值或由旧值算新值的函数；先写内部存储，再上报变化，最后通知宿主刷新
  const set = (next: V | ((prev: V) => V)): void => {
    const prev = read()
    const value = typeof next === 'function' ? (next as (p: V) => V)(prev) : next
    const wrote = !isControlled() && !Object.is(store.get(), value)
    // 非受控且值真的变了才写入内部存储（受控时值归宿主，不落内部）
    if (wrote)
      store.set(value)
    const differs = !eq(value, prev)
    const onChange = differs ? params().onChange : undefined
    // 值按 isEqual 判断真的变了，才通知宿主 onChange；先 reporting 标记「这是在上报」再调用
    if (onChange !== undefined) {
      host.reporting?.()
      onChange(value, prev)
    }
    // 内部值被写过，或报告了变化：通知宿主需要刷新
    if (wrote || differs)
      host.changed?.()
  }

  return {
    initial,
    get: read,
    set,
    // 落点按当下 props 重算，不用挂载时冻结的 initial：宿主换了 defaultValue
    // （比如切去编辑另一条记录）就该回到新的那一份
    reset() {
      const next = params().defaultValue
      // 没声明 defaultValue：没有可还原的值，不动
      if (next === undefined)
        return undefined
      set(next)
      return next
    },
    notify: host.notify,
    // 版本号：值（按 isEqual）与上次读到的不同才加一，受控值不经过 set 也能被发现
    version() {
      const cur = read()
      // 与上次读到的不同：记下并升版本
      if (!eq(cur, lastSeen)) {
        lastSeen = cur
        version += 1
      }
      return version
    },
  }
}
