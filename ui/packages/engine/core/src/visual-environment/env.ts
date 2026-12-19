/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ColorMode, Contrast, Transparency, VisualMotion } from './types'

/** 平台真实提供 media feature 的四个视觉轴。 */
export interface EnvSignals {
  systemMode: () => ColorMode
  systemContrast: () => Contrast
  systemMotion: () => VisualMotion
  systemTransparency: () => Transparency
  subscribe: (fn: () => void) => () => void
}

type MediaQueryListLike = Pick<MediaQueryList, 'matches' | 'addEventListener' | 'removeEventListener'>

const QUERIES = {
  mode: '(prefers-color-scheme: dark)',
  contrast: '(prefers-contrast: more)',
  motion: '(prefers-reduced-motion: reduce)',
  transparency: '(prefers-reduced-transparency: reduce)',
} as const

/** 每个系统轴只在这一处建立并订阅媒体查询。 */
export function createEnvSignals(win: Window | undefined = globalThis.window): EnvSignals {
  const query = (value: string): MediaQueryListLike | null =>
    typeof win?.matchMedia === 'function' ? win.matchMedia(value) : null
  const dark = query(QUERIES.mode)
  const more = query(QUERIES.contrast)
  const reducedMotion = query(QUERIES.motion)
  const reducedTransparency = query(QUERIES.transparency)
  const signals = [dark, more, reducedMotion, reducedTransparency]

  return {
    systemMode: () => (dark?.matches ? 'dark' : 'light'),
    systemContrast: () => (more?.matches ? 'more' : 'default'),
    systemMotion: () => (reducedMotion?.matches ? 'reduce' : 'default'),
    systemTransparency: () => (reducedTransparency?.matches ? 'reduce' : 'default'),
    // 订阅四个系统偏好（深浅色、对比度、减弱动效、减弱透明）的变化，返回取消订阅的函数
    subscribe(fn) {
      // 宿主没有媒体查询时对应项是 null，跳过
      for (const signal of signals)
        signal?.addEventListener('change', fn)
      return () => {
        // 取消时对同样的几项逐个解除监听
        for (const signal of signals)
          signal?.removeEventListener('change', fn)
      }
    },
  }
}

/** SSR 回退：没有平台信号时使用八轴基线，不伪造系统能力。 */
export const SSR_ENV: EnvSignals = {
  systemMode: () => 'light',
  systemContrast: () => 'default',
  systemMotion: () => 'default',
  systemTransparency: () => 'default',
  subscribe: () => () => {},
}
