/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 自绘滚动条常驻在场的判定，以及两条轴是否互相让出交叉口。三端的滚动面宿主共用这一份。

import type { Service } from '@xihan-ui/core'
import type { ScrollbarSchema } from './scrollbar.types'
import { isOverflowing } from './scrollbar.geometry'
import { SCROLLBAR_DEFAULT_REVEAL_MODE } from './scrollbar.machine'

/** 判在场时读的那两项作者 props。 */
export type ScrollbarStandingProps = Pick<ScrollbarSchema['props'], 'revealMode' | 'forceVisible'>

/**
 * 该轴的滚动条当前常驻在场：没有交给原生滚动，并且要么常显、要么内容确实溢出。
 *
 * 判据不经 connect：connect 里就要读 gutter，gutter 又由这里推出，读回来会绕成环，
 * 所以直接读作者给的 props 与状态机量到的尺寸。
 */
export function scrollbarStanding(service: Service<ScrollbarSchema>, given?: ScrollbarStandingProps): boolean {
  const native = service.context.get('coarse') && !given?.forceVisible
  const revealMode = given?.revealMode ?? SCROLLBAR_DEFAULT_REVEAL_MODE
  return !native && (revealMode === 'always' || isOverflowing(service.context.get('metrics')))
}

/**
 * 两条轴都建起来且都在场：各自在末端让出交叉口那一格。只有一条时不让，免得滑块行程平白短一截。
 *
 * services 按轴给出，还没建起的轴给 null；axisCount 是宿主声明的轴数。
 */
export function scrollbarsShareCorner(
  services: ReadonlyArray<Service<ScrollbarSchema> | null | undefined>,
  axisCount: number,
  given?: ScrollbarStandingProps,
): boolean {
  // 少于两条轴，或有轴还没建起：不让出交叉口
  if (axisCount < 2 || services.length !== axisCount)
    return false
  return services.every(service => service != null && scrollbarStanding(service, given))
}
