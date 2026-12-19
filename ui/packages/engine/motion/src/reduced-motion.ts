/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 减弱动效偏好：系统媒体查询探测，叠一层应用级 override。

/** 解析后的动效偏好。 */
export type MotionPreference = 'no-preference' | 'reduce'

// prefers-reduced-motion 探测。SSR 期返回 false（不降级）。
// 默认窗口走 globalThis.window 而不是裸 window：默认参数在函数体守卫之前求值，
// 无 window 的宿主里裸 window 会抛 ReferenceError 而不是走到下面的守卫。
export function prefersReducedMotion(win: Window | undefined = globalThis.window): boolean {
  // 宿主没有 matchMedia（如服务端渲染）：当作没开减弱动效
  if (typeof win?.matchMedia !== 'function')
    return false
  return win.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 订阅 reduced-motion 变化；返回取消订阅。 */
export function onReducedMotionChange(fn: (reduced: boolean) => void, win: Window | undefined = globalThis.window): () => void {
  // 宿主没有 matchMedia：没有变化可订阅，返回空的取消函数
  if (typeof win?.matchMedia !== 'function')
    return () => {}
  const mql = win.matchMedia('(prefers-reduced-motion: reduce)')
  const handler = (): void => fn(mql.matches)
  mql.addEventListener('change', handler)
  return () => mql.removeEventListener('change', handler)
}

let override: MotionPreference | null = null
const overrideListeners = new Set<() => void>()

/** 系统偏好。无 matchMedia 的宿主返回 `'no-preference'`（不降级），与 prefersReducedMotion 同向。 */
export function getMotionPreference(win: Window | undefined = globalThis.window): MotionPreference {
  // 宿主没有 matchMedia：不降级
  if (typeof win?.matchMedia !== 'function')
    return 'no-preference'
  return win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'no-preference'
}

/** 应用级强制偏好，优先级高于系统设置；传 null 交还给系统。 */
export function setMotionOverride(preference: MotionPreference | null): void {
  // 值没变：不重复通知
  if (override === preference)
    return
  override = preference
  // 通知所有订阅者
  for (const notify of overrideListeners) notify()
}

/** 当前的应用级强制偏好，未设置为 null。 */
export function getMotionOverride(): MotionPreference | null {
  return override
}

/** 是元素还是窗口：元素的节点类型是 1 且有 `closest`。 */
function isElement(target: Window | Element): target is Element {
  return (target as Node).nodeType === 1 && typeof (target as Element).closest === 'function'
}

/**
 * 最终偏好。
 *
 * 传入元素时，最近祖先上的 `data-motion`（`reduce` / `default`）优先，与 CSS 的作用域一致；
 * 其次是应用级 override，最后是元素所在窗口的系统偏好。传入窗口或不传时不看 DOM。
 */
export function resolveMotionPreference(target?: Window | Element | null): MotionPreference {
  // 传入的是元素：先看最近祖先上的 `data-motion` 作用域声明
  if (target != null && isElement(target)) {
    const scoped = target.closest('[data-motion]')?.getAttribute('data-motion')
    // 作用域声明 reduce：减弱
    if (scoped === 'reduce')
      return 'reduce'
    // 作用域声明 default：恢复默认，不看系统偏好
    if (scoped === 'default')
      return 'no-preference'
    // 没有作用域声明：应用级强制偏好优先，再看元素所在窗口的系统偏好
    return override ?? getMotionPreference(target.ownerDocument?.defaultView ?? undefined)
  }
  // 传入窗口或不传：不看 DOM，应用级强制偏好优先，再看系统偏好
  return override ?? getMotionPreference(target ?? undefined)
}

/** 订阅最终偏好的变化（系统改动与 override 改动都算）；值不变不回调。返回取消订阅。 */
export function onMotionPreferenceChange(
  fn: (preference: MotionPreference) => void,
  win: Window | undefined = globalThis.window,
): () => void {
  let last = resolveMotionPreference(win)
  // 重新求最终偏好，变了才通知
  const emit = (): void => {
    const next = resolveMotionPreference(win)
    // 没变：不通知
    if (next === last)
      return
    last = next
    fn(next)
  }
  overrideListeners.add(emit)
  const offSystem = onReducedMotionChange(emit, win)
  return () => {
    overrideListeners.delete(emit)
    offSystem()
  }
}
