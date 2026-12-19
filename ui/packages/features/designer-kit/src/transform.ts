/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 变换控制柄的几何：八向缩放与旋转柄的位置、按控制柄缩放（可旋转的）矩形、按指针算旋转角、方向键微移。
// 缩放在矩形自身的坐标系里进行，对边或对角保持不动；等比与最小尺寸约束在这里一并处理。

import type { Point, Rect } from './geometry'
import { rectCenter, rotatePoint } from './geometry'

/** 缩放控制柄：四边与四角。 */
export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

/** 全部控制柄：八向缩放加旋转。 */
export type TransformHandle = ResizeHandle | 'rotate'

export interface ResizeOptions {
  /** 保持原宽高比（通常在按住 Shift 时开启）。 */
  readonly keepAspect?: boolean
  /** 以中心为基准两侧同时缩放（通常在按住 Alt 时开启）。 */
  readonly fromCenter?: boolean
  /** 最小宽度，缺省 0。 */
  readonly minWidth?: number
  /** 最小高度，缺省 0。 */
  readonly minHeight?: number
}

export interface RotateOptions {
  /** 角度吸附的步长（度），如按住 Shift 时传 15；缺省不吸附。 */
  readonly step?: number
}

export interface NudgeOptions {
  /** 用大步长（通常在按住 Shift 时开启）。 */
  readonly large?: boolean
  /** 普通步长，缺省 1。 */
  readonly step?: number
  /** 大步长，缺省 10。 */
  readonly largeStep?: number
}

const HANDLE_SIGNS: Readonly<Record<ResizeHandle, readonly [number, number]>> = {
  n: [0, -1],
  s: [0, 1],
  e: [1, 0],
  w: [-1, 0],
  ne: [1, -1],
  nw: [-1, -1],
  se: [1, 1],
  sw: [-1, 1],
}

/** 各控制柄在世界坐标中的位置；旋转柄在上边中点再往外 rotateOffset 处（与矩形同一坐标系）。 */
export function handlePoints(rect: Rect, rotateOffset = 24): Record<TransformHandle, Point> {
  const center = rectCenter(rect)
  const degrees = rect.rotation ?? 0
  const at = (sx: number, sy: number): Point =>
    rotatePoint({ x: center.x + sx * rect.width / 2, y: center.y + sy * rect.height / 2 }, center, degrees)
  const out = {} as Record<TransformHandle, Point>
  // 八个缩放柄按符号表（-1、0、1 表示相对中心的方向）算出未旋转的位置，再绕中心旋转
  for (const [handle, [sx, sy]] of Object.entries(HANDLE_SIGNS) as [ResizeHandle, readonly [number, number]][])
    out[handle] = at(sx, sy)
  out.rotate = rotatePoint({ x: center.x, y: rect.y - rotateOffset }, center, degrees)
  return out
}

/**
 * 拖动缩放控制柄到 pointer（世界坐标）后的矩形：旋转角不变，对边或对角（fromCenter 时为中心）保持不动，
 * 拖过对边时停在最小尺寸上，不翻转。
 */
export function resizeWithHandle<R extends Rect>(start: R, handle: ResizeHandle, pointer: Point, options: ResizeOptions = {}): R {
  const signs = HANDLE_SIGNS[handle]
  // 未知的控制柄名
  if (!signs)
    throw new RangeError(`[designer-kit] unknown resize handle "${String(handle)}"`)
  const [sx, sy] = signs
  const minWidth = options.minWidth ?? 0
  const minHeight = options.minHeight ?? 0
  // 最小尺寸不能为负
  if (!(minWidth >= 0) || !(minHeight >= 0))
    throw new RangeError('[designer-kit] minimum size must be non-negative')
  const degrees = start.rotation ?? 0
  const center = rectCenter(start)
  // 把指针换到矩形自己的坐标系（按旋转的反方向转回去），这样只需按轴向计算尺寸
  const local = rotatePoint(pointer, center, -degrees)
  const lx = local.x - center.x
  const ly = local.y - center.y
  const fromCenter = options.fromCenter === true

  // 某个方向上的新尺寸：该方向没有控制柄（sign 为 0）就不变；fromCenter 时两侧对称，否则固定对边，尺寸是指针到对边的距离
  const extent = (sign: number, offset: number, size: number): number => {
    if (sign === 0)
      return size
    return fromCenter ? 2 * sign * offset : sign * offset + size / 2
  }
  // 不小于最小尺寸：拖过对边时停在最小尺寸上，不翻转
  let width = Math.max(minWidth, extent(sx, lx, start.width))
  let height = Math.max(minHeight, extent(sy, ly, start.height))

  // 保持宽高比：边中点的柄只看自己那个方向的倍数，角柄取变化更大的倍数，再保证不小于最小尺寸
  if (options.keepAspect && start.width > 0 && start.height > 0) {
    const scaleX = width / start.width
    const scaleY = height / start.height
    let scale = sx === 0 ? scaleY : sy === 0 ? scaleX : Math.max(scaleX, scaleY)
    scale = Math.max(scale, minWidth / start.width, minHeight / start.height)
    width = start.width * scale
    height = start.height * scale
  }

  // 固定对边时中心要随尺寸变化平移一半；fromCenter 或该方向没有柄时中心不动
  const shift = (sign: number, size: number, original: number): number =>
    fromCenter || sign === 0 ? 0 : sign * (size - original) / 2
  // 在局部坐标里算出新中心，旋转回世界坐标，再由中心还原左上角
  const nextCenter = rotatePoint(
    { x: center.x + shift(sx, width, start.width), y: center.y + shift(sy, height, start.height) },
    center,
    degrees,
  )
  return { ...start, x: nextCenter.x - width / 2, y: nextCenter.y - height / 2, width, height }
}

/** 拖动旋转柄到 pointer（世界坐标）后的旋转角（度，0–360）；旋转柄朝上时为 0。 */
export function rotateWithHandle(start: Rect, pointer: Point, options: RotateOptions = {}): number {
  const center = rectCenter(start)
  let degrees = Math.atan2(pointer.y - center.y, pointer.x - center.x) * 180 / Math.PI + 90
  // 以旋转柄朝上为 0 度，所以要在 atan2（朝右为 0 度）的结果上加 90
  if (options.step !== undefined) {
    // 给了 step 就吸附到 step 的整数倍，step 必须为正
    if (!(options.step > 0))
      throw new RangeError(`[designer-kit] rotation step must be positive, got ${options.step}`)
    degrees = Math.round(degrees / options.step) * options.step
  }
  return ((degrees % 360) + 360) % 360
}

/** 方向键对应的位移；不是方向键时返回 undefined。 */
export function nudgeDelta(key: string, options: NudgeOptions = {}): { dx: number, dy: number } | undefined {
  // 按住大步长修饰键用大步长（缺省 10），否则用小步长（缺省 1）
  const distance = options.large ? (options.largeStep ?? 10) : (options.step ?? 1)
  switch (key) {
    case 'ArrowLeft':
      return { dx: -distance, dy: 0 }
    case 'ArrowRight':
      return { dx: distance, dy: 0 }
    case 'ArrowUp':
      return { dx: 0, dy: -distance }
    case 'ArrowDown':
      return { dx: 0, dy: distance }
    default:
      return undefined
  }
}
