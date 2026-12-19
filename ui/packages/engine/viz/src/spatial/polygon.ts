/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 平面几何判定：点在扇区内、点在多边形内、多边形面积与形心。

import type { Point } from '../geometry'
import type { ArcParams } from '../shape/arc'

const TAU = 2 * Math.PI

/** 点是否落在扇区或环段内（圆心在原点；角度 0 在 12 点方向、顺时针为正；间隙不计）。 */
export function pointInArc(px: number, py: number, params: ArcParams): boolean {
  const r = Math.hypot(px, py)
  const low = Math.min(params.innerRadius, params.outerRadius)
  const high = Math.max(params.innerRadius, params.outerRadius)
  // 不在环带的半径范围内
  if (r < low || r > high)
    return false
  const sweep = params.endAngle - params.startAngle
  // 扫过整圈：半径范围内都算命中
  if (Math.abs(sweep) >= TAU)
    return true
  // 角度从 12 点方向顺时针起算：屏幕坐标下 (sin θ, −cos θ) 是角度 θ 的方向
  // 屏幕坐标下 (sin θ, −cos θ) 是角度 θ 的方向
  const angle = Math.atan2(px, -py)
  // 扫角为负时起点是 endAngle，统一成从 from 顺时针扫过 |sweep|
  const from = sweep >= 0 ? params.startAngle : params.endAngle
  // 把指针角度相对 from 换算到 [0, 2π)
  const offset = (((angle - from) % TAU) + TAU) % TAU
  return offset <= Math.abs(sweep)
}

/** 点是否在多边形内（奇偶规则，射线法）。 */
export function pointInPolygon(px: number, py: number, polygon: readonly Point[]): boolean {
  let inside = false
  // 射线法：从点向右射一条水平线，数它与多边形边相交的次数，奇数次在内。i 是当前顶点，j 是前一个顶点
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] as Point
    const [xj, yj] = polygon[j] as Point
    // 这条边跨过水平线，且交点在点的右侧：翻转内外状态
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
      inside = !inside
  }
  return inside
}

/** 多边形的带符号面积：屏幕坐标（y 向下）下顶点顺时针为正。 */
export function polygonArea(polygon: readonly Point[]): number {
  let total = 0
  // 鞋带公式：相邻顶点叉积之和的一半
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] as Point
    const [xj, yj] = polygon[j] as Point
    total += xj * yi - xi * yj
  }
  return total / 2
}

/** 多边形的形心；面积为 0 时取顶点的平均。 */
export function polygonCentroid(polygon: readonly Point[]): Point {
  const area = polygonArea(polygon)
  // 面积几乎为 0（顶点共线）：公式会除零，改取顶点平均
  if (Math.abs(area) < 1e-12) {
    const n = Math.max(1, polygon.length)
    return [polygon.reduce((s, p) => s + p[0], 0) / n, polygon.reduce((s, p) => s + p[1], 0) / n]
  }
  let cx = 0
  let cy = 0
  // 形心公式：每条边的 (顶点坐标之和 × 叉积) 累加后除以 6 倍面积
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] as Point
    const [xj, yj] = polygon[j] as Point
    const cross = xj * yi - xi * yj
    cx += (xj + xi) * cross
    cy += (yj + yi) * cross
  }
  return [cx / (6 * area), cy / (6 * area)]
}
