/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 播放器：动画层的对外门面。预设解析、入口校验、打断、错开起播、开关与速度收在这里。
// 减弱动效的降级不在这一层——它由 @xihan-ui/motion 的 animate 统一兜住。

import type { AnimationHandle } from '@xihan-ui/motion'
import type {
  MotionPlayer,
  MotionPlayerOptions,
  MotionSpec,
  MotionStatus,
  PlayOptions,
  StaggerFrom,
  StaggerOptions,
} from './types'
import { DIAGNOSTIC_CODES, reportDiagnostic } from '@xihan-ui/core'
import { animate, motionStaggerStep } from '@xihan-ui/motion'
import { motionPresets } from './presets'
import { DEFAULT_DURATION, MAX_DURATION, toKeyframes, validateMotionSpec } from './spec'

/** 时长系数的上限。 */
const MAX_SPEED = 100

/** 校验全局速度系数：缺省 1，必须是 (0, MAX_SPEED] 内的有限数，否则抛 RangeError。 */
function checkSpeed(value: number | undefined): number {
  if (value === undefined)
    return 1
  if (!Number.isFinite(value) || value <= 0 || value > MAX_SPEED)
    throw new RangeError(`[animations] speed 必须是 (0, ${MAX_SPEED}] 之间的有限数，收到 ${String(value)}`)
  return value
}

/** 校验错开间隔：缺省取动效体系的标准间隔，必须是 0 到 MAX_DURATION 的有限数，否则抛 RangeError。 */
function checkStagger(value: number | undefined): number {
  if (value === undefined)
    return motionStaggerStep
  if (!Number.isFinite(value) || value < 0 || value > MAX_DURATION)
    throw new RangeError(`[animations] stagger 必须是 0 到 ${MAX_DURATION} 之间的有限数，收到 ${String(value)}`)
  return value
}

/** 目标在起播顺序里排第几。 */
function orderIndex(index: number, total: number, from: StaggerFrom): number {
  // 从末位开始起播：序号倒过来
  if (from === 'last')
    return total - 1 - index
  // 从中心向两侧扩散：离中心越远起播越晚
  if (from === 'center')
    return Math.round(Math.abs(index - (total - 1) / 2))
  return index
}

/** 建一个动画播放器：按预设名或配方播放，记录每个元素上正在跑的那一段，支持总开关、取消与批量错开起播。 */
export function createMotionPlayer(options: MotionPlayerOptions = {}): MotionPlayer {
  let presets: Record<string, MotionSpec> = options.presets ?? motionPresets
  let enabled = options.enabled ?? true
  const speed = checkSpeed(options.speed)

  const running = new Map<HTMLElement, AnimationHandle>()

  // 把预设名或配方解析成配方；名字不在预设表里就发一条警告并返回 null
  const resolve = (effect: string | MotionSpec): MotionSpec | null => {
    // 传进来的已经是配方对象，不用查表
    if (typeof effect !== 'string')
      return effect
    const found = presets[effect]
    // 预设表里没有这个名字：警告后交给调用方当作“没东西可播”
    if (found === undefined) {
      reportDiagnostic({
        code: DIAGNOSTIC_CODES.warn,
        level: 'warn',
        message: `[animations] 预设表里没有「${effect}」这段动画`,
      })
      return null
    }
    return found
  }

  // 取消动画：给了目标只取消它，不给就取消全部正在播的
  const cancel = (target?: HTMLElement): void => {
    if (target !== undefined) {
      running.get(target)?.cancel()
      running.delete(target)
      return
    }
    for (const handle of running.values()) handle.cancel()
    running.clear()
  }

  /**
   * 配方与本次选项、全局时长系数合成实际要播的那一段，并在入口校验：
   * 不合法（含闪烁超限）时同步抛错，不交给宿主。开关关着也照样校验，配方的错不随开关藏起来。
   */
  const play = (
    target: HTMLElement,
    effect: string | MotionSpec,
    playOptions: PlayOptions = {},
  ): Promise<MotionStatus> => {
    const spec = resolve(effect)
    // 预设名查不到（上面已经警告）：当作已播完，调用方不必特殊处理
    if (spec === null)
      return Promise.resolve('finished')
    const timed: MotionSpec = {
      ...spec,
      duration: (playOptions.duration ?? spec.duration ?? DEFAULT_DURATION) * speed,
      easing: playOptions.easing ?? spec.easing,
      delay: playOptions.delay ?? spec.delay,
      fill: playOptions.fill ?? spec.fill,
      iterations: playOptions.iterations ?? spec.iterations,
      direction: playOptions.direction ?? spec.direction,
    }
    validateMotionSpec(timed)
    // 总开关关着：校验照做，但不播，直接按播完返回
    if (!enabled)
      return Promise.resolve('finished')

    // 同一元素上的上一段先撤掉：两段一起写同一批属性，后一段会从被改过的中间态起步
    cancel(target)

    const handle = animate(target, toKeyframes(timed, target), {
      duration: timed.duration,
      easing: timed.easing,
      delay: timed.delay,
      fill: timed.fill,
      iterations: timed.iterations,
      direction: timed.direction,
    })
    running.set(target, handle)

    return handle.finished.then((status) => {
      // 播完期间可能已被新的一段顶替，只清掉还是自己那一条
      if (running.get(target) === handle)
        running.delete(target)
      return status
    })
  }

  // 对一组目标错开起播：每个目标的延迟 = 基础延迟 + 起播序号 × 间隔；只要有一个被取消，整体结果就是 cancelled
  const playAll = (
    targets: Iterable<HTMLElement>,
    effect: string | MotionSpec,
    staggerOptions: StaggerOptions = {},
  ): Promise<MotionStatus> => {
    const gap = checkStagger(staggerOptions.stagger)
    const list = [...targets]
    // 没有目标：无事可做，按播完返回
    if (list.length === 0)
      return Promise.resolve('finished')

    const from = staggerOptions.from ?? 'first'
    const base = staggerOptions.delay ?? 0

    const runs = list.map((target, index) => play(target, effect, {
      ...staggerOptions,
      delay: base + orderIndex(index, list.length, from) * gap,
    }))
    return Promise.all(runs).then(results => (results.includes('cancelled') ? 'cancelled' : 'finished'))
  }

  return {
    play,
    playAll,
    cancel,
    // 切换总开关；关掉时立刻取消所有正在播的
    setEnabled: (next: boolean) => {
      enabled = next
      if (!next)
        cancel()
    },
    isEnabled: () => enabled,
    setPresets: (next: Record<string, MotionSpec>) => {
      presets = next
    },
  }
}
