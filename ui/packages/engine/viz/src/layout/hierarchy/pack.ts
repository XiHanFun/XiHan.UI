/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 圆堆积：叶子是面积与值成正比的圆，兄弟圆用前链算法（Wang 等，2006）互相贴着排开，
// 父圆是兄弟圆的最小外接圆（Welzl 的随机增量法）；最后整体缩放进给定的尺寸。
// 最小外接圆的随机次序取固定种子：服务端与客户端、每次重渲染的结果都一样。

import type { RandomSource } from '../../random'
import type { HierarchyNode } from './node'
import { invalidArgument } from '../../errors'
import { createRandom } from '../../random'

/** 一个圆：圆心与半径。 */
export interface Circle {
  x: number
  y: number
  r: number
}

/** 固定的种子：结果只由数据决定。 */
const PACK_SEED = 0x9E3779B9

/* ---------- 最小外接圆 ---------- */

function enclosesNot(a: Circle, b: Circle): boolean {
  const dr = a.r - b.r
  const dx = b.x - a.x
  const dy = b.y - a.y
  return dr < 0 || dr * dr < dx * dx + dy * dy
}

/** 圆 a 是否包住圆 b（留一点容差）。 */
function enclosesWeak(a: Circle, b: Circle): boolean {
  const dr = a.r - b.r + Math.max(a.r, b.r, 1) * 1e-9
  const dx = b.x - a.x
  const dy = b.y - a.y
  return dr > 0 && dr * dr > dx * dx + dy * dy
}

/** a 是否包住基里的每一个圆。 */
function enclosesWeakAll(a: Circle, basis: readonly Circle[]): boolean {
  return basis.every(b => enclosesWeak(a, b))
}

/** 一个圆的外接圆就是它自己。 */
function encloseBasis1(a: Circle): Circle {
  return { x: a.x, y: a.y, r: a.r }
}

/** 两个圆的最小外接圆：圆心落在两圆圆心的连线上。 */
function encloseBasis2(a: Circle, b: Circle): Circle {
  const x21 = b.x - a.x
  const y21 = b.y - a.y
  const r21 = b.r - a.r
  const l = Math.sqrt(x21 * x21 + y21 * y21)
  return {
    x: (a.x + b.x + (x21 / l) * r21) / 2,
    y: (a.y + b.y + (y21 / l) * r21) / 2,
    r: (l + a.r + b.r) / 2,
  }
}

/** 三个圆的最小外接圆：求与三个圆都内切的圆（解二次方程）。 */
function encloseBasis3(a: Circle, b: Circle, c: Circle): Circle {
  const { x: x1, y: y1, r: r1 } = a
  const { x: x2, y: y2, r: r2 } = b
  const { x: x3, y: y3, r: r3 } = c
  const a2 = x1 - x2
  const a3 = x1 - x3
  const b2 = y1 - y2
  const b3 = y1 - y3
  const c2 = r2 - r1
  const c3 = r3 - r1
  const d1 = x1 * x1 + y1 * y1 - r1 * r1
  const d2 = d1 - x2 * x2 - y2 * y2 + r2 * r2
  const d3 = d1 - x3 * x3 - y3 * y3 + r3 * r3
  const ab = a3 * b2 - a2 * b3
  const xa = (b2 * d3 - b3 * d2) / (ab * 2) - x1
  const xb = (b3 * c2 - b2 * c3) / ab
  const ya = (a3 * d2 - a2 * d3) / (ab * 2) - y1
  const yb = (a2 * c3 - a3 * c2) / ab
  const A = xb * xb + yb * yb - 1
  const B = 2 * (r1 + xa * xb + ya * yb)
  const C = xa * xa + ya * ya - r1 * r1
  const r = -(Math.abs(A) > 1e-6 ? (B + Math.sqrt(B * B - 4 * A * C)) / (2 * A) : C / B)
  return { x: x1 + xa + xb * r, y: y1 + ya + yb * r, r }
}

/** 按基里圆的个数选对应的外接圆算法。 */
function encloseBasis(basis: readonly Circle[]): Circle {
  return basis.length === 1 ? encloseBasis1(basis[0]!) : basis.length === 2 ? encloseBasis2(basis[0]!, basis[1]!) : encloseBasis3(basis[0]!, basis[1]!, basis[2]!)
}

/** 把新圆 p 并进当前的基，返回新的基（1 到 3 个圆）：p 自己、p 与基里某一圆成对、或基里两圆加 p。 */
function extendBasis(basis: readonly Circle[], p: Circle): Circle[] {
  // 基里的圆都已被 p 包住：基只剩 p
  if (enclosesWeakAll(p, basis))
    return [p]
  // 试 p 与基里某一个圆配成一对：这一对的外接圆要包住基里全部的圆
  for (const b of basis) {
    // 满足条件：基缩成这一对
    if (enclosesNot(p, b) && enclosesWeakAll(encloseBasis2(b, p), basis))
      return [b, p]
  }
  // 再试基里任取两个圆再加 p
  for (let i = 0; i < basis.length - 1; ++i) {
    // 逐对枚举
    for (let j = i + 1; j < basis.length; ++j) {
      const bi = basis[i]!
      const bj = basis[j]!
      // 三圆外接圆要包住整个基，且三个圆里没有哪个被另两个的外接圆包住（否则该圆是多余的）
      if (enclosesNot(encloseBasis2(bi, bj), p)
        && enclosesNot(encloseBasis2(bi, p), bj)
        && enclosesNot(encloseBasis2(bj, p), bi)
        && enclosesWeakAll(encloseBasis3(bi, bj, p), basis)) {
        return [bi, bj, p]
      }
    }
  }
  throw invalidArgument('最小外接圆的基没能扩展：输入的圆有非有限数', {})
}

/** 一组圆的最小外接圆；random 决定考察的次序，缺省取固定种子。 */
export function packEnclose(circles: readonly Circle[], random: RandomSource = createRandom(PACK_SEED)): Circle | undefined {
  const list = [...circles]
  // Fisher–Yates：随机增量法的期望线性时间靠这一步
  for (let m = list.length; m;) {
    const i = Math.floor(random() * m--)
    const t = list[m]!
    list[m] = list[i]!
    list[i] = t
  }
  let basis: Circle[] = []
  let e: Circle | undefined
  // 随机增量法：p 已被当前外接圆包住就看下一个
  for (let i = 0; i < list.length;) {
    const p = list[i]!
    // 已包住
    if (e && enclosesWeak(e, p)) {
      ++i
    }
    // 没包住：把 p 并进基，重算外接圆，再从头检查一遍
    else {
      basis = extendBasis(basis, p)
      e = encloseBasis(basis)
      i = 0
    }
  }
  return e
}

/* ---------- 兄弟圆 ---------- */

function place(b: Circle, a: Circle, c: Circle): void {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d2 = dx * dx + dy * dy
  // 两圆心不重合：按两圆连线求出与 a、b 都相切的圆 c 的圆心
  if (d2) {
    let a2 = a.r + c.r
    a2 *= a2
    let b2 = b.r + c.r
    b2 *= b2
    // 以半径较小的那个圆为原点求交点
    if (a2 > b2) {
      const x = (d2 + b2 - a2) / (2 * d2)
      const y = Math.sqrt(Math.max(0, b2 / d2 - x * x))
      c.x = b.x - x * dx - y * dy
      c.y = b.y - x * dy + y * dx
    }
    else {
      const x = (d2 + a2 - b2) / (2 * d2)
      const y = Math.sqrt(Math.max(0, a2 / d2 - x * x))
      c.x = a.x + x * dx - y * dy
      c.y = a.y + x * dy + y * dx
    }
  }
  else {
    // 两圆心重合：c 放在 a 的右边并与它相切
    c.x = a.x + c.r
    c.y = a.y
  }
}

/** 两圆是否相交；留一点容差，恰好相切不算。 */
function intersects(a: Circle, b: Circle): boolean {
  const dr = a.r + b.r - 1e-6
  const dx = b.x - a.x
  const dy = b.y - a.y
  return dr > 0 && dr * dr > dx * dx + dy * dy
}

/** 前链上的一环。 */
interface ChainNode {
  readonly circle: Circle
  next: ChainNode
  previous: ChainNode
}

/** 建一个自成环的链表节点，前链用它首尾相接。 */
function chain(circle: Circle): ChainNode {
  const node = { circle } as ChainNode
  node.next = node
  node.previous = node
  return node
}

/** 链上相邻一对圆（按半径加权）的重心到原点距离的平方；越小说明这一对越靠近原点。 */
function score(node: ChainNode): number {
  const a = node.circle
  const b = node.next.circle
  const ab = a.r + b.r
  const dx = (a.x * b.r + b.x * a.r) / ab
  const dy = (a.y * b.r + b.y * a.r) / ab
  return dx * dx + dy * dy
}

/**
 * 把一组圆互相贴着排开：圆心写回每个圆，整体的最小外接圆落在原点；返回外接圆的半径。
 * 前链算法：新圆贴着链上离原点最近的一对相切放下，和链上别的圆相交就把链收紧重来。
 */
export function packSiblings(circles: Circle[], random: RandomSource = createRandom(PACK_SEED)): number {
  const n = circles.length
  // 没有圆
  if (n === 0)
    return 0
  let first = circles[0]!
  first.x = 0
  first.y = 0
  // 只有一个圆：它就在原点
  if (n === 1)
    return first.r
  const second = circles[1]!
  first.x = -second.r
  second.x = first.r
  second.y = 0
  // 只有两个圆：并排相切
  if (n === 2)
    return first.r + second.r
  const third = circles[2]!
  place(second, first, third)
  // 前三个圆两两相切，连成环形的前链
  let a = chain(first)
  let b = chain(second)
  let c = chain(third)
  a.next = c.previous = b
  b.next = a.previous = c
  c.next = b.previous = a

  // 从第四个圆起逐个放下
  for (let i = 3; i < n; ++i) {
    const circle = circles[i]!
    // 贴着 a、b 放下；和前链上的圆相交就把链收紧到相交的那个圆，在新的一对上重放，直到不相交
    for (;;) {
      place(a.circle, b.circle, circle)
      c = chain(circle)
      // 在前链上找离新圆最近的相交圆；「近」按沿链的距离算
      let j = b.next
      let k = a.previous
      let sj = b.circle.r
      let sk = a.circle.r
      let hit: 'ahead' | 'behind' | null = null
      // 沿前链两侧交替检查有没有圆与新圆相交，累计弧长较短的一侧先查
      do {
        // 前侧（b 之后）累计的弧长不超过后侧：先查前侧
        if (sj <= sk) {
          // 与前侧的圆相交：命中
          if (intersects(j.circle, c.circle)) {
            hit = 'ahead'
            break
          }
          sj += j.circle.r
          j = j.next
        }
        else {
          // 否则查后侧（a 之前）的圆
          if (intersects(k.circle, c.circle)) {
            hit = 'behind'
            break
          }
          sk += k.circle.r
          k = k.previous
        }
      } while (j !== k.next)
      // 前侧命中：把 b 推进到那个圆，收紧前链
      if (hit === 'ahead')
        b = j
      else if (hit === 'behind')
        a = k
      else break
      a.next = b
      b.previous = a
    }
    // 放下：新圆插进 a 与 b 之间，再找离原点最近的一对当下一次的起点
    c.previous = a
    c.next = b
    a.next = b.previous = b = c
    let best = score(a)
    // 在整条前链上找离原点最近的相邻一对，作为下一个圆的起点
    for (c = c.next; c !== b; c = c.next) {
      const s = score(c)
      // 比已知最好的更靠近原点
      if (s < best) {
        a = c
        best = s
      }
    }
    b = a.next
  }
  // 前链的最小外接圆就是整组的外接圆：平移到原点
  const front: Circle[] = [b.circle]
  // 收集前链上的圆
  for (c = b.next; c !== b; c = c.next)
    front.push(c.circle)
  const enclosing = packEnclose(front, random)!
  // 整体平移，使外接圆的圆心落在原点
  for (first of circles) {
    first.x -= enclosing.x
    first.y -= enclosing.y
  }
  return enclosing.r
}

/* ---------- 圆堆积 ---------- */

export interface PackOptions<T = unknown> {
  readonly size: readonly [number, number]
  /** 兄弟圆之间的间隙。 */
  readonly padding?: number
  /** 叶子的半径；缺省取聚合值的平方根，整体再缩放进尺寸。给了就不再缩放。 */
  readonly radius?: (node: HierarchyNode<T>) => number
}

/** 圆堆积：叶子半径取 radius 或值的平方根，向上逐层把兄弟圆贴着排开，最后缩放进 size；结果写回 x、y、r。 */
export function pack<T>(root: HierarchyNode<T>, options: PackOptions<T>): HierarchyNode<T> {
  const [dx, dy] = options.size
  // 尺寸必须是非负数
  if (!(dx >= 0) || !(dy >= 0))
    throw invalidArgument('圆堆积的尺寸必须是非负数', { size: options.size })
  // 既没有聚合值、也没给叶子半径：不知道圆多大
  if (root.value == null && !options.radius)
    throw invalidArgument('圆堆积之前先 sum() 或 count() 算出聚合值，或给出叶子的半径', {})
  const padding = Math.max(0, options.padding ?? 0)
  const random = createRandom(PACK_SEED)
  const leafRadius = options.radius ?? ((node: HierarchyNode<T>) => Math.sqrt(node.value ?? 0))
  root.eachBefore((node) => {
    // 叶子的半径
    if (!node.children)
      node.r = Math.max(0, Number(leafRadius(node)) || 0)
  })
  const packChildren = (pad: number, k: number) => (node: HierarchyNode<T>): void => {
    const children = node.children
    // 叶子没有兄弟要排
    if (!children)
      return
    const r = pad * k
    // 有间隙：排之前每个子圆加粗 r，排完再还原，间隙就留在圆与圆之间
    if (r)
      children.forEach((child) => { child.r += r })
    const e = packSiblings(children as Circle[], random)
    // 还原子圆半径
    if (r)
      children.forEach((child) => { child.r -= r })
    node.r = e + r
  }
  const translate = (k: number) => (node: HierarchyNode<T>): void => {
    node.r *= k
    // 非根节点：现有坐标是相对父节点的，换成绝对坐标
    if (node.parent) {
      node.x = node.parent.x + k * node.x
      node.y = node.parent.y + k * node.y
    }
  }
  root.x = dx / 2
  root.y = dy / 2
  // 给了叶子半径：按原始单位直接排，不缩放
  if (options.radius) {
    root.eachAfter(packChildren(padding, 0.5))
    root.eachBefore(translate(1))
  }
  else {
    // 先不带间隙排一次量出整体半径，再按缩放后的像素把间隙换回原始单位重排
    root.eachAfter(packChildren(0, 1))
    root.eachAfter(packChildren(padding, root.r / Math.min(dx, dy)))
    root.eachBefore(translate(Math.min(dx, dy) / (2 * root.r || 1)))
  }
  return root
}
