/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 引用、事件处理器、函数的组合工具（纯计算，不触碰 DOM）。
import type { Dict } from './types'
import { isFunction } from './guards'

export type PossibleRef<T> = ((el: T | null) => void) | { value: T | null } | null | undefined

/** 把一个元素同时写入多个 ref（回调 ref 或 { value } 容器）。 */
export function composeRefs<T>(...refs: PossibleRef<T>[]): (el: T | null) => void {
  return (el: T | null) => {
    // 依次写入每个 ref
    for (const ref of refs) {
      // 回调 ref 直接调用；{ value } 容器赋值；null / undefined 跳过
      if (isFunction(ref))
        ref(el)
      else if (ref != null)
        ref.value = el
    }
  }
}

export interface ComposeEventHandlerOptions {
  /** 若 theirs 调用了 preventDefault，则跳过 ours。默认 false。 */
  checkForDefaultPrevented?: boolean
}

/**
 * 组合两个事件处理器：先调用消费者的 theirs，再调用组件内部的 ours。
 * checkForDefaultPrevented=true 时，theirs preventDefault 后不再执行 ours。
 */
export function composeEventHandlers<E extends { defaultPrevented?: boolean }>(
  theirs: ((event: E) => void) | undefined,
  ours: (event: E) => void,
  { checkForDefaultPrevented = false }: ComposeEventHandlerOptions = {},
): (event: E) => void {
  return (event: E) => {
    theirs?.(event)
    // 消费者已 preventDefault 并要求尊重它：组件内部不再处理
    if (checkForDefaultPrevented && event.defaultPrevented)
      return
    ours(event)
  }
}

/** 顺序调用一组函数（忽略 null/undefined）。 */
export function callAll<T extends unknown[]>(...fns: (((...args: T) => void) | undefined)[]) {
  return (...args: T) => {
    // 按顺序逐个调用，缺省项跳过
    for (const fn of fns) fn?.(...args)
  }
}

/** 判断某个 key 是否是事件处理器命名（onXxx）。 */
export function isEventHandlerKey(key: string): boolean {
  return /^on[A-Z]/.test(key)
}

/** 处理器键对应的 DOM 事件名：onPointerDown → pointerdown；不是处理器键返回 null。 */
export function eventNameOf(key: string): string | null {
  return isEventHandlerKey(key) ? key.slice(2).toLowerCase() : null
}

/**
 * 处理器键归成一种写法：onKeyDown 与 onKeydown 落到同一个事件上，都写成 onKeydown；
 * 不是处理器键原样返回。合并两份属性前先归一，同一事件的两个处理器才对得上。
 */
export function normalizeEventKey(key: string): string {
  return isEventHandlerKey(key) ? `on${key[2]}${key.slice(3).toLowerCase()}` : key
}

/** 第一个参数是已被 preventDefault 的事件。 */
function prevented(args: readonly unknown[]): boolean {
  return (args[0] as { defaultPrevented?: boolean } | null | undefined)?.defaultPrevented === true
}

/** 包一层：第一个参数已被 preventDefault 时不调 handler。参数原样转交。 */
export function unlessPrevented<A extends unknown[]>(handler: (...args: A) => void): (...args: A) => void {
  return (...args: A) => {
    // 第一个参数（事件）已被拦下就不调
    if (!prevented(args))
      handler(...args)
  }
}

/**
 * 先跑 first，它没有 preventDefault 才跑 second；参数原样转交两边。
 * 作者的处理器排在 first、部件的排在 second，作者因此能拦下部件的默认行为。
 */
export function chainCancelable<A extends unknown[]>(first: (...args: A) => void, second: (...args: A) => void): (...args: A) => void {
  return (...args: A) => {
    first(...args)
    // first 没有拦下事件才轮到 second
    if (!prevented(args))
      second(...args)
  }
}

/** 判断某个值是否是 Dict（用于 style 合并）。 */
export function isDict(v: unknown): v is Dict {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}
