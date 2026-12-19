/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Disposable } from '../../kernel'
import type { PresenceEvent, PresenceState } from './presence-machine'
import { nextPresence } from './presence-machine'

export interface ExitLease {
  /** 退场已完成，归还租约。幂等。 */
  done: () => void
  /** 退场被打断（又被重新打开），归还租约且不卸载。幂等。 */
  cancel: () => void
  readonly settled: boolean
}

export interface PresenceHandle extends Disposable {
  /** 逻辑状态：是否应该开着。 */
  readonly open: boolean
  /** 渲染状态：宿主此刻是否应保留 DOM。 */
  readonly rendered: boolean
  /** 直接绑到 DOM 的 data-state 值。 */
  readonly state: 'open' | 'closed'
  /** 申领一张退出租约；只在 open === false 时有意义。 */
  claimExit: (reason: string) => ExitLease
  /** 退场彻底完成（所有租约归还）时回调。 */
  onExitComplete: (fn: () => void) => Cleanup
  /** 退场开始前（同步）调用；动画探测器在此申领租约。 */
  onBeforeExit: (fn: () => void) => Cleanup
  /** 退场中途被重新打开时（同步、在租约结清之前）调用；动画探测器在此把进场的起点接到退场的当前值上。 */
  onReenter: (fn: () => void) => Cleanup
  /** 适配器在 open 变化、且 data-state 已提交到 DOM 之后调用。 */
  update: (open: boolean) => void
}

export interface PresenceOptions {
  open: boolean
  onRenderedChange: (rendered: boolean) => void
}

/**
 * 创建 Presence：管理「关闭后是否继续渲染」。关闭时给动画探测器一个同步窗口申领退出租约（claimExit）：
 * 没人申领就立刻卸载，有租约则等全部归还才卸载；退场中途重新打开则结清租约、回到挂载状态。
 * rendered 表示是否还应渲染，state 是对外的 open / closed。
 */
export function createPresence(o: PresenceOptions): PresenceHandle {
  const { onRenderedChange } = o
  let state: PresenceState = o.open ? 'mounted' : 'unmounted'
  let open = o.open
  let disposed = false

  interface LeaseEntry {
    settle: (event?: PresenceEvent) => void
  }
  const leases = new Set<LeaseEntry>()
  const exitCompleteFns = new Set<() => void>()
  const beforeExitFns = new Set<() => void>()
  const reenterFns = new Set<() => void>()

  // 按状态机推进；状态变了才通知渲染变化
  function transition(e: PresenceEvent): void {
    const prev = state
    state = nextPresence(state, e)
    // 状态没变：不通知
    if (state === prev)
      return
    onRenderedChange(state !== 'unmounted')
    // 进入卸载态：触发退场完成回调
    if (state === 'unmounted') {
      for (const fn of exitCompleteFns) fn()
    }
  }

  // 减弱动效下退场关键帧只剩淡变，租约照样等它播完
  /** 申领一份退出租约：有租约期间保持渲染；done 表示这一份播完，cancel 表示被打断（只归还、不推进状态）。 */
  function claimExit(_reason: string): ExitLease {
    transition('EXIT_CLAIMED')
    let settled = false
    const entry: LeaseEntry = {
      // event 存在则在最后一张租约归还时触发转移；缺省（打断）只归还不卸载
      settle(event) {
        // 已结清：不重复
        if (settled)
          return
        settled = true
        leases.delete(entry)
        // done 带事件且这是最后一份租约：才推进到卸载
        if (event && leases.size === 0)
          transition(event)
      },
    }
    leases.add(entry)

    return {
      // 是否已结清
      get settled() {
        return settled
      },
      done: () => entry.settle('ALL_LEASES_DONE'),
      cancel: () => entry.settle(),
    }
  }

  /** 开合变化：打开时结清所有租约并回到挂载，关闭时先让探测器申领租约，没有租约就直接卸载。 */
  function update(nextOpen: boolean): void {
    // 已销毁，或开合没变：忽略
    if (disposed || nextOpen === open)
      return
    open = nextOpen
    // 打开：先结清旧租约，再回到挂载状态
    if (open) {
      // 退场中途重开（还有租约在播）：先通知 reenter，让退场透明度接给进场
      if (leases.size > 0) {
        for (const fn of reenterFns) fn()
      }
      for (const l of leases) l.settle()
      leases.clear()
      transition('OPEN')
      return
    }
    // 关闭：给动画探测器一个同步窗口去申领租约
    for (const fn of beforeExitFns) fn()
    if (leases.size === 0)
      transition('CLOSE_NO_LEASE')
  }

  return {
    // 当前是否打开
    get open() {
      return open
    },
    // 是否仍要渲染（未卸载）
    get rendered() {
      return state !== 'unmounted'
    },
    // 对外状态：open 或 closed
    get state() {
      return open ? 'open' : 'closed'
    },
    claimExit,
    // 注册退场完成回调，返回注销函数
    onExitComplete(fn) {
      exitCompleteFns.add(fn)
      return () => void exitCompleteFns.delete(fn)
    },
    // 注册关闭前回调（动画探测器在这里申领租约），返回注销函数
    onBeforeExit(fn) {
      beforeExitFns.add(fn)
      return () => void beforeExitFns.delete(fn)
    },
    // 注册退场中途重开的回调，返回注销函数
    onReenter(fn) {
      reenterFns.add(fn)
      return () => void reenterFns.delete(fn)
    },
    update,
    // 销毁：结清所有租约，清空全部回调
    dispose() {
      // 已销毁：不重复
      if (disposed)
        return
      disposed = true
      // 销毁：结清所有租约，清空全部回调
      for (const l of leases) l.settle()
      leases.clear()
      exitCompleteFns.clear()
      beforeExitFns.clear()
      reenterFns.clear()
    },
  }
}
