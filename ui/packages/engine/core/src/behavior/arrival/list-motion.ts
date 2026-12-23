/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 列表动效：条目的到达、离场与换位。
//
// 条目由宿主增删（框架的列表渲染、作者脚本），库不拥有它们的卸载时机。离场时在原处放一个它的替身：
// 绝对定位在原来的排布位上、不占位、不可交互，身上的退场动画播完再移除——宿主照常删节点，
// 不必为退场改渲染。同一批变更里留下来、排布位变了的条目，先按旧位置反向补偿，再交给皮肤的 translate
// 过渡回到新位置。到达的规则与 trackArrivals 相同：首帧就在的不播进场，之后同一批新到的按到达顺序错开。
//
// 时长与曲线全部在皮肤里：进场、退场是关键帧，换位是 translate 过渡；减弱动效由令牌收敛，这里不读时间。
// 条目的 translate 另有用途（标签带整体位移）、过渡清单又归别处（家族配方）时，换位改走 transform 上的一段
// Web 动画（glideBy），时长与曲线从元素读 move / continuous 令牌，与同一元素上的 CSS 过渡同步。

import type { TrackArrivalsOptions } from './track-arrivals'
import { animate, readMotion } from '@xihan-ui/motion'
import { attachCssExit, createPresence } from '../presence'
import { INSTANT_ATTR, STAGGER_CAP, STAGGER_INDEX_PROPERTY } from './track-arrivals'

/** 离场替身的状态：皮肤把退场关键帧写在它的 `[data-state='closed']` 下。 */
const DEPARTING_STATE = 'closed'

/**
 * 离场替身的标记，插进文档之前写上。替身里克隆出来的库内元素是新实例，见到它就不接线、不重建标准结构，
 * 原样留着克隆时的子节点与表单值播完退场。
 */
export const GHOST_ATTR = 'data-xh-ghost'

/** 离场替身身上要摘掉的属性：id 与表单名会和留下来的条目撞车，data-xh-part 会让作者脚本与元素把它当成在场的部件。 */
const DETACHED_ATTRS = ['id', 'name', 'data-xh-part'] as const

/** 条目的排布位：相对 offsetParent，不受祖先缩放、自身位移与滚动影响。 */
interface Slot {
  left: number
  top: number
  width: number
  height: number
  parent: Element | null
}

/** 记下条目此刻的排布位：相对 offsetParent 的位置与尺寸，换位时拿它与新位置比较。 */
function slotOf(el: HTMLElement): Slot {
  return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, parent: el.offsetParent }
}

/** 计算样式里正在生效的 translate（上一段换位的过渡还没走完时不为零）。 */
function currentTranslate(el: HTMLElement, win: Window): [number, number] {
  const value = win.getComputedStyle(el).translate
  // 没有 translate（none）：当前没有补偿位移
  if (!value || value === 'none')
    return [0, 0]
  const [x = '0', y = '0'] = value.split(/\s+/)
  return [Number.parseFloat(x) || 0, Number.parseFloat(y) || 0]
}

/** 一条换了位的条目：此刻的排布位，以及从旧位置看过来的位移（旧减新）。 */
interface Move {
  el: HTMLElement
  to: Slot
  dx: number
  dy: number
}

/** 滚动列表此刻露出的那一段内容，与条目的排布位同一坐标系；不滚动的那一轴不设界。 */
interface View {
  root: Element
  left: number
  top: number
  right: number
  bottom: number
}

/** 量容器露出的那一段；容器两轴都不滚动时返回 null，条目不分看不看得见。 */
function viewOf(container: Element, win: Window): View | null {
  const style = win.getComputedStyle(container)
  const scrolls = (overflow: string): boolean => overflow === 'auto' || overflow === 'scroll'
  const x = scrolls(style.overflowX)
  const y = scrolls(style.overflowY)
  // 两轴都不滚动：露多少由外面决定，这里不判
  if (!x && !y)
    return null
  return {
    root: container,
    left: x ? container.scrollLeft : Number.NEGATIVE_INFINITY,
    top: y ? container.scrollTop : Number.NEGATIVE_INFINITY,
    right: x ? container.scrollLeft + container.clientWidth : Number.POSITIVE_INFINITY,
    bottom: y ? container.scrollTop + container.clientHeight : Number.POSITIVE_INFINITY,
  }
}

/** 条目从偏开 (x, y) 处走到排布位，这一路会不会露出来；位移为零即问它原地露没露。 */
function inView(view: View | null, slot: Slot, x = 0, y = 0): boolean {
  // 没有界，或排布位不是相对这个容器量的：按看得见算
  if (!view || slot.parent !== view.root)
    return true
  return slot.left + Math.min(0, x) <= view.right
    && slot.left + slot.width + Math.max(0, x) >= view.left
    && slot.top + Math.min(0, y) <= view.bottom
    && slot.top + slot.height + Math.max(0, y) >= view.top
}

/**
 * 整批反向补偿再交给过渡：把条目按各自的位移推回旧位置并关掉过渡，提交这一帧样式后一起撤掉，
 * 皮肤里条目的 translate 过渡把它们带回新位置；上一段没走完的从当前位置接着走。正在播关键帧的条目不补偿：
 * 关键帧写的也是 translate，内联的补偿会被它盖掉。从头到尾都在可视范围之外的直接落到新位置。
 *
 * 读与写分开成批做：逐条「写完就读」每条都要重算一遍整页样式，条目一多就卡住页面。
 * 返回这一批里有没有条目挪了位置（正在播关键帧的不算）。
 */
function shiftAll(moves: readonly Move[], win: Window, view: View | null = null): boolean {
  let moved = false
  const shifts: Array<{ el: HTMLElement, x: number, y: number, translate: string, transition: string }> = []
  // 先读：谁在播关键帧、上一段走到哪儿、原来写着什么内联值
  for (const { el, to, dx, dy } of moves) {
    // 正在播进退场关键帧：补偿会被盖掉，放弃
    if (el.getAnimations?.().some(animation => 'animationName' in animation && animation.playState === 'running'))
      continue
    moved = true
    const [cx, cy] = currentTranslate(el, win)
    const x = dx + cx
    const y = dy + cy
    // 一路都看不见：不起过渡
    if (!inView(view, to, x, y))
      continue
    shifts.push({ el, x, y, translate: el.style.getPropertyValue('translate'), transition: el.style.getPropertyValue('transition') })
  }
  // 再写：一起推回旧位置
  for (const { el, x, y } of shifts) {
    el.style.setProperty('transition', 'none')
    el.style.setProperty('translate', `${x}px ${y}px`)
  }
  // 提交：让反向补偿这一帧先生效，撤掉之后的变化才会走过渡。第一条读下去整批都已算好，后面的只是取值
  for (const { el } of shifts)
    void win.getComputedStyle(el).translate
  // 最后一起撤：原来有内联值的还原，没有的整条摘掉，过渡由此开始
  for (const { el, translate, transition } of shifts) {
    restore(el, 'translate', translate)
    restore(el, 'transition', transition)
  }
  return moved
}

/** 把内联属性还原成原来的值；原来没写过就摘掉。 */
function restore(el: HTMLElement, name: string, value: string): void {
  // 原来写着值：写回去
  if (value)
    el.style.setProperty(name, value)
  else el.style.removeProperty(name)
}

/**
 * 替身的公共标记，插进文档之前调用：摘掉整棵子树上的 id、表单名与 `data-xh-part`，标上 `inert`、`aria-hidden`
 * 与 {@link GHOST_ATTR}。列表离场与密集展开的收起共用
 */
export function markGhost(el: HTMLElement): void {
  // 整棵子树逐个节点摘掉 DETACHED_ATTRS 里列的属性
  for (const node of [el, ...el.querySelectorAll('*')]) {
    for (const name of DETACHED_ATTRS)
      node.removeAttribute(name)
  }
  el.removeAttribute(INSTANT_ATTR)
  el.setAttribute('inert', '')
  el.setAttribute('aria-hidden', 'true')
  el.setAttribute(GHOST_ATTR, '')
}

/** 在别处放下的替身（密集展开收起时的子层替身）连同里面的一切都不算条目。 */
function inGhost(el: Element): boolean {
  return el.closest(`[${GHOST_ATTR}]`) !== null
}

/** 按文档顺序排序的比较函数：b 在 a 之后返回 -1，否则返回 1。 */
function byDocumentOrder(a: Element, b: Element): number {
  return a.compareDocumentPosition(b) & 4 /* DOCUMENT_POSITION_FOLLOWING */ ? -1 : 1
}

/**
 * 离场条目的替身：同样的结构与属性，表单控件带上此刻的值（cloneNode 只复制 attribute）。
 * 放回去的是替身而不是原节点：原节点仍归宿主处置——Web Components 会在下一轮接线时撤掉它身上库写的属性，
 * 框架也可能在别处复用它；替身谁都不认识，退场播到结束不会被中途改写。
 * 替身带 {@link GHOST_ATTR}：里面克隆出来的库内元素是新实例，见到它就不接线，原样留着克隆时的子节点与值。
 */
function standIn(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement
  const from = source.querySelectorAll('input, textarea, select')
  const to = copy.querySelectorAll('input, textarea, select')
  from.forEach((control, index) => {
    const target = to[index]
    // select 按选中下标复制；其余输入类控件复制 value 与 checked
    if (target instanceof HTMLSelectElement && control instanceof HTMLSelectElement) {
      target.selectedIndex = control.selectedIndex
    }
    else if (target && 'value' in target && 'value' in control) {
      ;(target as HTMLInputElement).value = (control as HTMLInputElement).value
      ;(target as HTMLInputElement).checked = (control as HTMLInputElement).checked
    }
  })
  return copy
}

/** 一条要放替身的离场条目：原节点、原父级、原来紧跟在后面的节点与离开前的排布位。 */
interface Departure {
  el: HTMLElement
  parent: Node
  next: Node | null
  slot: Slot
}

/** 正在走的换位动画：同一条目再换一次位时先取它此刻的位移，再撤掉。 */
const glides = new WeakMap<Element, { cancel: () => void }>()

/** transform 此刻叠出的平移（在途的换位动画算进去）；没有平移为 [0, 0]。 */
function currentShift(el: HTMLElement, win: Window): [number, number] {
  const value = win.getComputedStyle(el).transform
  // 没有 transform：无位移
  if (!value || value === 'none')
    return [0, 0]
  const m = value.match(/^matrix\((.+)\)$/)
  // 不是 2D 矩阵写法：当作没有位移
  if (!m)
    return [0, 0]
  const parts = m[1]!.split(',').map(Number)
  return [parts[4] || 0, parts[5] || 0]
}

/**
 * 备好一段换位，先读后写分成两半：这里只读在途的位移与时长曲线，返回的函数才撤掉上一段、起播新的一段。
 * 一批条目先逐个备好、再逐个起播，读写就不会交错。
 */
function planGlide(el: HTMLElement, dx: number, dy: number, win: Window): () => void {
  const [cx, cy] = glides.has(el) ? currentShift(el, win) : [0, 0]
  const x = dx + cx
  const y = dy + cy
  const motion = readMotion(el)
  const duration = motion.duration('move')
  const easing = motion.easingCss('continuous')
  return () => {
    glides.get(el)?.cancel()
    glides.delete(el)
    // 补偿后没有位移：不用走
    if (x === 0 && y === 0)
      return
    const handle = animate(el, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration, easing })
    glides.set(el, handle)
    void handle.finished.then(() => {
      // 播完后摘掉登记；若已被新的一段顶替，就保留新的
      if (glides.get(el) === handle)
        glides.delete(el)
    })
  }
}

/**
 * 一段换位：条目从相对当前排布位的 (dx, dy) 沿 transform 回到原处。时长与曲线读元素上的 move / continuous 令牌
 * （作者对槽的覆盖与容器上的 data-motion 一并生效），减弱动效下直接到位；上一段还没走完时从它此刻的位移接着走。
 * 走 transform 而不是 translate：条目的 translate 另有用途时（标签带整体位移）两者叠加、互不覆盖。
 */
export function glideBy(el: HTMLElement, dx: number, dy: number): void {
  const win = el.ownerDocument.defaultView
  // 元素不在带 Window 的文档里：无从动画
  if (!win)
    return
  planGlide(el, dx, dy, win)()
}

/**
 * 按条目此前在屏幕上的位置换位：一次重新排布（宿主重排了顺序、撤掉了拖动时写的位移）之后调用，
 * 条目从 from 的位置沿 transform 回到它此刻的排布位。量的是边框盒的屏幕矩形，from 由调用方在排布变化之前量下。
 */
export function glideFrom(el: HTMLElement, from: { left: number, top: number }): void {
  const win = el.ownerDocument.defaultView
  // 元素不在带 Window 的文档里：无从动画
  if (!win)
    return
  const [cx, cy] = glides.has(el) ? currentShift(el, win) : [0, 0]
  const rect = el.getBoundingClientRect()
  glideBy(el, from.left - (rect.left - cx), from.top - (rect.top - cy))
}

/** 一批到达：按给定顺序排号，撤掉首帧标记。 */
function arrive(batch: readonly Element[]): void {
  batch.forEach((el, index) => {
    el.removeAttribute(INSTANT_ATTR)
    ;(el as HTMLElement).style.setProperty(STAGGER_INDEX_PROPERTY, String(Math.min(index, STAGGER_CAP)))
  })
}

/**
 * 盯住容器里条目的到达、离场与换位，返回停止的函数（停止时还在播退场的节点立即移除）。
 *
 * - 到达：同 {@link trackArrivals}。同一批里被删掉又插回来的已知条目是换位，不算到达。
 * - 离场：条目被移出文档时，在原父级的原位置放一个它的替身：摘掉 id、表单名与 `data-xh-part`，标上 `inert`、
 *   `aria-hidden` 与 `data-state="closed"`，绝对定位在原来的排布位；身上实际起播的退场动画播完即移除，
 *   没有就当场移除。容器本身被卸下时不放。
 * - 换位：留下来的条目排布位变了，先写反向的 translate 并关掉过渡，提交这一帧样式后撤掉，
 *   皮肤里条目的 translate 过渡把它带回新位置；上一段没走完时从当前位置接着走。正在播关键帧的条目不补偿。
 * - 容器自己滚动时，滚在可视范围外的条目不补偿换位、也不放替身，直接落定。
 *
 * 排布位在每批变更之后、以及容器或任一条目尺寸变化时重量一次。离场节点按原来的 offsetParent 定位，
 * 容器应是定位元素。
 */
export interface TrackListMotionOptions extends TrackArrivalsOptions {
  /**
   * 离场时放不放替身（缺省放）。条目自己带退场、播完才由宿主移除的集合（通知卡片）传 false：
   * 此时只做到达与换位，被移除的条目直接离开，留下来的条目从旧排布位过渡到新排布位。
   */
  depart?: boolean
  /**
   * 留下来的条目换位时补不补偿（缺省补）。条目的位置另有一套测量自己排、自己过渡的集合（通知叠成的一摞：
   * 层深位移与收拢比例由叠摞测量写进私有槽）传 false：此时只做到达与离场替身，两套位移不会叠在一起打架。
   * 给函数时每批变更现问一次：这一批的换位另有别处负责（拖动排序放下后由它把各项滑进新位置）时返回 false，
   * 这一批不补偿，到达与离场照常。
   */
  reflow?: boolean | (() => boolean)
  /**
   * 条目外面包着作者节点、宿主删的是外壳时传 true（Web Components 的卡片元素：作者摘掉的是
   * `<xh-notification-item>`，条目是它里面的部件）：被删节点里面的条目同样放离场替身，替身放在外壳原来的位置；
   * 外壳里的部件升级后才写上 data-scope / data-part，身份写上、这时才匹配上的条目同样算新到。
   * 缺省不认，整列整块撤掉的集合（级联的一列）不会因此冒出一列替身，首屏内容也不会被当成新到。
   */
  wrapped?: boolean
  /**
   * 条目被删时是不是已经在播自己的退场、或已经播完（通知卡片的 dismissing / unmounted）：是就不放替身。
   * 自己带退场的条目播完常与宿主删节点落在同一次渲染里——还没来得及藏起就被删了，不认这一位会再放一个替身重播一遍。
   */
  exiting?: (el: HTMLElement) => boolean
  /**
   * 换位走哪一路（缺省 translate）：translate 交给皮肤里条目的 translate 过渡；transform 由 glideBy 播一段
   * Web 动画，给 translate 另有用途、过渡清单又归别处的条目用（Tabs 的标签：标签带整体位移占着 translate）。
   */
  channel?: 'translate' | 'transform'
  /** 一批变更里有条目换了位时回调（排布位已重量）：跟着条目走的东西（Tabs 的指示条）据此一起滑过去。 */
  onReflow?: () => void
  /**
   * 这一批变更播不播（缺省播）。每批变更现问一次，返回 false 时新到的条目标上首帧标记直接呈现，
   * 不放离场替身、不补偿换位，只重量排布位。只在某类操作带来的增删上播的集合用它：树形表格只在展开、收起子行时播，
   * 排序、换页与刷新换来的整批行直接呈现
   */
  enabled?: () => boolean
}

/**
 * 盯住容器里条目的到达、换位与离场，返回停止函数。
 * 开始时按 initial 处理已有条目：为 arrive 时算第一批到达，否则打 data-instant 直接呈现。
 * 之后每一批 DOM 变更里：新插进来或重新露出的条目按文档顺序到达；留下来的已知条目排布位变了就反向补偿换位；
 * 被卸下的已知条目在原处放一份替身，播完退场再移除。ResizeObserver 负责尺寸变化后重新量排布位。
 * 停止函数断开全部观察，并立刻收掉还在播的替身。
 */
export function trackListMotion(container: Element, options: TrackListMotionOptions): () => void {
  const { item } = options
  const placeholders = options.depart ?? true
  const reflowOption = options.reflow ?? true
  const compensate = (): boolean => (typeof reflowOption === 'function' ? reflowOption() : reflowOption)
  const wrapped = options.wrapped ?? false
  const channel = options.channel ?? 'translate'
  const win = container.ownerDocument.defaultView
  const departing = new WeakSet<Element>()
  const ghosts = new Set<() => void>()
  let slots = new Map<HTMLElement, Slot>()

  const items = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>(item)].filter(el => !departing.has(el) && !inGhost(el))

  const Resize = win?.ResizeObserver
  const resizer = typeof Resize === 'function' ? new Resize(() => measure()) : null
  resizer?.observe(container)

  /** 重量排布位；藏起来的条目不记，重新露出来时算到达。 */
  function measure(): void {
    const next = new Map<HTMLElement, Slot>()
    // 逐个量当前的排布位
    for (const el of items()) {
      // 没有 offsetParent：藏着或不占盒，不记，重新露出来时按到达算
      if (el.offsetParent === null)
        continue
      next.set(el, slotOf(el))
      // 第一次记下的条目开始观察尺寸
      if (!slots.has(el))
        resizer?.observe(el)
    }
    // 上一轮记着、这一轮没有的条目（卸下或藏起）：停止观察尺寸
    for (const el of slots.keys()) {
      if (!next.has(el))
        resizer?.unobserve(el)
    }
    slots = next
  }

  const present = items()
  // 首批条目：initial 为 arrive 时算第一批到达播进场，否则打 data-instant 直接呈现
  if (options.initial === 'arrive')
    arrive(present)
  else present.forEach(el => el.setAttribute(INSTANT_ATTR, ''))
  measure()

  const Observer = win?.MutationObserver
  // 没有 Window 或 MutationObserver：不盯增删，只保留尺寸观察
  if (!win || typeof Observer !== 'function')
    return () => resizer?.disconnect()

  /**
   * 换位：留下来的已知条目从旧排布位过渡到新排布位，有条目挪了位置返回 true。
   * translate 通道整批反向补偿；transform 通道由 glideBy 沿 transform 走一段，与进退场关键帧的 translate / scale 叠加、
   * 互不覆盖，进场还没播完的条目照样跟着挪，不会原地一跳。
   */
  function reflow(view: View | null): boolean {
    const moves: Move[] = []
    // 逐个比对新旧排布位，挪了位置的记下来
    for (const [el, from] of slots) {
      // 已离开文档、正在离场或不在容器里的：不是留下来的条目
      if (!el.isConnected || departing.has(el) || !container.contains(el))
        continue
      const to = slotOf(el)
      const dx = from.left - to.left
      const dy = from.top - to.top
      // 参照父级没换（同一坐标系）且真有位移才算换位
      if (to.parent === from.parent && (dx !== 0 || dy !== 0))
        moves.push({ el, to, dx, dy })
    }
    if (channel === 'translate')
      return shiftAll(moves, win!, view)
    // transform 通道：先全部备好，再一起起播
    const plans = moves.map(({ el, dx, dy }) => planGlide(el, dx, dy, win!))
    plans.forEach(play => play())
    return moves.length > 0
  }

  /** 在原处放一个离场条目的替身，返回替身；此时还没接退场动画。 */
  function placeGhost({ el: source, parent, next, slot }: Departure): HTMLElement {
    const el = standIn(source)
    departing.add(el)
    markGhost(el)
    el.setAttribute('data-state', DEPARTING_STATE)
    el.style.setProperty('position', 'absolute')
    el.style.setProperty('left', `${slot.left}px`)
    el.style.setProperty('top', `${slot.top}px`)
    el.style.setProperty('width', `${slot.width}px`)
    el.style.setProperty('height', `${slot.height}px`)
    el.style.setProperty('margin', '0')
    el.style.setProperty('box-sizing', 'border-box')
    el.style.setProperty('pointer-events', 'none')
    parent.insertBefore(el, next !== null && next.parentNode === parent ? next : null)
    return el
  }

  /** 离场：替身全部放回原处，再逐个接上退场动画，播完移除。先放完再接，认动画只重算一次样式。 */
  function depart(batch: readonly Departure[]): void {
    const placed = batch.map(placeGhost)
    // 没有退场动画的替身先记下，全部认完再一起摘，免得边摘边读
    const idle: Array<() => void> = []
    let sampling = true
    for (const el of placed) {
      let finish = (): void => {}
      const presence = createPresence({
        open: true,
        // 退场播完、不再渲染时收掉替身
        onRenderedChange: (rendered) => {
          // 还在渲染就不管，渲染结束才收
          if (rendered)
            return
          // 当场就结束的（身上没有退场动画）留到这一批认完
          if (sampling)
            idle.push(finish)
          else finish()
        },
      })
      const detach = attachCssExit(el, presence, { win: win! })
      finish = () => {
        ghosts.delete(finish)
        detach()
        presence.dispose()
        el.remove()
      }
      ghosts.add(finish)
      presence.update(false)
    }
    sampling = false
    idle.forEach(finish => finish())
  }

  const observer = new Observer((records) => {
    const added = new Set<HTMLElement>()
    const revealed = new Set<HTMLElement>()
    const removed: Array<{ el: HTMLElement, parent: Node, next: Node | null }> = []
    // 把 node 自己以及子孙里匹配条目选择器的元素收进 into
    const collect = (node: Node, into: Set<HTMLElement>): void => {
      // 不是元素节点
      if (node.nodeType !== 1)
        return
      const el = node as HTMLElement
      // 已在离场或本身是替身的：不再当新到
      if (departing.has(el) || inGhost(el))
        return
      // 自己匹配条目选择器
      if (el.matches(item))
        into.add(el)
      // 子孙里匹配的也收（一整块外壳插进来时）
      for (const inner of el.querySelectorAll<HTMLElement>(item))
        into.add(inner)
    }
    // 逐条处理变更记录：节点增删分新到与离场候选；hidden 被撤掉算重新露出；部件身份晚到算新到
    for (const record of records) {
      // 节点增删
      if (record.type === 'childList') {
        record.addedNodes.forEach(node => collect(node, added))
        // 回调时被删的节点已经离开文档：带祖先限定的条目选择器（某一摞里的卡片）在它身上匹配不上，
        // 先按上一轮量过排布位的已知条目认，没量过的再看选择器
        record.removedNodes.forEach((node) => {
          // 已在离场、或本身是替身的节点被卸下：忽略
          if (node.nodeType !== 1 || departing.has(node as Element) || (node as Element).hasAttribute(GHOST_ATTR))
            return
          const el = node as HTMLElement
          // 已知条目（量过排布位）或匹配条目选择器的：记作离场候选
          if (slots.has(el) || el.matches(item)) {
            removed.push({ el, parent: record.target, next: record.nextSibling })
            return
          }
          // 删的是包着条目的外壳：里面的已知条目替它离场
          if (wrapped) {
            // 删的是外壳：里面包着的已知条目逐个替它离场
            for (const known of slots.keys()) {
              if (el.contains(known))
                removed.push({ el: known, parent: record.target, next: record.nextSibling })
            }
          }
        })
      }
      else if (record.attributeName === 'hidden') {
        // hidden 从有到无：条目重新露出，当作到达
        if (record.oldValue !== null && !(record.target as Element).hasAttribute('hidden'))
          collect(record.target, revealed)
      }
      // 部件身份晚到（只在 wrapped 时盯）：Web Components 的作者节点插进来时还没有 data-scope / data-part，
      // 升级后才写上，插入那一轮选择器认不出它；身份写上、这时才匹配上的条目算新到
      else if (wrapped) {
        collect(record.target, added)
      }
    }

    // 到达：新插进来的（换位的已知条目除外）与重新露出来的
    const fresh = [...added].filter(el => !slots.has(el))
    const arrived = [...new Set([...fresh, ...revealed])]
      .filter(el => el.isConnected && container.contains(el) && !el.closest('[hidden]'))
      .sort(byDocumentOrder)
    // 这一批不播：新到的直接呈现，不放替身、不补偿换位
    if (options.enabled?.() === false) {
      fresh.forEach(el => el.setAttribute(INSTANT_ATTR, ''))
      measure()
      return
    }
    arrive(arrived)

    // 滚动列表露出的那一段：看不见的条目不补偿换位、不放替身。transform 通道的条目另带一段 translate，
    // 排布位说不准它露没露，不设界
    const view = channel === 'translate' ? viewOf(container, win) : null
    // 换位：留下来的已知条目（位置另有测量负责的集合不补偿）
    const reflowed = compensate() && reflow(view)

    // 新到的条目跟着离它最近、正在换位途中的那一个一起走（transform 通道）：新条目一插进来就在终点，
    // 它前面那个还在从旧位置往终点滑，不跟着走就会叠在一起——贴底的一列每来一条、贴顶的一列满员挤掉最旧那条时都这样。
    // 认的是「途中」而不只是这一批换了位的：Web Components 的条目身份晚一轮才写上，认出它时邻居的换位已经起步。
    // 起点取那个条目此刻的整段补偿，两者一路保持原来的间距；translate 通道下新到的条目正播进场关键帧，照旧不补偿
    if (channel === 'transform' && arrived.length > 0) {
      const order = items()
      // 逐个新到条目找最近的、正在滑动的邻居：先找它前面的（由近及远），再找后面的
      for (const el of arrived) {
        const at = order.indexOf(el)
        const near = [...order.slice(0, at).reverse(), ...order.slice(at + 1)]
        const lead = near.find(other => glides.has(other) && other.offsetParent === el.offsetParent)
        // 没有在途的邻居：不用带
        if (!lead)
          continue
        const [x, y] = currentShift(lead, win)
        glideBy(el, x, y)
      }
    }

    // 离场：回调时已不在文档里的已知条目；同一批里被挪了位置的还在文档里，算换位
    if (placeholders && container.isConnected) {
      const leaving: Departure[] = []
      // 逐个筛离场候选
      for (const { el, parent, next } of removed) {
        const slot = slots.get(el)
        // 量过排布位、回调时确已离开文档、原父级仍在容器里、宿主没说它在自己的退场里、原处看得见：才放替身
        if (slot && !el.isConnected && parent.isConnected && container.contains(parent) && !options.exiting?.(el) && inView(view, slot))
          leaving.push({ el, parent, next, slot })
      }
      depart(leaving)
    }

    measure()
    // 有条目换了位：通知调用方
    if (reflowed)
      options.onReflow?.()
  })
  // 包着作者节点的集合另盯部件身份：首屏的条目同样晚一轮写上身份，不包外壳的集合不盯，免得把首屏内容当成新到播进场
  const watched = wrapped ? ['hidden', 'data-scope', 'data-part'] : ['hidden']
  observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: watched, attributeOldValue: true })

  return () => {
    observer.disconnect()
    resizer?.disconnect()
    // 停止时把还在播的替身全部收掉
    for (const finish of ghosts)
      finish()
  }
}

export interface TrackReorderOptions {
  /** 条目选择器：容器里匹配它的元素算一个条目，可以不是直接子节点，也可以隔着几层嵌套。 */
  item: string
  /**
   * 条目的身份。宿主换位时可能重建节点（框架把换了父的节点卸掉再挂一个新的），按身份才认得回同一个条目；
   * 缺省按元素本身认。
   */
  key?: (el: HTMLElement) => string | null
}

/** 条目相对容器的排布位：沿 offsetParent 链累加到容器（或容器之外的第一个定位祖先）为止。 */
interface LayoutPoint {
  x: number
  y: number
  ref: Element | null
}

/** 条目相对容器的排布位：沿 offsetParent 链累加到容器为止，同时返回链尾的参照元素，用来判断两次量的是不是同一个坐标系。 */
function layoutPoint(el: HTMLElement, container: Element): LayoutPoint {
  let x = el.offsetLeft
  let y = el.offsetTop
  let ref = el.offsetParent
  // 一路向上累加，直到链尾不是元素、是容器本身，或已跑出容器
  while (ref instanceof HTMLElement && ref !== container && container.contains(ref)) {
    x += ref.offsetLeft
    y += ref.offsetTop
    ref = ref.offsetParent
  }
  return { x, y, ref }
}

/**
 * 盯住下一次换位：先记下条目此刻的排布位，等宿主下一批增删了条目的 DOM 变更，按身份把排布位变了的条目
 * 反向补偿、交给皮肤的 translate 过渡带回新位置，随即停止。只管换位，不播到达与离场。
 *
 * 用在「一次提交之后由宿主重排」的集合上（树与表格的拖放落下）：库只发换位意图，写回归宿主，
 * 宿主什么时候重渲库不知道，于是盯住容器等那一批变更。排布位沿 offsetParent 链累加到容器，
 * 条目换了父（嵌套的层级之间）也量得出位移；不在同一参照系里的条目不补偿。
 * 返回停止的函数：宿主没有写回时，由调用方在下一次提交前或卸载时停掉。
 */
export function trackReorder(container: Element, options: TrackReorderOptions): () => void {
  const win = container.ownerDocument.defaultView
  const Observer = win?.MutationObserver
  // 没有 Window 或 MutationObserver：不盯，返回空的停止函数
  if (!win || typeof Observer !== 'function')
    return () => {}
  const identity = options.key
  // 只认最外层的条目：条目里嵌着的条目（表格详情行里的另一张表）随外层一起走，各补一次就走了两倍的路
  const outermost = (el: HTMLElement): boolean => {
    const outer = el.parentElement?.closest(options.item)
    return outer == null || !container.contains(outer)
  }
  const items = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>(options.item)].filter(el => el.offsetParent !== null && outermost(el) && !inGhost(el))
  const keyOf = (el: HTMLElement): unknown => (identity ? identity(el) : el)

  const before = new Map<unknown, LayoutPoint>()
  // 先记下每个条目此刻的排布位
  for (const el of items()) {
    const key = keyOf(el)
    // 取不到身份的条目不记
    if (key != null)
      before.set(key, layoutPoint(el, container))
  }

  const touchesItems = (nodes: NodeList): boolean => [...nodes].some(node =>
    node.nodeType === 1 && !(node as Element).hasAttribute(GHOST_ATTR) && ((node as Element).matches(options.item) || (node as Element).querySelector(options.item) != null))

  const observer = new Observer((records) => {
    // 这一批里没有条目被增删：继续等下一批
    if (!records.some(record => record.type === 'childList' && (touchesItems(record.addedNodes) || touchesItems(record.removedNodes))))
      return
    // 只补这一次：先断开观察，之后宿主再怎么变都不管
    observer.disconnect()
    const moves: Move[] = []
    // 宿主重排完成：逐个对照之前记下的位置
    for (const el of items()) {
      const from = before.get(keyOf(el))
      // 之前没记过（新出现的条目）：不补偿
      if (!from)
        continue
      const to = layoutPoint(el, container)
      const dx = from.x - to.x
      const dy = from.y - to.y
      // 参照元素没变（同一坐标系）且真有位移才补偿，换了参照的不补偿
      if (to.ref === from.ref && (dx !== 0 || dy !== 0))
        moves.push({ el, to: slotOf(el), dx, dy })
    }
    shiftAll(moves, win)
  })
  observer.observe(container, { childList: true, subtree: true })
  return () => observer.disconnect()
}
