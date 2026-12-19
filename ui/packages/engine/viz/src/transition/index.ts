/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 过渡：按键把新旧场景对齐成进入 / 更新 / 退出三类轨迹，按几何参数插值而不是插值路径字符串。
// 计时、缓动与减弱动效判断由调用方提供（取自动效包），这里只按经过的毫秒数给出那一帧的场景。

import type { KeyedPoint } from '../interpolate/points'
import type { PathSegment } from '../path'
import type { ArcMark, AreaMark, LineMark, Mark, PathMark, RectMark, Scene, SceneLayer, SymbolMark, TextMark } from '../scene/types'
import { invalidArgument } from '../errors'
import { interpolatePoints } from '../interpolate/points'
import { segmentsPath } from '../path'
import { LAYERS } from '../scene/scene'

export type EnterStyle = 'baseline' | 'center' | 'fade'

export interface TransitionOptions {
  /** 每条轨迹的时长（毫秒），必须为正。 */
  readonly duration: number
  /** 缓动：把 [0, 1] 的线性进度映射成缓动后的进度。 */
  readonly easing: (t: number) => number
  /**
   * 新增标记从哪里来：baseline 柱从基线长出、扇区结束角从起始角增长、面积从基线升起；
   * center 柱从中心展开；fade 只淡入。折线、点、文字、路径总是淡入。缺省 baseline。
   */
  readonly enterFrom?: EnterStyle
  /** 按系列错开的步长（毫秒），至多错开 5 步；同一系列内不错开。缺省 0。 */
  readonly stagger?: number
  /** 减弱动效：几何直接落到终态，只保留淡入淡出。 */
  readonly reducedMotion?: boolean
}

export interface TransitionPlan {
  readonly from: Scene
  readonly to: Scene
  /** 含错开在内的总时长（毫秒）。 */
  readonly total: number
}

const MAX_STAGGER_STEPS = 5

type Lerp = (a: number, b: number, t: number) => number
const lerp: Lerp = (a, b, t) => a + (b - a) * t

/** 标记的「收起」形态：柱收回基线、扇区收成零角、面积落回基线；其余形态只改不透明度。 */
function collapsed(mark: Mark, style: EnterStyle): Mark {
  // 淡入淡出：只改不透明度
  if (style === 'fade')
    return { ...mark, opacity: 0 }
  // 不同的标记各有各的收起方式
  switch (mark.kind) {
    case 'rect': {
      // 不贴基线的独立矩形没有「从哪头长出」：从中心展开
      // 独立矩形没有基线可贴，或指定从中心展开：缩成矩形中心的一个点
      if (style === 'center' || mark.baseline === 'none')
        return { ...mark, x: mark.x + mark.width / 2, y: mark.y + mark.height / 2, width: 0, height: 0 }
      // 柱的方向决定沿哪一根轴长出来；atEnd 表示基线在数值增长方向的末端，收起时贴到那一端
      const vertical = (mark.orientation ?? 'vertical') === 'vertical'
      const atEnd = (mark.baseline ?? (vertical ? 'end' : 'start')) === 'end'
      return vertical
        ? { ...mark, y: atEnd ? mark.y + mark.height : mark.y, height: 0 }
        : { ...mark, x: atEnd ? mark.x + mark.width : mark.x, width: 0 }
    }
    // 扇区：收成零角
    case 'arc':
      return { ...mark, endAngle: mark.startAngle }
    case 'area':
      // 面积：只有 baseline 才落回基线（x0 / y0 是各点的基线值），其余样式只淡入
      if (style !== 'baseline')
        return { ...mark, opacity: 0 }
      return mark.orientation === 'horizontal'
        ? { ...mark, points: mark.points.map(p => ({ ...p, x: p.x0 ?? p.x })) }
        : { ...mark, points: mark.points.map(p => ({ ...p, y: p.y0 ?? p.y })) }
    // 其余种类（折线、符号、文字、路径）只改不透明度
    default:
      return { ...mark, opacity: 0 }
  }
}

interface PlanOptions {
  readonly geometry: boolean
  readonly enterFrom: EnterStyle
}

/**
 * 同类标记之间按参数插值；类型不同时直接取终态。
 * 分组逐个子标记对齐：系列分组里新增的柱照样从基线长出、删掉的柱照样收回基线，减弱动效下子标记照样淡入淡出。
 */
function between(from: Mark, to: Mark, options: PlanOptions): (t: number) => Mark {
  // 不透明度每一帧都插值
  const opacity = (t: number): number => lerp(from.opacity ?? 1, to.opacity ?? 1, t)
  // 分组：子标记递归地按键对齐，分组自己的位置也插值
  if (from.kind === 'group' && to.kind === 'group') {
    const children = planMarks(from.children, to.children, options)
    const move = options.geometry
    return t => ({
      ...to,
      x: move ? lerp(from.x ?? 0, to.x ?? 0, t) : to.x,
      y: move ? lerp(from.y ?? 0, to.y ?? 0, t) : to.y,
      children: children.map(track => track(t)).filter((m): m is Mark => m !== null),
      opacity: opacity(t),
    })
  }
  // 不做几何动画（减弱动效），或前后种类不同：只淡入淡出到终态
  if (!options.geometry || from.kind !== to.kind)
    return t => ({ ...to, opacity: opacity(t) })
  // 同种类按各自的几何参数逐项插值
  switch (to.kind) {
    case 'rect': {
      const a = from as RectMark
      return t => ({
        ...to,
        x: lerp(a.x, to.x, t),
        y: lerp(a.y, to.y, t),
        width: lerp(a.width, to.width, t),
        height: lerp(a.height, to.height, t),
        opacity: opacity(t),
      })
    }
    case 'arc': {
      const a = from as ArcMark
      return t => ({
        ...to,
        cx: lerp(a.cx, to.cx, t),
        cy: lerp(a.cy, to.cy, t),
        innerRadius: lerp(a.innerRadius, to.innerRadius, t),
        outerRadius: lerp(a.outerRadius, to.outerRadius, t),
        startAngle: lerp(a.startAngle, to.startAngle, t),
        endAngle: lerp(a.endAngle, to.endAngle, t),
        opacity: opacity(t),
      })
    }
    case 'symbol': {
      const a = from as SymbolMark
      return t => ({ ...to, x: lerp(a.x, to.x, t), y: lerp(a.y, to.y, t), size: lerp(a.size, to.size, t), opacity: opacity(t) })
    }
    case 'text': {
      const a = from as TextMark
      return t => ({ ...to, x: lerp(a.x, to.x, t), y: lerp(a.y, to.y, t), rotate: lerp(a.rotate ?? 0, to.rotate ?? 0, t), opacity: opacity(t) })
    }
    case 'line':
    case 'area': {
      // 折线与面积：逐点插值，点的增删由插值函数按键对齐
      const points = interpolatePoints((from as LineMark | AreaMark).points, to.points)
      // 终点精确等于新点序，删除的点在这一刻移除
      return t => ({ ...to, points: t >= 1 ? to.points : points(t) as KeyedPoint[], opacity: opacity(t) })
    }
    case 'path': {
      // 按几何参数插值：段数与每段点数都相同才逐点插值并重新生成路径，形状变了只淡变
      const a = (from as PathMark).segments
      const b = to.segments
      // 形状变了（段数或点数不同）：没法逐点插值，只淡变
      if (!a || !b || !sameShape(a, b))
        return t => ({ ...to, opacity: opacity(t) })
      return (t) => {
        // 到终点：直接取终态，不留插值误差
        if (t >= 1)
          return { ...to, opacity: opacity(t) }
        const segments = b.map((segment, i) => ({
          closed: segment.closed,
          points: segment.points.map((point, j) => ({
            x: lerp(a[i]!.points[j]!.x, point.x, t),
            y: lerp(a[i]!.points[j]!.y, point.y, t),
          })),
        }))
        return { ...to, segments, d: segmentsPath(segments), opacity: opacity(t) }
      }
    }
    default:
      return t => ({ ...to, opacity: opacity(t) })
  }
}

/** 两组折线段能否逐点插值：段数、每段点数与闭合与否都相同。 */
function sameShape(a: readonly PathSegment[], b: readonly PathSegment[]): boolean {
  return a.length === b.length && a.every((segment, i) => segment.points.length === b[i]!.points.length && Boolean(segment.closed) === Boolean(b[i]!.closed))
}

/** 一条轨迹：给局部进度 0–1 返回那一刻的标记；null 表示已经移除。 */
type Track = (t: number) => Mark | null

/** 对齐前后两组标记：同键的做更新，新增的做入场，被删的做退场；返回的每条轨迹是一个 0 到 1 的函数，退场结束时给 null（表示移除）。 */
function planMarks(before: readonly Mark[], after: readonly Mark[], options: PlanOptions): Track[] {
  // 按键建索引：旧标记按键查，新标记的键用来判断谁被删了
  const previous = new Map(before.map(mark => [mark.key, mark]))
  const next = new Set(after.map(mark => mark.key))
  const tracks: Track[] = after.map((mark) => {
    const old = previous.get(mark.key)
    // 新分组当作从空分组更新过来：分组本身不淡入，子标记各按自己的方式进场
    const origin = old ?? (mark.kind === 'group' ? { ...mark, children: [] } : null)
    // 旧的里有同键标记：做更新，到终点直接用新标记本身
    if (origin) {
      const step = between(origin, mark, options)
      return t => (t >= 1 ? mark : step(t))
    }
    // 新增标记入场：减弱动效、折线、符号、文字、路径只淡入，其余按 enterFrom 从基线或中心长出
    const style: EnterStyle = !options.geometry || mark.kind === 'line' || mark.kind === 'symbol' || mark.kind === 'text' || mark.kind === 'path'
      ? 'fade'
      : options.enterFrom
    const step = between(collapsed(mark, style), mark, { ...options, geometry: true })
    return t => (t >= 1 ? mark : step(t))
  })
  // 旧的里有、新的里没有的标记：做退场
  for (const mark of before) {
    if (next.has(mark.key))
      continue
    // 退场：收回基线（或原地）并淡出，期间不可命中；到终点时移除。分组让子标记各自退场
    const target = mark.kind === 'group'
      ? { ...mark, children: [] }
      : options.geometry ? { ...collapsed(mark, options.enterFrom === 'center' ? 'center' : 'baseline'), opacity: 0 } : { ...mark, opacity: 0 }
    const step = between(mark, target, options)
    tracks.push(t => (t >= 1 ? null : { ...step(t), exiting: true }))
  }
  return tracks
}

/** 标记所属的系列：分组取第一个带数据的子标记。 */
function seriesOf(mark: Mark | null): string | undefined {
  // 没有标记
  if (!mark)
    return undefined
  // 标记自己带系列标识
  if (mark.datum?.seriesId !== undefined)
    return mark.datum.seriesId
  // 分组：取第一个能找到系列的子标记
  if (mark.kind === 'group') {
    for (const child of mark.children) {
      const id = seriesOf(child)
      if (id !== undefined)
        return id
    }
  }
  return undefined
}

const evaluators = new WeakMap<TransitionPlan, (elapsed: number) => Scene>()

/** 由新旧两个场景得出过渡计划。 */
export function planTransition(previous: Scene, next: Scene, options: TransitionOptions): TransitionPlan {
  const { duration, easing, enterFrom = 'baseline', stagger = 0, reducedMotion = false } = options
  if (!(duration > 0) || !Number.isFinite(duration))
    throw invalidArgument('过渡时长必须是正的有限数', { duration })
  if (!(stagger >= 0) || !Number.isFinite(stagger))
    throw invalidArgument('错开步长必须是非负有限数', { stagger })

  // 系列按在新场景里首次出现的次序错开；分组按它里面的系列算
  const seriesOrder = new Map<string, number>()
  // 系列按首次出现的次序编号，错开出场用；新场景里的先编，再编只在旧场景里有的
  for (const layer of LAYERS) {
    for (const mark of [...next.layers[layer], ...previous.layers[layer]]) {
      const id = seriesOf(mark)
      if (id !== undefined && !seriesOrder.has(id))
        seriesOrder.set(id, seriesOrder.size)
    }
  }
  // 某条轨迹的起始延迟：减弱动效或没有系列归属的不延迟，否则按系列序号乘错开步长（序号有上限）
  const delayOf = (mark: Mark | null): number => {
    const id = seriesOf(mark)
    return reducedMotion || id === undefined ? 0 : Math.min(seriesOrder.get(id) ?? 0, MAX_STAGGER_STEPS - 1) * stagger
  }
  // 最晚一个系列的延迟：总时长要把它算上
  const maxDelay = reducedMotion ? 0 : Math.min(Math.max(0, seriesOrder.size - 1), MAX_STAGGER_STEPS - 1) * stagger
  const total = duration + maxDelay

  // 每个图层各算一组轨迹与各自的延迟
  const layers = LAYERS.map((layer) => {
    const tracks = planMarks(previous.layers[layer], next.layers[layer], { geometry: !reducedMotion, enterFrom })
    const delays = tracks.map(track => delayOf(track(0)))
    return { layer, tracks, delays }
  })

  const plan: TransitionPlan = Object.freeze({ from: previous, to: next, total })
  // 按经过的时间求场景：整体进度 frame 取 0 到 1
  evaluators.set(plan, (elapsed) => {
    const frame = Math.min(1, Math.max(0, elapsed / total))
    const built = {} as Record<SceneLayer, Mark[]>
    // 每个图层逐条轨迹求值
    for (const { layer, tracks, delays } of layers) {
      built[layer] = []
      tracks.forEach((track, i) => {
        // 轨迹自己的进度：扣掉延迟再除以时长；没到点是 0，过了是 1
        const local = Math.min(1, Math.max(0, (elapsed - (delays[i] as number)) / duration))
        // 缓动只用在中途，终点精确取 1
        const mark = track(local >= 1 ? 1 : easing(local))
        // 轨迹给 null 表示这个标记已移除
        if (mark)
          built[layer].push(mark)
      })
    }
    return Object.freeze({
      version: next.version,
      frame,
      layers: Object.freeze({ back: Object.freeze(built.back), data: Object.freeze(built.data), front: Object.freeze(built.front) }),
      bounds: next.bounds,
    })
  })
  return plan
}

/** 经过 elapsed 毫秒时的场景；到达总时长后返回新场景本身。 */
export function sceneAt(plan: TransitionPlan, elapsed: number): Scene {
  const evaluate = evaluators.get(plan)
  // 不是 planTransition 的产物
  if (!evaluate)
    throw invalidArgument('不是 planTransition 得出的过渡计划', {})
  // 时间不是数
  if (Number.isNaN(elapsed))
    throw invalidArgument('经过的时间必须是数', { elapsed })
  // 过了总时长就是新场景本身，否则按计划求值
  return elapsed >= plan.total ? plan.to : evaluate(elapsed)
}
