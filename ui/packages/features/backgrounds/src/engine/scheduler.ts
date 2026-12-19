/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局帧调度：所有 surface 共用一条 requestAnimationFrame。
// 一张页面上放十几张效果卡时，十几条各自的 rAF 会被浏览器排成十几个回调，
// 合成一条既省调度开销，也保证同一帧里各卡拿到同一个 dt。

export interface Tickable {
  tick: (dt: number) => void
}

const members = new Set<Tickable>()
let frameId = 0
let prev = 0

/** 共享循环的每帧回调：先预约下一帧，算出距上一帧的秒数（首帧按 16ms，最多夹到 50ms，免得切回标签页后一步跳很远），再通知所有成员。 */
function frame(now: number): void {
  frameId = requestAnimationFrame(frame)
  const dt = prev === 0 ? 0.016 : Math.min((now - prev) / 1000, 0.05)
  prev = now
  // 所有画面在同一帧里拿到同一个 dt
  for (const member of members)
    member.tick(dt)
}

/** 启动共享循环；已经在跑、或环境没有 requestAnimationFrame 时不动。 */
function start(): void {
  if (frameId !== 0 || typeof requestAnimationFrame !== 'function')
    return
  prev = 0
  frameId = requestAnimationFrame(frame)
}

/** 停掉共享循环。 */
function stop(): void {
  // 没在跑
  if (frameId === 0)
    return
  cancelAnimationFrame(frameId)
  frameId = 0
}

/** 加入调度，返回退出函数。 */
export function joinScheduler(member: Tickable): () => void {
  members.add(member)
  start()
  return () => {
    members.delete(member)
    // 最后一个成员退出：停掉循环，页面上没有画面时不再空转
    if (members.size === 0)
      stop()
  }
}

/** 当前在调度里的成员数。 */
export function scheduledCount(): number {
  return members.size
}
