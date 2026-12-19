/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 像素 → 点云。这是「任意图片转粒子」的通用核心：
// 图片、文字、SVG、乃至任何画到 canvas 上的东西，都先变成一份 RGBA 像素，再走这里。
// 采样按权重带放回抽取，所以目标点数可以大于也可以小于有效像素数，密度都是均匀的。

import type { PointCloud } from '../types'
import { hexToRgb } from '../params'
import { createRng } from './cloud'

export type SampleChannel = 'alpha' | 'luminance'

export interface SampleOptions {
  /** 目标点数。 */
  readonly count?: number
  /** 按不透明度还是按亮度决定「这里有没有东西」。 */
  readonly channel?: SampleChannel
  /** 权重低于此值的像素直接排除，0~1。 */
  readonly threshold?: number
  /** 反相：取暗处而不是亮处。对白底黑字的图必须打开。 */
  readonly invert?: boolean
  /** z 轴厚度，0 得到纯平面图案。 */
  readonly depth?: number
  /** 亚像素抖动幅度，0~1，避免点排成整齐的网格。 */
  readonly jitter?: number
  /** 保留原像素颜色；关掉则统一用 color。 */
  readonly keepColor?: boolean
  /** keepColor 关闭时的统一颜色。 */
  readonly color?: string
  /** 让亮处的点更大。 */
  readonly sizeByWeight?: boolean
  readonly seed?: number
}

const DEFAULTS = {
  count: 12000,
  channel: 'alpha' as SampleChannel,
  threshold: 0.08,
  invert: false,
  depth: 0,
  jitter: 1,
  keepColor: true,
  color: '#ffffff',
  sizeByWeight: false,
  seed: 20260804,
}

/** 单个像素的权重，0~1。 */
function weightAt(data: Uint8ClampedArray, at: number, channel: SampleChannel): number {
  const alpha = (data[at + 3] ?? 0) / 255
  // 按 alpha 取权重就是不透明度本身；否则取亮度再乘 alpha
  if (channel === 'alpha')
    return alpha
  const r = (data[at] ?? 0) / 255
  const g = (data[at + 1] ?? 0) / 255
  const b = (data[at + 2] ?? 0) / 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) * alpha
}

/**
 * 从 RGBA 像素里抽出点云。
 *
 * 坐标等比映射到 [-1, 1]：长边占满，短边按比例收窄，图片不会被拉变形。
 * y 轴翻转，因为像素行自上而下而点云的 y 轴朝上。
 */
export function sampleImageData(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: SampleOptions = {},
): PointCloud {
  const opt = { ...DEFAULTS, ...options }
  const count = Math.max(0, Math.floor(opt.count))
  // 要的点数为 0 或图像为空：没有可采的点
  if (count === 0 || width <= 0 || height <= 0)
    return { count: 0, positions: new Float32Array(0), colors: new Float32Array(0), sizes: new Float32Array(0) }

  // 前缀和：一次遍历建表，之后每个点用二分查到落在哪个像素上。
  const total = width * height
  const cumulative = new Float64Array(total)
  let sum = 0
  // 每个像素算出权重并累加成前缀和，权重大的像素在后面的抽样里更容易被抽中
  for (let i = 0; i < total; i++) {
    let w = weightAt(data, i * 4, opt.channel)
    // 反相：权重取反，透明的地方仍然没有权重
    if (opt.invert)
      w = ((data[i * 4 + 3] ?? 0) / 255) * (1 - w)
    // 低于阈值的像素不参与抽样
    if (w < opt.threshold)
      w = 0
    sum += w
    cumulative[i] = sum
  }

  // 所有像素权重都是 0：没有可采的点
  if (sum <= 0)
    return { count: 0, positions: new Float32Array(0), colors: new Float32Array(0), sizes: new Float32Array(0) }

  const rng = createRng(opt.seed)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const scale = 2 / Math.max(width, height)
  const fixed = hexToRgb(opt.color)

  // 每个点：随机落一个目标值，二分在前缀和里找到对应的像素，再叠加抖动
  for (let i = 0; i < count; i++) {
    const target = rng() * sum
    let lo = 0
    let hi = total - 1
    // 二分：找第一个前缀和不小于目标值的像素
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if ((cumulative[mid] ?? 0) < target)
        lo = mid + 1
      else
        hi = mid
    }
    const px = lo % width
    const py = Math.floor(lo / width)
    const jx = (rng() - 0.5) * opt.jitter
    const jy = (rng() - 0.5) * opt.jitter

    positions[i * 3] = (px + 0.5 + jx - width / 2) * scale
    positions[i * 3 + 1] = -(py + 0.5 + jy - height / 2) * scale
    positions[i * 3 + 2] = opt.depth === 0 ? 0 : (rng() - 0.5) * opt.depth

    const at = lo * 4
    // 保留原色就取像素颜色，否则用统一指定的颜色
    if (opt.keepColor) {
      colors[i * 3] = (data[at] ?? 0) / 255
      colors[i * 3 + 1] = (data[at + 1] ?? 0) / 255
      colors[i * 3 + 2] = (data[at + 2] ?? 0) / 255
    }
    else {
      colors[i * 3] = fixed[0]
      colors[i * 3 + 1] = fixed[1]
      colors[i * 3 + 2] = fixed[2]
    }

    const w = weightAt(data, at, opt.channel)
    sizes[i] = opt.sizeByWeight ? 0.45 + w * 1.1 : 0.6 + rng() * 0.8
  }

  return { count, positions, colors, sizes }
}
