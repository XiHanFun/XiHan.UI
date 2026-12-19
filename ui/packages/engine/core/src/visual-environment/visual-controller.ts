/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { EnvSignals } from './env'
import type {
  VisualEnvironmentPreference,
  VisualEnvironmentState,
  VisualMotion,
} from './types'
import { applyVisualEnvironmentAttrs, VISUAL_ENVIRONMENT_ATTRIBUTES } from './apply'
import { createEnvSignals, SSR_ENV } from './env'
import { resolveVisualEnvironment } from './resolve'

type Cleanup = () => void
type PreferenceKey = keyof VisualEnvironmentPreference

const PREFERENCE_KEYS = [
  'mode',
  'brand',
  'density',
  'dir',
  'contrast',
  'motion',
  'transparency',
  'material',
] as const satisfies readonly PreferenceKey[]

const VALUES: Record<PreferenceKey, readonly string[]> = {
  mode: ['light', 'dark', 'system'],
  brand: [],
  density: ['comfortable', 'compact'],
  dir: ['ltr', 'rtl'],
  contrast: ['default', 'more', 'system'],
  motion: ['default', 'reduce', 'system'],
  transparency: ['default', 'reduce', 'system'],
  material: ['standard', 'liquid'],
}

export interface VisualEnvironmentStorageError {
  readonly operation: 'read' | 'write'
  readonly key: string
  readonly error: unknown
}

export type VisualMotionSink = (motion: VisualMotion | null) => void
export type MotionOverrideSetter = (motion: 'no-preference' | 'reduce' | null) => void

/** 显式把 tokens 的 default/reduce 轴接到 @xihan-ui/motion 的 override 值域。 */
export function createMotionOverrideSink(setOverride: MotionOverrideSetter): VisualMotionSink {
  return motion => setOverride(motion === 'default' ? 'no-preference' : motion)
}

interface VisualEnvironmentControllerBaseOptions {
  /** 应用八轴属性的作用域根；省略时取传入 Window 的 documentElement。 */
  root?: Element
  /** 本作用域的初始偏好；undefined 的轴继承 parent。 */
  initial?: VisualEnvironmentPreference
  /** 显式父作用域。父状态变化时，未覆盖的轴同步继承。 */
  parent?: VisualEnvironmentController
  /** 显式 realm；若同时传 root，必须是 root.ownerDocument.defaultView。 */
  win?: Window
  /**
   * 仅根作用域可注入的 JS motion 接口。提交时同步 resolved motion，dispose 时传 null 交还系统。
   * 局部作用域禁止传入，避免嵌套 Provider 污染全局 Presence/scroll 行为。
   */
  motionSink?: VisualMotionSink
}

/** 启用持久化必须同时提供错误出口；失败会回调并继续维持内存态。 */
export type VisualEnvironmentControllerOptions = VisualEnvironmentControllerBaseOptions & (
  | { storageKey?: undefined, onStorageError?: undefined }
  | { storageKey: string, onStorageError: (detail: VisualEnvironmentStorageError) => void }
)

export interface VisualEnvironmentController {
  getState: () => VisualEnvironmentState
  getPreference: () => Readonly<VisualEnvironmentPreference>
  setPreference: (patch: VisualEnvironmentPreference) => void
  subscribe: (fn: (state: VisualEnvironmentState) => void) => Cleanup
  dispose: () => void
}

/** 是不是普通对象（非 null、非数组）。 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 校验一份偏好：必须是对象，键只能是视觉环境的轴，取值必须合法；显式写成 undefined 的键保留，表示「清掉这一轴」。不合法抛 TypeError。 */
function validatePreference(value: unknown, label: string): VisualEnvironmentPreference {
  if (!isRecord(value))
    throw new TypeError(`${label} 必须是对象`)
  const allowed = new Set<string>(PREFERENCE_KEYS)
  const out: VisualEnvironmentPreference = {}
  // 逐个键检查
  for (const [key, candidate] of Object.entries(value)) {
    if (!allowed.has(key))
      throw new TypeError(`${label}.${key} 不是视觉环境轴`)
    // undefined 表示清掉这一轴：保留这个键
    if (candidate === undefined) {
      Object.assign(out, { [key]: undefined })
      continue
    }
    const preferenceKey = key as PreferenceKey
    // 品牌是自由字符串，只要求非空；其余轴取值必须在各自的合法值里
    if (preferenceKey === 'brand') {
      if (typeof candidate !== 'string' || candidate.trim() === '')
        throw new TypeError(`${label}.brand 必须是非空字符串`)
    }
    else if (!VALUES[preferenceKey].includes(candidate as string)) {
      throw new TypeError(`${label}.${preferenceKey} 的值无效`)
    }
    Object.assign(out, { [preferenceKey]: candidate })
  }
  return out
}

/** 从本地存储读偏好：没配 storageKey 返回空；没有可用的存储、读失败或内容不合法时通过 onError 上报并返回空。 */
function readStored(
  win: Window | undefined,
  key: string | undefined,
  onError: VisualEnvironmentControllerOptions['onStorageError'],
): VisualEnvironmentPreference {
  // 没有开启持久化
  if (!key)
    return {}
  // 当前窗口没有存储：上报并当作没有
  if (!win) {
    onError?.({ operation: 'read', key, error: new Error('当前 realm 没有可用的 localStorage') })
    return {}
  }
  // 读与校验放在一起，任何一步失败都走上报，不让坏数据进来
  try {
    const raw = win.localStorage.getItem(key)
    return raw === null ? {} : validatePreference(JSON.parse(raw), 'storedPreference')
  }
  catch (error) {
    onError?.({ operation: 'read', key, error })
    return {}
  }
}

/** 把偏好写进本地存储：没配 storageKey 就不写；没有存储或写失败时通过 onError 上报，不抛出。 */
function writeStored(
  win: Window | undefined,
  key: string | undefined,
  preference: VisualEnvironmentPreference,
  onError: VisualEnvironmentControllerOptions['onStorageError'],
): void {
  // 没有开启持久化
  if (!key)
    return
  // 当前窗口没有存储：上报
  if (!win) {
    onError?.({ operation: 'write', key, error: new Error('当前 realm 没有可用的 localStorage') })
    return
  }
  // 存储可能被禁用或已满：失败只上报
  try {
    win.localStorage.setItem(key, JSON.stringify(preference))
  }
  catch (error) {
    onError?.({ operation: 'write', key, error })
  }
}

/** 比较两份八轴状态是否完全一致。 */
function sameState(a: VisualEnvironmentState, b: VisualEnvironmentState): boolean {
  return a.mode === b.mode
    && a.brand === b.brand
    && a.density === b.density
    && a.dir === b.dir
    && a.contrast === b.contrast
    && a.motion === b.motion
    && a.transparency === b.transparency
    && a.material === b.material
}

/** 把补丁并入偏好：补丁里显式写了的键才生效，值为 undefined 表示清掉这一轴。 */
function mergePreference(
  base: VisualEnvironmentPreference,
  patch: VisualEnvironmentPreference,
): VisualEnvironmentPreference {
  const next = { ...base }
  // 只看补丁里真有这个键的轴
  for (const key of PREFERENCE_KEYS) {
    if (!Object.hasOwn(patch, key))
      continue
    const value = patch[key]
    // undefined：从偏好里删掉这一轴
    if (value === undefined)
      delete next[key]
    else
      Object.assign(next, { [key]: value })
  }
  return next
}

/** 取元素所在的窗口（realm）。 */
function realmOf(root: Element | undefined): Window | undefined {
  return root?.ownerDocument?.defaultView ?? undefined
}

/** 创建视觉环境控制器：偏好（存储 + 初始值）与系统信号、父控制器的状态合成八轴状态，投影到根元素，状态变化时通知订阅者。 */
export function createVisualEnvironmentController(
  options: VisualEnvironmentControllerOptions = {},
): VisualEnvironmentController {
  // 开了持久化就必须有错误回调，避免读写失败被悄悄吞掉
  if (options.storageKey && !options.onStorageError)
    throw new TypeError('启用 storageKey 必须提供 onStorageError')
  const rootRealm = realmOf(options.root)
  // root 与 win 必须属于同一个窗口
  if (options.root && options.win && options.win !== rootRealm)
    throw new TypeError('VisualEnvironmentController 的 root 与 win 必须属于同一 realm')
  const win = options.win ?? (options.root ? rootRealm : globalThis.window)
  const root = options.root ?? win?.document.documentElement
  // 动效回调只能挂在文档根上
  if (options.motionSink && root && root !== root.ownerDocument.documentElement)
    throw new TypeError('motionSink 只允许绑定 documentElement 根作用域')

  // 没有窗口（服务端渲染）时用固定的缺省系统信号
  const env: EnvSignals = win ? createEnvSignals(win) : SSR_ENV
  // 偏好的合成顺序：存储里的先，调用方的初始值覆盖它
  const stored = readStored(win, options.storageKey, options.onStorageError)
  const initial = validatePreference(options.initial ?? {}, 'initial')
  let preference = mergePreference(stored, initial)
  // 初始状态由偏好、系统信号和父控制器的状态共同决定
  let state = resolveVisualEnvironment(preference, env, options.parent?.getState())
  let disposed = false
  const subscribers = new Set<(value: VisualEnvironmentState) => void>()
  // 记下根元素原有的八个属性，dispose 时还原
  const previousAttrs = root
    ? new Map(VISUAL_ENVIRONMENT_ATTRIBUTES.map(name => [name, root.getAttribute(name)] as const))
    : null

  // 把当前状态写到根元素的属性上，并通知动效回调。
  const project = (): void => {
    if (root)
      applyVisualEnvironmentAttrs(root, state)
    options.motionSink?.(state.motion)
  }

  // 系统信号或父状态变了，或者偏好变了：重新求状态，有变化才投影并通知订阅者。
  const recompute = (): void => {
    // 已销毁：不再响应
    if (disposed)
      return
    const next = resolveVisualEnvironment(preference, env, options.parent?.getState())
    // 状态没变：不投影也不通知
    if (sameState(next, state))
      return
    state = next
    project()
    for (const subscriber of subscribers)
      subscriber(state)
  }

  // 先投影初始状态，再订阅系统信号与父控制器的变化
  project()
  const offEnvironment = env.subscribe(recompute)
  const offParent = options.parent?.subscribe(recompute) ?? (() => {})

  return {
    getState: () => state,
    getPreference: () => ({ ...preference }),
    // 合并一份偏好补丁：校验、并入、写存储，然后重新求状态。
    setPreference(patch) {
      // 已销毁不允许再写
      if (disposed)
        throw new Error('VisualEnvironmentController 已 dispose')
      const validPatch = validatePreference(patch, 'preference')
      preference = mergePreference(preference, validPatch)
      writeStored(win, options.storageKey, preference, options.onStorageError)
      recompute()
    },
    // 订阅状态变化，返回取消订阅的函数。
    subscribe(fn) {
      // 已销毁不允许再订阅
      if (disposed)
        throw new Error('VisualEnvironmentController 已 dispose')
      subscribers.add(fn)
      return () => void subscribers.delete(fn)
    },
    // 销毁：取消订阅、清空订阅者、通知动效回调清掉，并把根元素的属性还原成创建之前的样子。可重复调用。
    dispose() {
      // 已经销毁过：什么也不做
      if (disposed)
        return
      disposed = true
      offEnvironment()
      offParent()
      subscribers.clear()
      options.motionSink?.(null)
      // 还原根元素的属性：原来没有的撤掉，原来有的写回
      if (root && previousAttrs) {
        for (const [name, value] of previousAttrs) {
          // 创建前没有这个属性：撤掉
          if (value === null)
            root.removeAttribute(name)
          else
            root.setAttribute(name, value)
        }
      }
    },
  }
}
