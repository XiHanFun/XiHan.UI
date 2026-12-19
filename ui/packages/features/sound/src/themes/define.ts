/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 主题定义帮助器：恒等函数只做类型收窄，外加几条把常用包络写短的工厂。

import type { EnvelopePoint, OscillatorLayer, SoundSpec, SoundTheme } from '../types'

/** 原样返回主题，只为在声明处得到类型检查与推断。 */
export function defineSoundTheme<T extends SoundTheme>(theme: T): T {
  return theme
}

/** 原样返回配方，只为在声明处得到类型检查。 */
export function defineSoundSpec(spec: SoundSpec): SoundSpec {
  return spec
}

/** 敲击型增益包络：attack 秒起音到 peak，再用 decay 秒指数衰减到无声。 */
export function strike(peak: number, attack: number, decay: number): EnvelopePoint[] {
  return [
    { time: 0, value: 0 },
    { time: attack, value: peak },
    { time: attack + decay, value: 0, curve: 'exp' },
  ]
}

/** 恒定值的单点包络。 */
export function flat(value: number): EnvelopePoint[] {
  return [{ time: 0, value }]
}

/** 两点滑音：duration 秒内从 from 指数滑到 to。 */
export function glide(from: number, to: number, duration: number): EnvelopePoint[] {
  return [
    { time: 0, value: from },
    { time: duration, value: to, curve: 'exp' },
  ]
}

/** 常见的定频敲击声部；只压缩主题声明，不改变公开 SoundSpec 形态。 */
export function strikeTone(
  wave: OscillatorLayer['wave'],
  frequency: number,
  peak: number,
  attack: number,
  decay: number,
  delay?: number,
): OscillatorLayer {
  const layer: OscillatorLayer = {
    kind: 'oscillator',
    wave,
    frequency: flat(frequency),
    gain: strike(peak, attack, decay),
  }
  // 给了延迟才写入，保持字段缺省
  if (delay !== undefined)
    layer.delay = delay
  return layer
}

/** 常见的定频持续声部：attack 秒起音到 peak，保持到 hold 秒，再用 release 秒指数收到无声。 */
export function sustainTone(
  wave: OscillatorLayer['wave'],
  frequency: number,
  peak: number,
  attack: number,
  hold: number,
  release: number,
  delay?: number,
): OscillatorLayer {
  const layer: OscillatorLayer = {
    kind: 'oscillator',
    wave,
    frequency: flat(frequency),
    gain: [
      { time: 0, value: 0 },
      { time: attack, value: peak },
      { time: hold, value: peak },
      { time: hold + release, value: 0, curve: 'exp' },
    ],
  }
  // 给了延迟才写入，保持字段缺省
  if (delay !== undefined)
    layer.delay = delay
  return layer
}
