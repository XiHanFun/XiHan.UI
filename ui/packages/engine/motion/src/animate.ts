/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// Web Animations 的薄封装：统一收口减弱动效降级、宿主缺失降级与结束时的结算方式。

import type { EasingName } from './easing'
import { durations } from './durations'
import { easing } from './easing'
import { resolveMotionPreference } from './reduced-motion'

/** 动画的结束方式。被打断也照常结算，调用方不必接 rejection。 */
export type AnimationStatus = 'finished' | 'cancelled'

export interface AnimateOptions {
  /** 时长毫秒，缺省 durations.normal。 */
  duration?: number
  /** 缓动名或任意 CSS 缓动串，缺省 standard。 */
  easing?: EasingName | (string & {})
  /** 起播延迟毫秒。 */
  delay?: number
  /** 播完后的留值方式，缺省 none。 */
  fill?: FillMode
  /** 播放次数，缺省 1。 */
  iterations?: number
  direction?: PlaybackDirection
  composite?: CompositeOperation
}

export interface AnimationHandle {
  /** 结束时结算，值区分播完与被打断。 */
  readonly finished: Promise<AnimationStatus>
  /** 打断并回到未播状态。 */
  cancel: () => void
  /** 直接跳到终点。 */
  finish: () => void
}

const SETTLED: AnimationStatus = 'finished'

/** 非样式属性的关键帧字段。 */
const TIMING_KEYS = new Set(['offset', 'easing', 'composite'])

/** 把缓动选项转成 CSS 缓动串：缺省用标准缓动，命名缓动换成对应的 cubic-bezier，其余当作 CSS 串原样用。 */
function resolveEasingString(value: AnimateOptions['easing']): string {
  if (value === undefined)
    return easing.standard
  return Object.hasOwn(easing, value) ? easing[value as EasingName] : value
}

/** 把关键帧里的样式写到元素上。 */
function applyKeyframe(element: HTMLElement, frame: Keyframe): void {
  // 逐项把关键帧样式写成元素的内联样式
  for (const [key, value] of Object.entries(frame)) {
    // 时序键（offset / easing / composite）不是样式，空值也跳过
    if (TIMING_KEYS.has(key) || value === null || value === undefined)
      continue
    const text = String(value)
    // 以 `--` 开头的是 CSS 自定义属性，名字原样写入；其余把驼峰名转成连字符名
    if (key.startsWith('--'))
      element.style.setProperty(key, text)
    else element.style.setProperty(hyphenate(key), text)
  }
}

/** camelCase 属性名转 CSS 连字符写法；已是连字符写法的原样返回。 */
function hyphenate(key: string): string {
  return key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
}

/** 返回一个已经结算的句柄：`finished` 立即以给定状态完成，取消与结束都是空操作。 */
function settled(status: AnimationStatus): AnimationHandle {
  return {
    finished: Promise.resolve(status),
    cancel: () => {},
    finish: () => {},
  }
}

/**
 * 播一段关键帧动画。
 *
 * 减弱动效偏好为 reduce、或宿主没有 `Element.animate` 时不产生中间帧：
 * 按 fill 决定是否把末帧样式落到元素上，`finished` 立即以 `'finished'` 结算。
 */
export function animate(
  element: HTMLElement,
  keyframes: Keyframe[],
  options: AnimateOptions = {},
): AnimationHandle {
  const fill = options.fill ?? 'none'
  const reduced = resolveMotionPreference(element) === 'reduce'

  // 减弱动效偏好为 reduce，或宿主没有 `Element.animate`：不播中间帧
  if (reduced || typeof element.animate !== 'function') {
    const last = keyframes[keyframes.length - 1]
    // 填充模式是 forwards / both 时才把末帧样式落到元素上，否则动画结束样式本就该撤回
    if (last !== undefined && (fill === 'forwards' || fill === 'both'))
      applyKeyframe(element, last)
    return settled(SETTLED)
  }

  const animation = element.animate(keyframes, {
    duration: options.duration ?? durations.normal,
    easing: resolveEasingString(options.easing),
    delay: options.delay ?? 0,
    iterations: options.iterations ?? 1,
    direction: options.direction ?? 'normal',
    composite: options.composite ?? 'replace',
    fill,
  })

  const finished = animation.finished
    .then<AnimationStatus>(() => 'finished')
    .catch<AnimationStatus>(() => 'cancelled')

  return {
    finished,
    cancel: () => animation.cancel(),
    finish: () => animation.finish(),
  }
}
