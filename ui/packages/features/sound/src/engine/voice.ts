/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 发声：把一份钳制过的配方调度成一次真实发声。
// 每层建「源 → 滤波 → 层增益」链，汇入本次发声的总增益，再分干/湿两路送出；
// 全部时间点在启动前一次性排好，最后结束的源负责把整条链拆掉。

import type { EnvelopePoint, SoundSpec } from '../types'
import type { SoundContext } from './context'
import { EPSILON } from '../spec'
import { getNoiseBuffer } from './noise'

/** 一次发声的句柄。stop 立即压掉声音并释放节点；还没到起点的，到点也不再出声。 */
export interface Voice {
  stop: () => void
  /** 这次发声在音频时钟上结束的时刻（秒）。 */
  end: number
}

/** 收尾余量（秒）：最后一个包络点之后留给曲线走完的时间。 */
const RELEASE_PAD = 0.06
/** 打断时的淡出时长（秒）。 */
const STOP_FADE = 0.02

/** 与指数段相邻的 0 值换成 EPSILON——指数 ramp 的两端都不许是 0。 */
function effective(point: EnvelopePoint, next: EnvelopePoint | undefined): number {
  // 值大于 0 直接用
  if (point.value > 0)
    return point.value
  return (point.curve === 'exp' || next?.curve === 'exp') ? EPSILON : point.value
}

/** 把包络排到参数上：首点定初值并锚定时间轴，后续按曲线逐点 ramp。 */
function scheduleEnvelope(param: AudioParam, points: EnvelopePoint[], base: number): void {
  const first = points[0]
  // 没有包络点：不排
  if (!first)
    return
  const firstValue = effective(first, points[1])
  param.value = firstValue
  param.setValueAtTime(firstValue, base + first.time)
  // 后续各点按曲线接在前一点之后
  for (let i = 1; i < points.length; i++) {
    const point = points[i]
    // 取不到点：跳过
    if (!point)
      continue
    const value = effective(point, points[i + 1])
    // 指数段：值不许是 0，钳到 EPSILON；其余按线性段
    if (point.curve === 'exp')
      param.exponentialRampToValueAtTime(Math.max(value, EPSILON), base + point.time)
    else
      param.linearRampToValueAtTime(value, base + point.time)
  }
}

/**
 * 发声一次
 * @param sound 音频上下文与主链
 * @param spec 钳制过的配方
 * @param volume 本次的音量系数
 * @param at 起点（音频时钟，秒），省略即立刻；早于此刻的按此刻算
 */
export function playSpec(sound: SoundContext, spec: SoundSpec, volume: number, at?: number): Voice {
  const { ctx, master, reverb } = sound
  const start = Math.max(ctx.currentTime + 0.003, at ?? 0)
  const nodes: AudioNode[] = []
  const sources: Array<{ source: OscillatorNode | AudioBufferSourceNode, end: number }> = []

  // 整次发声共用的增益，所有层汇到这里再进主链
  const voiceGain = ctx.createGain()
  voiceGain.gain.value = (spec.gain ?? 1) * volume
  voiceGain.connect(master)
  nodes.push(voiceGain)

  const space = spec.space ?? 0
  // 配方带混响量才接一条发送支路到混响
  if (space > 0) {
    const send = ctx.createGain()
    send.gain.value = space
    voiceGain.connect(send)
    send.connect(reverb)
    nodes.push(send)
  }

  // 每一层建一个源，接上滤波与层增益，汇进整次发声的增益
  for (const layer of spec.layers) {
    const base = start + (layer.delay ?? 0)

    let source: OscillatorNode | AudioBufferSourceNode
    // 振荡器层：频率按包络变化；否则是噪声层，循环播放噪声缓冲
    if (layer.kind === 'oscillator') {
      const osc = ctx.createOscillator()
      osc.type = layer.wave
      scheduleEnvelope(osc.frequency, layer.frequency, base)
      source = osc
    }
    else {
      const node = ctx.createBufferSource()
      node.buffer = getNoiseBuffer(ctx, layer.color ?? 'white')
      node.loop = true
      source = node
    }
    nodes.push(source)

    let head: AudioNode = source
    // 这一层带滤波器就串进去
    if (layer.filter) {
      const filter = ctx.createBiquadFilter()
      filter.type = layer.filter.type
      // 滤波频率可以是固定值，也可以是包络
      if (typeof layer.filter.frequency === 'number')
        filter.frequency.value = layer.filter.frequency
      else
        scheduleEnvelope(filter.frequency, layer.filter.frequency, base)
      // 品质因数有值才设
      if (layer.filter.q !== undefined)
        filter.Q.value = layer.filter.q
      // 滤波增益有值才设
      if (layer.filter.gain !== undefined)
        filter.gain.value = layer.filter.gain
      head.connect(filter)
      head = filter
      nodes.push(filter)
    }

    const layerGain = ctx.createGain()
    scheduleEnvelope(layerGain.gain, layer.gain, base)
    head.connect(layerGain)
    layerGain.connect(voiceGain)
    nodes.push(layerGain)

    const last = layer.gain[layer.gain.length - 1]
    const tail = base + (last ? last.time : 0)
    const end = tail + RELEASE_PAD
    // 包络没有收到无声就自己收：源在非零增益上被切断会响一声咔哒
    if (last && last.value > EPSILON)
      layerGain.gain.linearRampToValueAtTime(0, end)
    source.start(base)
    source.stop(end)
    sources.push({ source, end })
  }

  // 最后结束的源负责拆链；零层配方没有源，当场拆
  let janitor: OscillatorNode | AudioBufferSourceNode | undefined
  let janitorEnd = -1
  // 找出最晚结束的源
  for (const { source, end } of sources) {
    // 比目前最晚的还晚
    if (end > janitorEnd) {
      janitor = source
      janitorEnd = end
    }
  }
  // 断开本次发声建的所有节点，释放资源
  const teardown = (): void => {
    for (const node of nodes)
      node.disconnect()
  }
  // 有源时等最晚结束的那个播完再拆链；没有源（零层配方）当场拆
  if (janitor)
    janitor.onended = teardown
  else
    teardown()

  let stopped = false
  return {
    end: janitor ? janitorEnd : start,
    // 提前打断这次发声；多次调用只生效第一次
    stop: () => {
      // 已经打断过
      if (stopped)
        return
      stopped = true
      // 零层配方没有源，直接拆
      if (!janitor) {
        teardown()
        return
      }
      // 打断也要有个坡：直接把增益推到 0 再切断同样是咔哒
      const now = ctx.currentTime
      const cut = now + STOP_FADE
      voiceGain.gain.cancelScheduledValues(now)
      voiceGain.gain.setTargetAtTime(0, now, STOP_FADE / 3)
      for (const { source } of sources) {
        // 已排定结束时间的源允许再次 stop，以最后一次为准
        source.stop(cut)
      }
      // 拆链仍由 onended 触发，此刻断开会把这段淡出也切掉
    },
  }
}
