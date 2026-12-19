/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 播放器：声音层的对外门面。开关、音量、主题、同名节流与自动播放策略收在这里。
// 上下文被浏览器挂起时最多保留最近一次待发声——恢复后只补那一声，
// 绝不把积压的提示音一口气倒出来。循环播放另走一条：每一遍在音频时钟上提前排好，
// 计时器只负责往后续排，被后台页签放慢也不断档。

import type { SoundContext } from './engine/context'
import type { Voice } from './engine/voice'
import type { PlayOptions, SoundLoop, SoundPlayer, SoundPlayerOptions, SoundSpec, SoundTheme } from './types'
import { DIAGNOSTIC_WARN, reportDiagnostic } from '@xihan-ui/core'
import { createSoundContext, isAudioSupported } from './engine/context'
import { playSpec } from './engine/voice'
import { clampSpec, specPeriod } from './spec'
import { defaultSoundTheme } from './themes/default'

/** 钳到 0 到 1，非有限数按 0。 */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
}

/** 待发声的保质期（毫秒）：上下文恢复得比这更晚，那一声已经对不上任何事件。 */
const PENDING_MAX_AGE = 3000
/** 音量过渡时间常数（秒）：瞬时赋值会在正在响的声音上留下台阶。 */
const VOLUME_RAMP = 0.02
/** 循环在音频时钟上提前排好的时长（秒）：盖过后台页签里计时器一秒一次的节流。 */
const LOOP_AHEAD = 2.5
/** 循环续排的间隔（毫秒）。 */
const LOOP_TICK = 250

/** 正在进行的一段循环。 */
interface LoopRun {
  stop: () => void
}

/** 创建播放器：懒建音频上下文，支持开关、音量、主题、同名节流与循环；环境不支持发声时各方法静默无效。 */
export function createSoundPlayer(options: SoundPlayerOptions = {}): SoundPlayer {
  let theme: SoundTheme = options.theme ?? defaultSoundTheme
  let volume = clamp01(options.volume ?? 0.5)
  let enabled = options.enabled ?? true
  const throttle = Number.isFinite(options.throttle) ? Math.max(0, options.throttle!) : 50

  let sound: SoundContext | null = null
  let pending: Voice | null = null
  let pendingAt = 0
  const lastPlayed = new Map<string, number>()
  const loops = new Set<LoopRun>()

  /** 丢掉待发声：关开关、过期、被新的一声顶掉都走它。 */
  const dropPending = (): void => {
    pending?.stop()
    pending = null
  }

  // 取可用的音频上下文，没有就懒建；环境不支持或创建失败返回 null
  const ensureContext = (): SoundContext | null => {
    // 已有且没关闭：直接用
    if (sound && sound.ctx.state !== 'closed')
      return sound
    // 环境不支持 Web Audio
    if (!isAudioSupported())
      return null
    let created: SoundContext
    // 创建可能失败
    try {
      created = createSoundContext(volume)
    }
    catch {
      // 上下文可能因浏览器的数量上限或权限策略创建失败——没有声音不该变成异常
      return null
    }
    created.ctx.addEventListener('statechange', () => {
      // 不是当前上下文，或还没恢复到运行态：不处理
      if (sound?.ctx !== created.ctx || created.ctx.state !== 'running')
        return
      // 恢复得太晚，那一声已经对不上任何事件；关掉开关的也一并丢掉
      // 恢复时待发的那一声已过期或开关已关：停掉丢弃；否则它已排好，只是忘掉引用
      if (!enabled || Date.now() - pendingAt > PENDING_MAX_AGE)
        dropPending()
      else
        pending = null
    })
    sound = created
    return sound
  }

  /** 语义名查主题，配方对象原样返回；主题里没有的名字出一条诊断。 */
  const resolve = (input: string | SoundSpec): SoundSpec | null => {
    // 传名字：查主题
    if (typeof input === 'string') {
      const found = theme[input]
      // 主题里没有这个名字：出诊断并不发声
      if (!found) {
        reportDiagnostic({
          code: DIAGNOSTIC_WARN,
          level: 'warn',
          message: `[sound] 主题里没有「${input}」这个声音`,
        })
        return null
      }
      return found
    }
    return input && typeof input === 'object' ? input : null
  }

  // 播一次：关闭时不发；字符串名字同名节流；上下文挂起时只保留最近一声待发
  const play = (input: string | SoundSpec, playOptions?: PlayOptions): void => {
    // 总开关关着：不发声
    if (!enabled)
      return
    const spec = resolve(input)
    // 解析不出配方：不发声
    if (!spec)
      return
    // 只有按名字播放才节流，直接传配方不节流
    if (typeof input === 'string') {
      const now = Date.now()
      const last = lastPlayed.get(input)
      // 距上次同名播放不足节流间隔：丢掉
      if (last !== undefined && now - last < throttle)
        return
      lastPlayed.set(input, now)
    }
    const target = ensureContext()
    // 上下文建不出来：不发声
    if (!target)
      return
    const clamped = clampSpec(spec)
    const level = clamp01(playOptions?.volume ?? 1)
    // 上下文已运行：立刻发
    if (target.ctx.state === 'running') {
      playSpec(target, clamped, level)
      return
    }
    // 挂起态：尝试恢复；只保留最近一声待发，旧的直接压掉
    void target.ctx.resume().catch(() => undefined)
    dropPending()
    pending = playSpec(target, clamped, level)
    pendingAt = Date.now()
  }

  // 循环播放：按周期滚动排程，返回停止句柄
  const loop = (input: string | SoundSpec, playOptions?: PlayOptions): SoundLoop => {
    const spec = enabled ? resolve(input) : null
    // 总开关关着或配方解析不出：返回一个什么都不做的句柄
    if (!spec)
      return { stop: () => undefined }
    const clamped = clampSpec(spec)
    const period = specPeriod(clamped)
    const level = clamp01(playOptions?.volume ?? 1)
    let voices: Voice[] = []
    /** 下一遍的起点（音频时钟）；-1 即还没开始，或挂起过要从头响。 */
    let next = -1
    let timer: ReturnType<typeof setTimeout> | null = null
    let waiting = false

    const run: LoopRun = {
      // 停止这段循环：只生效一次，清计时器并打断已排的声音
      stop: () => {
        // 已经停过
        if (!loops.delete(run))
          return
        // 有计时器就清掉
        if (timer !== null)
          clearTimeout(timer)
        timer = null
        // 打断所有还没响完的声音
        for (const voice of voices)
          voice.stop()
        voices = []
      },
    }

    // 每个 LOOP_TICK 滚动排程一次：把提前量 LOOP_AHEAD 内的各遍排好
    const tick = (): void => {
      timer = null
      const target = ensureContext()
      if (!target) {
        // 没有声音可出：这段循环就此结束，不留空转的计时器
        run.stop()
        return
      }
      const { ctx } = target
      if (ctx.state !== 'running') {
        // 挂起期间不排：等恢复了从头响，而不是把错过的那几遍补出来
        if (!waiting)
          void ctx.resume().catch(() => undefined)
        waiting = true
        next = -1
      }
      else {
        waiting = false
        const now = ctx.currentTime
        voices = voices.filter(voice => voice.end > now)
        // 计时器被拖得比提前量还久，排好的已经响完：从此刻接着响
        if (next < now)
          next = now
        while (next < now + LOOP_AHEAD) {
          voices.push(playSpec(target, clamped, level, next))
          next += period
        }
      }
      timer = setTimeout(tick, LOOP_TICK)
    }

    loops.add(run)
    tick()
    return { stop: run.stop }
  }

  // 停掉所有循环
  const stopLoops = (): void => {
    // 复制一份再遍历，stop 会改动集合
    for (const run of [...loops])
      run.stop()
  }

  // 在用户手势里调用，解开浏览器对自动播放的限制
  const unlock = (): void => {
    // 总开关关着：不动
    if (!enabled)
      return
    const target = ensureContext()
    // 上下文存在但没在运行：请求恢复
    if (target && target.ctx.state !== 'running')
      void target.ctx.resume().catch(() => undefined)
  }

  return {
    play,
    loop,
    unlock,
    // 开关：关掉时同时丢弃待发声音并停掉所有循环
    setEnabled: (next: boolean) => {
      enabled = next
      // 关闭
      if (!next) {
        dropPending()
        stopLoops()
      }
    },
    isEnabled: () => enabled,
    // 设音量：已建上下文就让主增益平滑过渡到新音量，避免咔哒
    setVolume: (next: number) => {
      volume = clamp01(next)
      // 上下文还活着才调主增益；没建时下次创建会用新音量
      if (sound && sound.ctx.state !== 'closed') {
        const { gain } = sound.master
        const now = sound.ctx.currentTime
        gain.cancelScheduledValues(now)
        gain.setTargetAtTime(volume, now, VOLUME_RAMP)
      }
    },
    setTheme: (next: SoundTheme) => {
      theme = next
    },
    // 销毁：丢待发、停循环、清节流记录、关闭上下文
    dispose: () => {
      dropPending()
      stopLoops()
      lastPlayed.clear()
      // 有上下文才需要关
      if (sound) {
        void sound.ctx.close().catch(() => undefined)
        sound = null
      }
    },
  }
}
