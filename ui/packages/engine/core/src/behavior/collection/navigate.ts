/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation } from '../../kernel'

// 集合导航的纯计算：把按键翻译成意图，把意图翻译成下标；不碰 DOM。

/** 导航轴。'both' 表示四个方向键都参与导航，与 Orientation 分开取值。 */
export type NavAxis = Orientation | 'both'

export type NavIntent = 'next' | 'prev' | 'first' | 'last'

export interface NavKeyOptions {
  /** 默认 'both'：不限制轴。 */
  axis?: NavAxis
  /** 文字方向，只影响水平轴上的 ArrowLeft/ArrowRight 语义。 */
  dir?: Direction
  /** 是否接受 Home/End，默认 true。 */
  home?: boolean
}

/** 修饰键读取所需的最小事件形状，可直接传 KeyboardEvent。 */
export interface NavKeyEventLike {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

/** 行内轴上「往里一层 / 往外一层」的两个方向键。 */
export interface InlineArrowKeys {
  /** 往里：展开、进入子层、下一格。 */
  forward: 'ArrowLeft' | 'ArrowRight'
  /** 往外：收起、回到父层、上一格。 */
  backward: 'ArrowLeft' | 'ArrowRight'
}

/** 层级导航的左右键随书写方向对调：ltr 下右进左退，rtl 下左进右退。 */
export function inlineArrowKeys(dir: Direction | undefined): InlineArrowKeys {
  return dir === 'rtl'
    ? { forward: 'ArrowLeft', backward: 'ArrowRight' }
    : { forward: 'ArrowRight', backward: 'ArrowLeft' }
}

/**
 * 按键 → 导航意图。返回 null 表示该键不归导航管，调用方不得 preventDefault。
 * 传入事件对象时，带 Ctrl/Meta/Alt/Shift 的组合一律返回 null。
 */
export function navIntentFromKey(key: string | NavKeyEventLike, options: NavKeyOptions = {}): NavIntent | null {
  // 传入的是事件对象：带修饰键的组合键不归导航管（留给浏览器与快捷键）
  if (typeof key !== 'string') {
    if (key.ctrlKey || key.metaKey || key.altKey || key.shiftKey)
      return null
    return navIntentFromKey(key.key, options)
  }
  const { axis = 'both', dir = 'ltr', home = true } = options
  const horizontal = axis === 'horizontal' || axis === 'both'
  const vertical = axis === 'vertical' || axis === 'both'
  const rtl = dir === 'rtl'

  // 横向键跟着书写方向走：rtl 下 ArrowRight 是上一个，ArrowLeft 是下一个
  if (horizontal && key === 'ArrowRight')
    return rtl ? 'prev' : 'next'
  if (horizontal && key === 'ArrowLeft')
    return rtl ? 'next' : 'prev'
  // 纵向键与书写方向无关：Down 下一个，Up 上一个
  if (vertical && key === 'ArrowDown')
    return 'next'
  if (vertical && key === 'ArrowUp')
    return 'prev'
  // Home / End 去首项与末项（home 选项关掉时不处理）
  if (home && key === 'Home')
    return 'first'
  if (home && key === 'End')
    return 'last'
  return null
}

export interface StepOptions {
  /** 走到尽头是否回绕，默认 true。 */
  loop?: boolean
  /** 返回 true 表示该下标不可停留（禁用项）。 */
  skip?: (index: number) => boolean
}

/**
 * 在 [0, count) 内按意图走一步，跳过 skip 命中的下标。
 * 返回 -1 表示无处可去（空集合，或所有条目都被跳过）。
 * from 传 -1（无当前项）时，next/prev 都从边界开始找第一个可停留项。
 */
export function stepIndex(count: number, from: number, intent: NavIntent, options: StepOptions = {}): number {
  // 空集合：无处可去
  if (count <= 0)
    return -1
  const { loop = true, skip } = options
  const blocked = (i: number): boolean => skip?.(i) ?? false

  // 从某个起点朝一个方向找第一个可停留项；不回绕时撞到边界即止。
  const seek = (start: number, delta: number): number => {
    let i = start
    // 最多走 count 步，保证绕一圈也会停
    for (let taken = 0; taken < count; taken++) {
      // 越过了任一端
      if (i < 0 || i >= count) {
        // 不回绕：撞到边界就停，无处可去
        if (!loop)
          return -1
        i = i < 0 ? count - 1 : 0
      }
      // 遇到可停留的就返回，被跳过的继续往前走
      if (!blocked(i))
        return i
      i += delta
    }
    return -1
  }

  // first / last：从两端起找第一个可停留项，不读起点
  if (intent === 'first')
    return seek(0, 1)
  if (intent === 'last')
    return seek(count - 1, -1)
  // 还没有当前项：next 从头找，prev 从尾找
  if (from < 0)
    return intent === 'next' ? seek(0, 1) : seek(count - 1, -1)
  return intent === 'next' ? seek(from + 1, 1) : seek(from - 1, -1)
}
