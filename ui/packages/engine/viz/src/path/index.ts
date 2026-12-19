/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 路径接收端：形状生成器只写入 PathSink。SVG 路径构建器产出 d 字符串；CanvasRenderingContext2D 本身就满足这个协议，可直接传入。

import { invalidArgument } from '../errors'

/**
 * 与 Canvas 2D 路径方法同名同义的最小协议。角度为弧度，从 x 轴正方向起、屏幕坐标下顺时针为正；
 * arc 与 arcTo 在已有当前点时先画直线接到弧的起点。
 */
export interface PathSink {
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  bezierCurveTo: (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => void
  quadraticCurveTo: (x1: number, y1: number, x: number, y: number) => void
  arc: (x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) => void
  arcTo: (x1: number, y1: number, x2: number, y2: number, r: number) => void
  rect: (x: number, y: number, w: number, h: number) => void
  closePath: () => void
}

/** 输出 SVG 路径字符串的接收端。 */
export interface SvgPath extends PathSink {
  toString: () => string
}

const TAU = 2 * Math.PI
const EPSILON = 1e-6

/**
 * SVG 路径构建器。数值保留 digits 位小数（缺省 2，末尾的 0 去掉），控制大数据量时的 DOM 体积；
 * 半径为负时报错。
 */
export function createSvgPath(digits = 2): SvgPath {
  // 小数位数必须是 0–15 的整数
  if (!Number.isInteger(digits) || digits < 0 || digits > 15)
    throw invalidArgument('路径小数位必须是 0–15 的整数', { digits })
  const factor = 10 ** digits
  const n = (value: number): string => {
    const rounded = Math.round(value * factor) / factor
    return Object.is(rounded, -0) ? '0' : String(rounded)
  }

  let d = ''
  /** 当前点；null 表示还没有子路径。 */
  let cx: number | null = null
  let cy = 0
  /** 当前子路径的起点，closePath 回到这里。 */
  let sx = 0
  let sy = 0

  // 起一条新子路径：记下当前点与子路径起点
  const move = (x: number, y: number): void => {
    d += `M${n(x)},${n(y)}`
    cx = x
    cy = y
    sx = x
    sy = y
  }
  // 直线连到下一点
  const line = (x: number, y: number): void => {
    d += `L${n(x)},${n(y)}`
    cx = x
    cy = y
  }

  const sink: SvgPath = {
    moveTo: move,
    // 画直线
    lineTo(x, y) {
      // 还没有子路径：第一个点当起点（M），之后才是连线（L）
      if (cx === null)
        move(x, y)
      else
        line(x, y)
    },
    // 三次贝塞尔曲线
    bezierCurveTo(x1, y1, x2, y2, x, y) {
      // 还没有当前点：先以第一个控制点起笔
      if (cx === null)
        move(x1, y1)
      d += `C${n(x1)},${n(y1)},${n(x2)},${n(y2)},${n(x)},${n(y)}`
      cx = x
      cy = y
    },
    // 二次贝塞尔曲线
    quadraticCurveTo(x1, y1, x, y) {
      // 还没有当前点：先以控制点起笔
      if (cx === null)
        move(x1, y1)
      d += `Q${n(x1)},${n(y1)},${n(x)},${n(y)}`
      cx = x
      cy = y
    },
    // 圆弧：圆心 (x, y)、半径 r，从 a0 画到 a1，ccw 为逆时针
    arc(x, y, r, a0, a1, ccw = false) {
      // 半径不能为负
      if (r < 0)
        throw invalidArgument('弧的半径不能为负', { r })
      const x0 = x + r * Math.cos(a0)
      const y0 = y + r * Math.sin(a0)
      // 圆弧起点：没有当前点就起笔；离当前点较远就先连一条直线过去
      if (cx === null)
        move(x0, y0)
      else if (Math.abs(cx - x0) > EPSILON || Math.abs(cy - y0) > EPSILON)
        line(x0, y0)
      // 半径为 0：只到起点
      if (r === 0)
        return
      // 扫过的角度折算到 [0, 2π) 之外的整圈按整圆画
      let sweep = ccw ? a0 - a1 : a1 - a0
      // 逆时针画时扫过的角度反向；负的角度折算成非负
      if (sweep < 0)
        sweep = (sweep % TAU) + TAU
      const flag = ccw ? 0 : 1
      if (sweep > TAU - EPSILON) {
        // 整圆拆成两个半圆：SVG 的 A 命令起止点重合时不画
        d += `A${n(r)},${n(r)},0,1,${flag},${n(2 * x - x0)},${n(2 * y - y0)}A${n(r)},${n(r)},0,1,${flag},${n(x0)},${n(y0)}`
        cx = x0
        cy = y0
      }
      else if (sweep > EPSILON) {
        const x1 = x + r * Math.cos(a1)
        const y1 = y + r * Math.sin(a1)
        d += `A${n(r)},${n(r)},0,${sweep >= Math.PI ? 1 : 0},${flag},${n(x1)},${n(y1)}`
        cx = x1
        cy = y1
      }
    },
    // 与 canvas 的 arcTo 同义：以 (x1, y1) 为拐点、半径 r 的圆角，朝 (x2, y2) 方向连过去
    arcTo(x1, y1, x2, y2, r) {
      // 半径不能为负
      if (r < 0)
        throw invalidArgument('弧的半径不能为负', { r })
      // 还没有当前点：只在拐点起笔
      if (cx === null) {
        move(x1, y1)
        return
      }
      const x01 = cx - x1
      const y01 = cy - y1
      const x21 = x2 - x1
      const y21 = y2 - y1
      const l01 = Math.hypot(x01, y01)
      const l21 = Math.hypot(x21, y21)
      // 与当前点重合：什么也不画
      if (l01 < EPSILON)
        return
      // 三点共线或半径为 0：直线接到拐点
      if (Math.abs(y01 * x21 - y21 * x01) < EPSILON || r === 0 || l21 < EPSILON) {
        line(x1, y1)
        return
      }
      // 两条切线夹角的一半决定切点到拐点的距离
      const cos = (x01 * x21 + y01 * y21) / (l01 * l21)
      const half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2
      const tangent = r / Math.tan(half)
      const ax = x1 + (x01 / l01) * tangent
      const ay = y1 + (y01 / l01) * tangent
      const bx = x1 + (x21 / l21) * tangent
      const by = y1 + (y21 / l21) * tangent
      // 当前点不在第一个切点上：先直线连过去
      if (Math.abs(ax - cx) > EPSILON || Math.abs(ay - cy) > EPSILON)
        line(ax, ay)
      const sweepFlag = x01 * y21 - y01 * x21 > 0 ? 0 : 1
      d += `A${n(r)},${n(r)},0,0,${sweepFlag},${n(bx)},${n(by)}`
      cx = bx
      cy = by
    },
    // 矩形：用相对线段画一圈并闭合
    rect(x, y, w, h) {
      move(x, y)
      d += `h${n(w)}v${n(h)}h${n(-w)}Z`
    },
    // 闭合当前子路径，当前点回到子路径起点
    closePath() {
      // 还没有子路径：不用闭合
      if (cx === null)
        return
      d += 'Z'
      cx = sx
      cy = sy
    },
    toString: () => d,
  }
  return Object.freeze(sink)
}

/** 一段折线：若干个点依次相连；closed 时首尾闭合。 */
export interface PathSegment {
  readonly points: readonly { readonly x: number, readonly y: number }[]
  readonly closed?: boolean
}

/**
 * 把若干段折线写成 SVG 路径：每段 M 起、L 连，闭合段以 Z 收尾。
 * 路径标记带上这组几何参数后，过渡按点插值再经它重新生成路径，而不是去插值路径字符串。
 */
export function segmentsPath(segments: readonly PathSegment[]): string {
  let d = ''
  // 逐段输出
  for (const segment of segments) {
    segment.points.forEach((point, index) => {
      d += `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`
    })
    // 闭合段以 Z 收尾
    if (segment.closed && segment.points.length > 0)
      d += 'Z'
  }
  return d
}
