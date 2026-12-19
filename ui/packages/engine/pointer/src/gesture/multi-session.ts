/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 多指会话：同时跟住落在同一块区域上的几根指针，任意一根动都回送当前全部触点。
import type { PointerEndReason, PointerVelocity } from '../session/types'
import type { PinchPoint } from './pinch'
import { releaseVelocity, VELOCITY_WINDOW_MS } from '../session/create-session'

export interface MultiPointerSessionOptions {
  /** 会话跟随的文档。给 null（无 DOM 的纯逻辑测试）时会话退化成空操作。 */
  doc: Document | null
  /**
   * 触点变了。`points` 按落下的先后排，同一根指针的位置就地更新。
   * 抬起一根手指也会回送一次——少了那根之后的样子。
   */
  onChange: (points: readonly TrackedPoint[]) => void
  /**
   * 最后一根离开。reason 说的是怎么离开的：抬手是 pointerup，被系统收走是 pointercancel。
   * 两者对调用方常常不是一回事——收走时该退回原样，抬手才是落定。
   * velocity 是最后抬起的那根手指的松手速度（像素每秒），与单指会话同一算法：抬起前 80ms 内
   * 首尾位移除以时间差；停住再抬起、或被系统收走时为零。
   */
  onEnd: (details: { reason: PointerEndReason, velocity: PointerVelocity }) => void
}

export interface TrackedPoint extends PinchPoint {
  pointerId: number
}

export interface MultiPointerSession {
  /** 记下一根新按下的指针。落点由调用方在 pointerdown 里交进来。 */
  add: (point: TrackedPoint) => void
  /** 当前跟着的触点，按落下的先后。 */
  points: () => readonly TrackedPoint[]
  dispose: () => void
}

/**
 * 跟住多根指针。
 *
 * 与单指会话一样把监听挂在文档上：手指划出元素、划出容器都要继续跟。
 * 与它不同的是**按下不由这里接管**——哪几根手指算数由调用方决定（比如只认落在
 * 图片上的那些），调用方在自己的 pointerdown 里调 `add` 把它们交进来。
 */
export function createMultiPointerSession(options: MultiPointerSessionOptions): MultiPointerSession {
  const { doc, onChange, onEnd } = options
  const points: TrackedPoint[] = []
  // 每根指针各自的移动采样：[时间戳, x, y]，只留速度窗口内用得上的那一截
  const samples = new Map<number, Array<[number, number, number]>>()
  // 给这根指针记一次采样，窗口外的旧采样丢掉，供抬起时算松手速度
  const record = (event: PointerEvent): void => {
    let list = samples.get(event.pointerId)
    // 这根指针第一次出现：建采样表
    if (!list) {
      list = []
      samples.set(event.pointerId, list)
    }
    list.push([event.timeStamp, event.clientX, event.clientY])
    // 旧采样超出速度窗口就丢，但至少留两个才算得出速度
    while (list.length > 2 && event.timeStamp - list[0]![0] > VELOCITY_WINDOW_MS)
      list.shift()
  }

  // 没有文档（如服务端渲染）：不挂监听，只维护登记的指针列表
  if (!doc) {
    return {
      add: point => void points.push(point),
      points: () => points,
      dispose: () => void points.splice(0),
    }
  }

  /** 会话作废：dispose 之后一切从此不再受理。 */
  let disposed = false
  /**
   * 本场已收尾。最后一根抬起之后的杂散事件不再回送，但会话本身还活着——
   * 下一次 add 就是新的一场。会话是根级效应建的、整个生命周期只建一次，
   * 把「这一场完了」当成「会话完了」会让第二次拖拽彻底起不来。
   */
  let ended = false

  const indexOf = (pointerId: number): number => points.findIndex(p => p.pointerId === pointerId)

  // 指针移动：更新这根指针的位置并回送全部指针
  const handleMove = (event: PointerEvent): void => {
    // 会话已作废，或本场已收尾：忽略杂散事件
    if (disposed || ended)
      return
    const at = indexOf(event.pointerId)
    // 不是登记过的指针：忽略
    if (at < 0)
      return
    points[at] = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY }
    record(event)
    onChange([...points])
  }

  // 指针抬起或被系统收走：移除这根指针，必要时结束本场
  const finish = (reason: PointerEndReason) => (event: PointerEvent): void => {
    // 会话已作废，或本场已收尾：忽略
    if (disposed || ended)
      return
    const at = indexOf(event.pointerId)
    // 不是登记过的指针：忽略
    if (at < 0)
      return
    points.splice(at, 1)
    let velocity: PointerVelocity = { x: 0, y: 0 }
    // 只有正常抬起才算松手速度，被取消的不算
    if (reason === 'pointerup') {
      record(event)
      velocity = releaseVelocity(samples.get(event.pointerId) ?? [], event.timeStamp)
    }
    samples.delete(event.pointerId)
    // 少了一根之后先回送一次：从双指退回单指时，调用方要拿这一下重新拍起始快照，
    // 否则剩下那根手指会带着上一段的缩放基准继续走，图会跳一下
    onChange([...points])
    // 最后一根也没了：本场结束，回送结束原因与松手速度
    if (points.length === 0) {
      ended = true
      onEnd({ reason, velocity })
    }
  }

  doc.addEventListener('pointermove', handleMove)
  const handleUp = finish('pointerup')
  const handleCancel = finish('pointercancel')
  doc.addEventListener('pointerup', handleUp)
  doc.addEventListener('pointercancel', handleCancel)

  return {
    // 登记一根指针：由调用方在自己的 pointerdown 里调用
    add: (point) => {
      // 会话已作废：不再受理
      if (disposed)
        return
      // 上一场已经收尾、手也都抬干净了：这一下是新的一场
      if (ended && points.length === 0)
        ended = false
      const at = indexOf(point.pointerId)
      // 已登记的指针更新位置，没有就加入
      if (at < 0)
        points.push(point)
      else
        points[at] = point
      // 重新登记意味着重新开始，旧采样清掉
      samples.delete(point.pointerId)
    },
    points: () => [...points],
    // 作废会话：清空状态并撤掉文档上的监听
    dispose: () => {
      disposed = true
      ended = true
      points.splice(0)
      samples.clear()
      doc.removeEventListener('pointermove', handleMove)
      doc.removeEventListener('pointerup', handleUp)
      doc.removeEventListener('pointercancel', handleCancel)
    },
  }
}
