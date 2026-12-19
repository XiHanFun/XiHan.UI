/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 挂载 / 退场中 / 已卸载 三态。未定义的转移静默 no-op。
export type PresenceState = 'mounted' | 'exiting' | 'unmounted'
export type PresenceEvent = 'EXIT_CLAIMED' | 'CLOSE_NO_LEASE' | 'ALL_LEASES_DONE' | 'OPEN'

/**
 * Presence 的状态转移：mounted 收到 EXIT_CLAIMED 进 exiting（有租约在播），收到 CLOSE_NO_LEASE 进 unmounted（无需退场）；
 * exiting 收到 ALL_LEASES_DONE 进 unmounted，收到 OPEN 回 mounted（退场中途重开）；unmounted 收到 OPEN 回 mounted。其余事件原地不动。
 */
export function nextPresence(s: PresenceState, e: PresenceEvent): PresenceState {
  // 按当前状态分派
  switch (s) {
    case 'mounted':
      return e === 'EXIT_CLAIMED' ? 'exiting' : e === 'CLOSE_NO_LEASE' ? 'unmounted' : s
    case 'exiting':
      return e === 'ALL_LEASES_DONE' ? 'unmounted' : e === 'OPEN' ? 'mounted' : s
    case 'unmounted':
      return e === 'OPEN' ? 'mounted' : s
  }
}
