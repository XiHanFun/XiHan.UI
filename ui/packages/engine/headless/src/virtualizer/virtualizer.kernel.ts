/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/**
 * 虚拟滚动内核：把几何计算接到一个真实的滚动容器上。
 * 它持有实测尺寸账本、视口尺寸与滚动量，挂滚动容器的 scroll 监听与 ResizeObserver，
 * 算出"此刻该渲哪几条、各自落在哪儿"，变了就回调一次。
 *
 * 滚动容器有两种：视口节点自己（overflow 容器），或整个窗口。两者只在"读滚动量、量可视尺寸、
 * 写回滚动量、列表起点在滚动坐标系里的位置"这四件事上不同，收在 ScrollTarget 里；其余逻辑共用。
 */

import type { Scope } from '@xihan-ui/core'
import type { VirtualizerAlign, VirtualizerMeasurement, VirtualizerMetrics, VirtualizerRange } from './virtualizer.geometry'
import type { VirtualizerItemState, VirtualizerSnapshot } from './virtualizer.sizing'
import { createResizeObserver } from '@xihan-ui/core'
import { clampIndex, finiteOr } from '../shared/number'
import {
  expandVirtualizerRange,
  findVirtualizerRange,
  measureVirtualizerItems,
  normalizeVirtualizerMetrics,
  resolveVirtualizerOverscan,
  virtualizerOffsetForItem,
  virtualizerTotalSize,
} from './virtualizer.geometry'
import { VIRTUALIZER_EMPTY_SNAPSHOT } from './virtualizer.sizing'

/** 停手判定：最后一次 scroll 事件之后静默这么久就算停下了。 */
export const VIRTUALIZER_SCROLL_IDLE_DELAY = 150

/** 条目节点自报下标用的属性，内核按它反查节点是第几条。 */
export const VIRTUALIZER_INDEX_ATTRIBUTE = 'data-index'

/**
 * 滚动容器：视口节点自己滚；列表铺在页面里、随窗口滚；或者滚视口最近的、在主轴上可滚动的祖先
 * （表格根节点自己滚，表头、冻结列与行在同一个滚动面里），找不到这样的祖先时随窗口滚。
 */
export type VirtualizerScrollContainer = 'viewport' | 'window' | 'ancestor'

/** 内容增减时钉住哪一头：start 钉住视口里第一条，end 在已经滚到底时继续贴底（聊天流）。 */
export type VirtualizerAnchor = 'start' | 'end'

/** 贴底判定的容差（px）：滚动量是小数、各引擎取整不同，差一像素也算在底。 */
const END_TOLERANCE = 1

export interface VirtualizerKernelOptions extends VirtualizerMetrics {
  overscan: number
  /** 主轴是行内轴。决定读 scrollLeft 还是 scrollTop、量 offsetWidth 还是 offsetHeight。 */
  horizontal: boolean
  /** 滚动容器，缺省 viewport。 */
  scrollContainer?: VirtualizerScrollContainer
  /** 内容增减时钉住哪一头，缺省 start。 */
  anchor?: VirtualizerAnchor
  /** 分组标题等要钉在视口起点的条目下标。 */
  stickyIndices?: readonly number[]
  /** 没量过的条目按已量条目的实测平均估算，缺省 false。 */
  estimateFromMeasured?: boolean
  /**
   * 惰性取视口节点：适配器提交完这一帧节点才存在。
   * viewport 形态下它就是滚动容器；window 与 ancestor 形态下只用来找滚动容器、量列表在里面的起点。
   */
  getScrollElement: () => HTMLElement | null
  /** 惰性取撑出总长的那层：它长高之后，被浏览器夹住的滚动写回才能补上。 */
  getContentElement?: () => HTMLElement | null
  /** 该渲什么变了。同步调用。 */
  onChange: () => void
}

export interface VirtualizerKernel {
  /** 换一份排布参数。只有影响排布的字段变了才作废已排好的几何。 */
  setOptions: (options: VirtualizerKernelOptions) => void
  /** 重新接滚动容器并重量视口。容器没换时只重量。不回调。 */
  sync: () => void
  /** 此刻该渲什么。位移已折算成"距 content 起点"。 */
  read: () => VirtualizerSnapshot
  /** 手正在滚。 */
  isScrolling: () => boolean
  /** 滚到第几条。越界下标夹住，非有限值忽略。 */
  scrollToIndex: (index: number, align: VirtualizerAlign) => void
  /** 把条目节点的真实尺寸记进账本。 */
  measureElement: (element: HTMLElement) => void
  /** 丢掉全部实测尺寸，整份按估算值重排。 */
  reset: () => void
  dispose: () => void
}

/** 滚动容器的四件事。元素与窗口各一份实现，其余逻辑不分形态。 */
interface ScrollTarget {
  /** 容器身份：换了容器要重新接线。 */
  readonly node: object
  offset: () => number
  /** 可视区的主轴尺寸与交叉轴尺寸。 */
  viewport: () => { width: number, height: number }
  /** 滚动行程上限。 */
  max: () => number
  scrollTo: (offset: number) => void
  /** 列表起点在滚动坐标系里的位置：窗口形态量视口节点在文档里的位置，元素形态恒 0。 */
  listStart: () => number
  /** 挂滚动与尺寸监听，返回摘除函数。 */
  listen: (onScroll: () => void, onResize: () => void) => () => void
}

/** 视口节点自己滚：读写它的 scrollLeft / scrollTop，可视区取它的 offset 尺寸。 */
function elementTarget(el: HTMLElement, horizontal: boolean, scope: Scope): ScrollTarget {
  return {
    node: el,
    offset: () => finiteOr(horizontal ? el.scrollLeft : el.scrollTop, 0),
    viewport: () => ({ width: Math.round(el.offsetWidth), height: Math.round(el.offsetHeight) }),
    max: () => {
      const span = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
      return Number.isFinite(span) && span > 0 ? span : 0
    },
    // 写回滚动量；旧环境没有 scrollTo 方法时直接改 scrollLeft / scrollTop
    scrollTo: (offset) => {
      const axis = horizontal ? 'left' : 'top'
      if (typeof el.scrollTo === 'function')
        el.scrollTo({ [axis]: offset })
      else if (horizontal)
        el.scrollLeft = offset
      else
        el.scrollTop = offset
    },
    listStart: () => 0,
    // 挂 scroll 与尺寸监听，返回摘除函数
    listen: (onScroll, onResize) => {
      // 不拦滚动、不 preventDefault，用 passive 监听
      el.addEventListener('scroll', onScroll, { passive: true })
      // 无布局环境没有 ResizeObserver：视口尺寸不再自动跟随，显式重排仍会重量
      const win = scope.getWin()
      const observer = createResizeObserver(win, onResize)
      observer?.observe(el)
      return () => {
        el.removeEventListener('scroll', onScroll)
        observer?.disconnect()
      }
    },
  }
}

/**
 * 窗口形态：列表铺在页面里，滚的是整页。
 * 列表起点每次滚动都现量：页头折叠、上方内容加载完都会挪动它，量一次的值很快就过期。
 */
function windowTarget(win: Window, list: HTMLElement, horizontal: boolean): ScrollTarget {
  const root = (): HTMLElement => win.document.documentElement
  return {
    node: win,
    offset: () => finiteOr(horizontal ? win.scrollX : win.scrollY, 0),
    viewport: () => ({ width: Math.round(root().clientWidth || win.innerWidth), height: Math.round(root().clientHeight || win.innerHeight) }),
    max: () => {
      const span = horizontal ? root().scrollWidth - root().clientWidth : root().scrollHeight - root().clientHeight
      return Number.isFinite(span) && span > 0 ? span : 0
    },
    // 写回整页滚动量
    scrollTo: (offset) => {
      if (typeof win.scrollTo === 'function')
        win.scrollTo(horizontal ? { left: offset } : { top: offset })
    },
    // 列表起点在文档里的位置；节点已脱离文档时当 0
    listStart: () => {
      if (!list.isConnected)
        return 0
      const rect = list.getBoundingClientRect()
      return Math.max(0, Math.round(horizontal ? rect.left + win.scrollX : rect.top + win.scrollY))
    },
    // 挂窗口的 scroll 与 resize 监听，返回摘除函数
    listen: (onScroll, onResize) => {
      win.addEventListener('scroll', onScroll, { passive: true })
      win.addEventListener('resize', onResize)
      return () => {
        win.removeEventListener('scroll', onScroll)
        win.removeEventListener('resize', onResize)
      }
    },
  }
}

/** 在主轴上能滚动的 overflow 取值；hidden 与 clip 不接用户滚动，不算。 */
const SCROLLABLE_OVERFLOW = new Set(['auto', 'scroll', 'overlay'])

/** 视口最近的、在主轴上可滚动的祖先；一路到 body 都没有就是 null（随窗口滚）。 */
function scrollableAncestor(el: HTMLElement, horizontal: boolean, win: Window): HTMLElement | null {
  const doc = win.document
  // 从父节点向上找，到 body 为止；第一个主轴方向可滚动的就是
  for (let node = el.parentElement; node && node !== doc.body && node !== doc.documentElement; node = node.parentElement) {
    const style = win.getComputedStyle(node)
    if (SCROLLABLE_OVERFLOW.has(horizontal ? style.overflowX : style.overflowY))
      return node
  }
  return null
}

/**
 * 祖先形态：列表铺在一个可滚动的祖先里，滚的是那个祖先，视口本身不滚。
 * 可视区取祖先的内容区（不含边框与滚动条）；列表起点每次现量：祖先里排在列表前面的内容（吸顶表头）会变高变矮。
 */
function ancestorTarget(container: HTMLElement, list: HTMLElement, horizontal: boolean, scope: Scope): ScrollTarget {
  const base = elementTarget(container, horizontal, scope)
  return {
    ...base,
    viewport: () => ({ width: Math.round(container.clientWidth), height: Math.round(container.clientHeight) }),
    // 列表起点在祖先内容里的位置；列表或祖先已脱离文档时当 0
    listStart: () => {
      if (!list.isConnected || !container.isConnected)
        return 0
      const listRect = list.getBoundingClientRect()
      const boxRect = container.getBoundingClientRect()
      const start = horizontal
        ? listRect.left - boxRect.left - container.clientLeft + container.scrollLeft
        : listRect.top - boxRect.top - container.clientTop + container.scrollTop
      return Math.max(0, Math.round(start))
    },
  }
}

/** 干净标记：没有任何下标需要重排。 */
const CLEAN = Number.POSITIVE_INFINITY

/** 只有这几个字段变了才要整份重排；estimateSize 换了不重排，它的新值随下一次重排生效。 */
function layoutChanged(a: VirtualizerMetrics, b: VirtualizerMetrics): boolean {
  return a.gap !== b.gap
    || a.paddingStart !== b.paddingStart
    || a.scrollMargin !== b.scrollMargin
    || a.lanes !== b.lanes
    || a.getItemKey !== b.getItemKey
}

/** 钉在起点的条目下标：去重、去掉非法值、升序。 */
function normalizeSticky(indices: readonly number[] | undefined, count: number): number[] {
  // 没有登记钉住的条目
  if (!indices || indices.length === 0)
    return []
  const out = new Set<number>()
  // 只收落在 [0, count) 内的有限数，取整去重
  for (const raw of indices) {
    if (Number.isFinite(raw) && raw >= 0 && raw < count)
      out.add(Math.trunc(raw))
  }
  return [...out].sort((a, b) => a - b)
}

/** 建虚拟滚动内核：持有尺寸账本、视口尺寸与滚动量，接上滚动容器，可见区间变化时回调 onChange。 */
export function createVirtualizerKernel(initial: VirtualizerKernelOptions, scope: Scope): VirtualizerKernel {
  let options = initial
  /** 列表起点在滚动坐标系里的位置，窗口形态才非 0；计入 scrollMargin。 */
  let listStart = 0
  let metrics = normalizeVirtualizerMetrics({ ...initial, scrollMargin: initial.scrollMargin + listStart })

  let target: ScrollTarget | null = null
  let viewportWidth = 0
  let viewportHeight = 0
  let scrollOffset = 0
  /** 上一次滚动的方向，重排补偿据此决定要不要动滚动量。 */
  let backward = false
  let scrolling = false
  /** end 形态下此刻贴着底：内容再长也继续贴底。起始即贴底，列表从最新那条看起。 */
  let pinnedToEnd = (initial.anchor ?? 'start') === 'end'
  /**
   * 还没落地的滚动写回：内容层长高之前写进去的值会被浏览器夹到旧的尽头，
   * 等内容层长高（ResizeObserver 回报）再补一次，落地即清。
   */
  let pendingOffset: number | null = null

  /** 实测尺寸账本，按条目身份记账，条目增删也跟得住。 */
  const sizes = new Map<string | number, number>()
  /** 账本里实测尺寸的总和，estimateFromMeasured 下按它求平均。 */
  let measuredTotal = 0
  /** 账本清空之后沿用的上一份实测平均。 */
  let learnedEstimate: number | null = null
  /** 上一次排布所用估算的判据，estimateFromMeasured 下它一变就整份重排。 */
  let layoutEstimateKey: number | null = null
  let measurements: VirtualizerMeasurement[] = []
  let dirtyFrom = 0

  /** 已上报过的那一份，用来判断这次变化值不值得回调。 */
  let reported: { scrolling: boolean, startIndex: number | null, endIndex: number | null } = {
    scrolling: false,
    startIndex: null,
    endIndex: null,
  }

  let detachTarget: (() => void) | undefined
  let contentEl: HTMLElement | null = null
  let contentObserver: ResizeObserver | null = null
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let itemObserver: ResizeObserver | null = null
  const observedItems = new Set<HTMLElement>()
  /** estimateFromMeasured 下等到下一帧才挂观察的条目节点。 */
  const pendingObserve = new Set<HTMLElement>()
  let observeFrame: number | null = null
  let disposed = false

  const viewportSize = (): number => (options.horizontal ? viewportWidth : viewportHeight)
  const anchoredToEnd = (): boolean => (options.anchor ?? 'start') === 'end'
  const measuredMode = (): boolean => options.estimateFromMeasured === true

  /** 记下需要重排的最小下标，重排时从这一条起算。 */
  function markDirty(from: number): void {
    if (from < dirtyFrom)
      dirtyFrom = from
  }

  /** 把实测尺寸记进账本，同步累计总和。 */
  function recordSize(key: string | number, size: number): void {
    measuredTotal += size - (sizes.get(key) ?? 0)
    sizes.set(key, size)
  }

  /** 从账本删掉这一条的实测；没记过就不动。 */
  function forgetSize(key: string | number): void {
    const previous = sizes.get(key)
    if (previous === undefined)
      return
    measuredTotal -= previous
    sizes.delete(key)
  }

  /** 清空账本前先把当前平均存起来，账本空着时估算还能沿用它。 */
  function clearSizes(): void {
    if (sizes.size > 0)
      learnedEstimate = Math.round(measuredTotal / sizes.size)
    sizes.clear()
    measuredTotal = 0
  }

  /** 账本里实测尺寸的平均（取整）；账本空着时沿用上一份平均，都没有或不为正时为 null。 */
  function measuredEstimate(): number | null {
    const estimate = sizes.size > 0 ? Math.round(measuredTotal / sizes.size) : learnedEstimate
    return estimate != null && estimate > 0 ? estimate : null
  }

  /**
   * 排布参数。estimateFromMeasured 下没量过的条目取实测平均；
   * 一条都没量过、作者也没给估算时先按视口长度估，首屏只排出头几条。
   */
  function layoutMetrics(): VirtualizerMetrics {
    // 没开 estimateFromMeasured：按作者给的估算排
    if (!measuredMode())
      return metrics
    const measured = measuredEstimate()
    // 已有实测平均：没量过的条目都按它估
    if (measured != null)
      return { ...metrics, estimateSize: () => measured }
    const base = metrics.estimateSize
    const provisional = viewportSize()
    return {
      ...metrics,
      estimateSize: (index) => {
        const size = base(index)
        return size > 0 ? size : provisional
      },
    }
  }

  /** 取最新排布：estimateFromMeasured 下估算判据变了就整份重排，否则只从最小脏下标起补排。 */
  function getMeasurements(): readonly VirtualizerMeasurement[] {
    if (measuredMode()) {
      const key = measuredEstimate() ?? -viewportSize()
      // 实测平均变了（或还在按视口长度估算）：整份重排
      if (key !== layoutEstimateKey) {
        layoutEstimateKey = key
        markDirty(0)
      }
    }
    // 有待重排的下标：补排并清掉脏标记
    if (dirtyFrom !== CLEAN) {
      measurements = measureVirtualizerItems(layoutMetrics(), sizes, measurements, dirtyFrom)
      dirtyFrom = CLEAN
    }
    return measurements
  }

  /** 此刻可视区盖住的区间；视口还量不到尺寸时为 null。 */
  function currentRange(): VirtualizerRange | null {
    return findVirtualizerRange(getMeasurements(), scrollOffset, viewportSize(), metrics.lanes)
  }

  /** 钉在起点的那一条：可视区首条之前（含首条）最后一个登记过的下标。 */
  function activeSticky(range: VirtualizerRange): number | null {
    let active: number | null = null
    // 登记的下标升序，取不晚于可视区首条的最后一个
    for (const index of normalizeSticky(options.stickyIndices, metrics.count)) {
      if (index > range.startIndex)
        break
      active = index
    }
    return active
  }

  /** 此刻渲着这一条：落在窗口（含过扫描）里，或是钉在起点的那条。 */
  function isRendered(index: number): boolean {
    const range = currentRange()
    // 没有可视区间：一条都不渲
    if (!range)
      return false
    const window = expandVirtualizerRange(range, resolveVirtualizerOverscan(options.overscan), metrics.count)
    return (index >= window.from && index <= window.to) || index === activeSticky(range)
  }

  /** 值真变了才回调。滚动量变了但区间没变的那些帧不该惊动上层。 */
  function maybeNotify(): void {
    // 内核已销毁：不再回调
    if (disposed)
      return
    const range = currentRange()
    const startIndex = range ? range.startIndex : null
    const endIndex = range ? range.endIndex : null
    // 滚动态与可视区间都没变：不回调
    if (scrolling === reported.scrolling && startIndex === reported.startIndex && endIndex === reported.endIndex)
      return
    reported = { scrolling, startIndex, endIndex }
    options.onChange()
  }

  /** 尺寸账本或排布参数变了：区间可能一动不动，但位移全变了，必须回调。 */
  function notify(): void {
    // 内核已销毁：不再回调
    if (disposed)
      return
    const range = currentRange()
    reported = {
      scrolling,
      startIndex: range ? range.startIndex : null,
      endIndex: range ? range.endIndex : null,
    }
    options.onChange()
  }

  /** 按账本算出的滚动行程上限：浏览器的 scrollHeight 要等内容层重绘才跟上，这里先算出来。 */
  function endOffset(): number {
    const total = virtualizerTotalSize(getMeasurements(), metrics) + metrics.scrollMargin
    return Math.max(0, total - viewportSize())
  }

  /** 写回滚动量。被浏览器夹住的那部分记成待补，内容层长高后再补。 */
  function requestScroll(offset: number): void {
    scrollOffset = offset
    // 还没接上滚动容器：只记下滚动量
    if (!target)
      return
    pendingOffset = offset
    target.scrollTo(offset)
    // 写进去的值已落地（没被浏览器夹住）：不用再补
    if (Math.abs(target.offset() - offset) <= END_TOLERANCE)
      pendingOffset = null
  }

  /**
   * 以容器上的实际滚动量为准：scroll 事件要等下一帧才到，在那之前改了条目、重新接线，
   * 手里的滚动量还是旧的，拿它找锚点、判贴底都会错。自己的写回还没落地时不读。
   */
  function syncLiveOffset(): void {
    // 没有滚动容器，或自己的写回还没落地：不读
    if (!target || pendingOffset != null)
      return
    const live = target.offset()
    // 滚动量没变
    if (live === scrollOffset)
      return
    backward = live < scrollOffset
    scrollOffset = live
    // end 形态：按是否贴着底更新贴底标记
    if (anchoredToEnd())
      pinnedToEnd = live >= target.max() - END_TOLERANCE
  }

  /** end 形态且贴着底：把滚动量推到新的尽头。 */
  function followEnd(): void {
    syncLiveOffset()
    // 不是 end 形态、已不贴底，或没有滚动容器：不跟
    if (!anchoredToEnd() || !pinnedToEnd || !target)
      return
    const next = endOffset()
    // 尽头位置变了，或还有没落地的写回：再写一次
    if (Math.abs(next - scrollOffset) > END_TOLERANCE || pendingOffset != null)
      requestScroll(next)
  }

  /** 列表起点挪了（窗口形态）：连带 scrollMargin 一起换，整份重排。 */
  function refreshListStart(): boolean {
    const next = target ? target.listStart() : 0
    // 起点没动：不用重排
    if (next === listStart)
      return false
    listStart = next
    const nextMetrics = normalizeVirtualizerMetrics({ ...options, scrollMargin: options.scrollMargin + listStart })
    metrics = nextMetrics
    markDirty(0)
    return true
  }

  /** 量可视区。没有 ResizeObserver 的环境靠每次显式重排调它跟上尺寸变化。 */
  function measureViewport(): void {
    // 还没接上滚动容器：保持旧尺寸
    if (!target)
      return
    const size = target.viewport()
    viewportWidth = size.width
    viewportHeight = size.height
  }

  /** 清掉停手计时器。 */
  function stopIdleTimer(): void {
    if (idleTimer != null) {
      clearTimeout(idleTimer)
      idleTimer = undefined
    }
  }

  /** 重新计停手：静默一段时间后滚动态落回 false 并通知。 */
  function restartIdleTimer(): void {
    stopIdleTimer()
    idleTimer = setTimeout(() => {
      idleTimer = undefined
      scrolling = false
      maybeNotify()
    }, VIRTUALIZER_SCROLL_IDLE_DELAY)
  }

  /** scroll 事件：更新滚动量、方向与贴底标记，标记滚动中并重启停手计时，可见区间或滚动态变了才回调。 */
  function onScroll(): void {
    if (!target)
      return
    const next = target.offset()
    if (pendingOffset != null) {
      // 自己写回引起的滚动：落地了就清；被夹在旧尽头的那一下不算用户在滚，等内容层长高再补
      if (Math.abs(next - pendingOffset) <= END_TOLERANCE) {
        pendingOffset = null
      }
      else if (next >= target.max() - END_TOLERANCE && next < pendingOffset) {
        return
      }
      else {
        pendingOffset = null
      }
    }
    // 位置变了才更新滚动方向
    if (next !== scrollOffset)
      backward = next < scrollOffset
    scrollOffset = next
    // end 形态：按是否贴着底更新贴底标记
    if (anchoredToEnd())
      pinnedToEnd = next >= target.max() - END_TOLERANCE
    refreshListStart()
    scrolling = true
    restartIdleTimer()
    maybeNotify()
  }

  /** 容器尺寸变了：重量视口与列表起点，贴底的继续贴底；起点挪了必须通知，否则只在区间变化时通知。 */
  function onResize(): void {
    measureViewport()
    const moved = refreshListStart()
    followEnd()
    if (moved)
      notify()
    else
      maybeNotify()
  }

  /** 内容层长高了：补上被夹住的写回，贴底的继续贴底。 */
  function onContentResize(): void {
    // 未接上滚动容器或已销毁：忽略
    if (!target || disposed)
      return
    // 有被夹住没落地的写回：内容层长高了，重试一次
    if (pendingOffset != null) {
      target.scrollTo(pendingOffset)
      // 写进去的值已落地：不用再补
      if (Math.abs(target.offset() - pendingOffset) <= END_TOLERANCE)
        pendingOffset = null
    }
    followEnd()
  }

  /** 内容层节点换了就重接观察：先断开旧的；没有节点或环境没有 ResizeObserver 就不观察。 */
  function observeContent(): void {
    const next = options.getContentElement?.() ?? null
    // 还是同一个节点
    if (next === contentEl)
      return
    contentObserver?.disconnect()
    contentObserver = null
    contentEl = next
    // 没有内容层节点
    if (!next)
      return
    const win = scope.getWin()
    // 环境没有 ResizeObserver：不观察
    if (typeof win.ResizeObserver !== 'function')
      return
    contentObserver = new win.ResizeObserver(onContentResize)
    contentObserver.observe(next)
  }

  /** 接上滚动容器：量视口与列表起点，读当前滚动量，挂监听与内容层观察，end 形态先贴底。 */
  function attach(next: ScrollTarget): void {
    target = next
    measureViewport()
    refreshListStart()
    scrollOffset = next.offset()
    detachTarget = next.listen(onScroll, onResize)
    observeContent()
    followEnd()
  }

  /** 摘掉监听与观察，清掉待补写回与滚动态。 */
  function detach(): void {
    stopIdleTimer()
    detachTarget?.()
    detachTarget = undefined
    contentObserver?.disconnect()
    contentObserver = null
    contentEl = null
    target = null
    pendingOffset = null
    scrolling = false
  }

  /** 按当前选项解出滚动容器。窗口形态下视口节点还没挂上就先不接。 */
  function resolveTarget(): ScrollTarget | null {
    const el = options.getScrollElement()
    // 视口节点还没挂上
    if (!el)
      return null
    const mode = options.scrollContainer ?? 'viewport'
    const win = scope.getWin()
    // viewport 形态：视口节点自己滚，容器没换就复用旧的目标
    if (mode === 'viewport')
      return target && target.node === el ? target : elementTarget(el, options.horizontal, scope)
    const container = mode === 'ancestor' ? scrollableAncestor(el, options.horizontal, win) : null
    // window 形态，或 ancestor 形态却找不到可滚动祖先：随窗口滚
    if (!container)
      return target && target.node === win ? target : windowTarget(win, el, options.horizontal)
    return target && target.node === container ? target : ancestorTarget(container, el, options.horizontal, scope)
  }

  /** 读节点自报的下标；缺失或非法时为 null。 */
  function indexFromElement(el: HTMLElement): number | null {
    const raw = el.getAttribute(VIRTUALIZER_INDEX_ATTRIBUTE)
    if (raw == null)
      return null
    const index = Number.parseInt(raw, 10)
    return Number.isFinite(index) && index >= 0 ? index : null
  }

  /** 条目在主轴上的尺寸，取整。 */
  function readItemSize(el: HTMLElement): number {
    return Math.round(options.horizontal ? el.offsetWidth : el.offsetHeight)
  }

  /**
   * 把节点量出来的尺寸记进账本。量出 0 的不记：条目只要排了版就不会是 0，量出 0 是它或祖先此刻没排版
   * （浮层还藏着等定位、Web Components 收起了窗口外的外壳），记进去会把那一条压成 0、总长随之抖动；
   * 节点排出来后尺寸观察会再报一次真值。
   */
  function measureItem(index: number, el: HTMLElement): void {
    const size = readItemSize(el)
    if (size > 0)
      resizeItem(index, size)
  }

  /** 视口里第一条的身份与它离视口起点的距离：条目增删之后按身份找回它、放回原处。 */
  function captureAnchor(): { key: string | number, delta: number } | null {
    // 没接上滚动容器，或没有条目：没有锚点
    if (!target || metrics.count === 0)
      return null
    const range = currentRange()
    // 可视区间还算不出（视口未量到尺寸）：没有锚点
    if (!range)
      return null
    const item = getMeasurements()[range.startIndex]
    return item ? { key: item.key, delta: item.start - scrollOffset } : null
  }

  /**
   * 按身份找回锚点条目，把它放回原来离视口起点的距离：往前插了条目（向上翻出历史）时视口不跳。
   * 身份默认就是下标，没给 getItemKey 时插在前面的条目会把锚点顶走，只能保住下标不保住内容。
   */
  function restoreAnchor(anchor: { key: string | number, delta: number }): void {
    const items = getMeasurements()
    const item = items.find(candidate => candidate.key === anchor.key)
    // 锚点条目已不在列表里：不补偿
    if (!item)
      return
    const next = Math.max(0, item.start - anchor.delta)
    // 位置没变（容差内）：不写
    if (Math.abs(next - scrollOffset) > END_TOLERANCE)
      requestScroll(next)
  }

  /**
   * 把一条的实测尺寸记进账本。
   * 整条都在视口上方的那些条变了尺寸要同步补偿滚动量，否则下方内容会当场跳一下。
   * 往回滚时不补偿：补偿本身会改滚动量，与用户的上滚方向打架，一路追下去就成了停不住的跳动。
   * 贴底时也不补偿：内容长多少都整体推到新的尽头。
   */
  function resizeItem(index: number, size: number): void {
    // 尺寸非法：忽略
    if (!Number.isFinite(size) || size < 0)
      return
    const item = getMeasurements()[index]
    // 下标不在当前排布里
    if (!item)
      return

    const previous = sizes.get(item.key) ?? item.size
    const delta = size - previous
    const firstMeasure = !sizes.has(item.key)
    // estimateFromMeasured 下头一次量到的尺寸与估算相同也要记账：它要计进平均
    if (delta === 0 && !(firstMeasure && measuredMode()))
      return

    const aboveFold = firstMeasure
      ? item.start < scrollOffset
      : item.start + previous <= scrollOffset && !backward

    const anchor = measuredMode() ? captureFirstVisible() : null
    // 已量过的条目尺寸又变了：窗口外的旧实测不再可信，先作废
    if (measuredMode() && !firstMeasure)
      forgetOutsideWindow()
    recordSize(item.key, size)
    markDirty(index)

    // 贴底形态且正贴着底：整体推到新的尽头，不补偿滚动量
    if (anchoredToEnd() && pinnedToEnd) {
      followEnd()
    }
    else if (target) {
      // 视口上方的条目尺寸变了（含视口首条被估算挪动的部分）：补偿滚动量，让视口里的内容不跳
      const compensation = (anchor ? estimateShift(anchor, index, delta) : 0) + (aboveFold ? delta : 0)
      // 补偿量为 0 就不写
      if (compensation !== 0)
        requestScroll(Math.max(0, scrollOffset + compensation))
    }

    notify()
  }

  /** 视口里第一条的下标与起点。 */
  function captureFirstVisible(): { index: number, start: number } | null {
    const range = currentRange()
    const item = range ? getMeasurements()[range.startIndex] : undefined
    return item ? { index: item.index, start: item.start } : null
  }

  /**
   * 视口里第一条的起点因估算变动、旧实测作废挪了多少。
   * 量的这一条排在它前面时，这一条自己的增量不计在内，照实测补偿的规则另算。
   */
  function estimateShift(anchor: { index: number, start: number }, index: number, delta: number): number {
    const item = getMeasurements()[anchor.index]
    // 锚点条目已不存在
    if (!item)
      return 0
    return item.start - anchor.start - (index < anchor.index ? delta : 0)
  }

  /** 已量条目的尺寸变了（换密度、换皮肤、视口变宽换行）：窗口外的旧实测作废，改按新的平均估算。 */
  function forgetOutsideWindow(): void {
    const range = currentRange()
    const items = getMeasurements()
    const kept = new Set<string | number>()
    // 有可视区间：保留窗口（含过扫描）里的和钉住的那一条
    if (range) {
      const window = expandVirtualizerRange(range, resolveVirtualizerOverscan(options.overscan), metrics.count)
      for (let index = window.from; index <= window.to; index++) {
        const item = items[index]
        if (item)
          kept.add(item.key)
      }
      const active = activeSticky(range)
      if (active != null && items[active])
        kept.add(items[active]!.key)
    }
    let forgot = false
    // 窗口外的实测全部作废
    for (const key of [...sizes.keys()]) {
      if (kept.has(key))
        continue
      forgetSize(key)
      forgot = true
    }
    // 有作废的：整份重排
    if (forgot)
      markDirty(0)
  }

  /** 条目节点的尺寸变化也要跟：图片加载完、字体换掉都不经过适配器的更新钩子。 */
  function observeItem(el: HTMLElement): void {
    // 已在观察
    if (observedItems.has(el))
      return
    // 还没建观察器：环境没有 ResizeObserver 就不观察
    if (!itemObserver) {
      const win = scope.getWin()
      if (typeof win.ResizeObserver !== 'function')
        return
      itemObserver = new win.ResizeObserver((entries) => {
        // 回报的节点已摘出文档：停止观察并忘掉；其余按自报的下标量尺寸（收起的节点、估算模式下窗口外的条目不量）
        for (const entry of entries) {
          const node = entry.target as HTMLElement
          if (!node.isConnected) {
            itemObserver?.unobserve(node)
            observedItems.delete(node)
            continue
          }
          const index = indexFromElement(node)
          // 收起来的节点一律不量：它量出来恒是 0，记进账本会把那一条压成 0、总长随之抖动。
          // Web Components 把窗口外的外壳留在 DOM 里只挂 hidden，不像 Vue / React 直接卸掉，这条路上最常碰到；
          // estimateFromMeasured 下另外只认窗口里的条目，免得计进平均把估算拉低
          if (index != null && !node.hidden && (!measuredMode() || isRendered(index)))
            measureItem(index, node)
        }
      })
    }
    observedItems.add(el)
    const win = scope.getWin()
    // 不是估算模式，或没有 requestAnimationFrame：立刻开始观察
    if (!measuredMode() || typeof win.requestAnimationFrame !== 'function') {
      itemObserver.observe(el)
      return
    }
    // estimateFromMeasured 下新节点推到下一帧再挂观察，不在同一轮尺寸回报里挂
    pendingObserve.add(el)
    observeFrame ??= win.requestAnimationFrame(flushPendingObserve)
  }

  /** 下一帧把排队的条目节点挂上尺寸观察，已摘出文档的丢掉。 */
  function flushPendingObserve(): void {
    observeFrame = null
    for (const el of pendingObserve) {
      if (el.isConnected)
        itemObserver?.observe(el)
      else
        observedItems.delete(el)
    }
    pendingObserve.clear()
  }

  return {
    // 换排布参数：先同步真实滚动量并记下视口首条作锚点，再判断哪些字段变了，决定从哪一条起重排；
    // 条目增删时，贴底的继续贴底，否则把锚点放回原处
    setOptions: (next) => {
      // 内核已销毁：忽略
      if (disposed)
        return
      syncLiveOffset()
      const anchor = captureAnchor()
      const nextMetrics = normalizeVirtualizerMetrics({ ...next, scrollMargin: next.scrollMargin + listStart })
      const modeChanged = (next.estimateFromMeasured === true) !== measuredMode()
      const reshaped = nextMetrics.count !== metrics.count || nextMetrics.getItemKey !== metrics.getItemKey || modeChanged
      // 估算模式开关变了：上一次的估算判据作废
      if (modeChanged)
        layoutEstimateKey = null
      // 影响排布的字段或估算模式变了：整份重排；只是条目数变了：从新旧较短的那一端起补排
      if (layoutChanged(metrics, nextMetrics) || modeChanged)
        markDirty(0)
      else if (nextMetrics.count !== metrics.count)
        markDirty(Math.min(nextMetrics.count, metrics.count))
      const becameEnd = (next.anchor ?? 'start') === 'end' && (options.anchor ?? 'start') !== 'end'
      options = next
      metrics = nextMetrics
      // 刚切到 end 形态：先认为贴着底
      if (becameEnd)
        pinnedToEnd = true
      // 条目增删：贴底的继续贴底，否则把视口里第一条放回原处
      if (reshaped && anchoredToEnd() && pinnedToEnd)
        followEnd()
      else if (reshaped && anchor)
        restoreAnchor(anchor)
    },

    // 重新接滚动容器并重量视口（不回调）：容器换了就摘旧接新，没换只重量视口、列表起点与内容层观察，end 形态继续贴底
    sync: () => {
      if (disposed)
        return
      const next = resolveTarget()
      // 滚动容器换了（或首次拿到）：摘掉旧的，接上新的
      if (next !== target) {
        detach()
        if (next)
          attach(next)
        return
      }
      measureViewport()
      refreshListStart()
      observeContent()
      followEnd()
    },

    // 产出此刻该渲的条目：窗口（含过扫描）里的，加上已滚出窗口但仍钉着的那一条；位移一律折算成距 content 起点
    read: () => {
      // 内核已销毁：给空快照
      if (disposed)
        return VIRTUALIZER_EMPTY_SNAPSHOT
      const items = getMeasurements()
      const range = currentRange()
      const total = virtualizerTotalSize(items, metrics)
      // 视口还量不到尺寸：一条都不渲，只给总长
      if (!range)
        return { items: [], totalSize: total, startIndex: null, endIndex: null }

      const window = expandVirtualizerRange(range, resolveVirtualizerOverscan(options.overscan), metrics.count)
      const margin = metrics.scrollMargin
      // 钉在起点的那一条：滚过它之后它一直钉着
      const active = activeSticky(range)
      const toState = (item: VirtualizerMeasurement, pinned: boolean): VirtualizerItemState => ({
        // 对外一律报"距 content 起点"的位移，作者不必自己减 scrollMargin
        index: item.index,
        key: item.key,
        start: item.start - margin,
        end: item.end - margin,
        size: item.size,
        lane: item.lane,
        sticky: pinned,
      })
      const visible: VirtualizerItemState[] = []
      // 钉住的那条已滚出窗口时补在最前：它的下标比窗口里任何一条都小，升序不乱
      if (active != null && active < window.from && items[active])
        visible.push(toState(items[active]!, true))
      for (let index = window.from; index <= window.to; index++) {
        const item = items[index]
        // 排布里没有这一条：跳过
        if (item)
          visible.push(toState(item, index === active))
      }
      return { items: visible, totalSize: total, startIndex: range.startIndex, endIndex: range.endIndex }
    },

    isScrolling: () => scrolling,

    // 滚到第 index 条：下标夹进有效范围，按对齐方式算出目标滚动量，写回并立刻发布新窗口
    scrollToIndex: (index, align) => {
      // 已销毁、没接上滚动容器，或下标不是有限数：不滚
      if (disposed || !target || !Number.isFinite(index))
        return
      const items = getMeasurements()
      // 没有条目
      if (items.length === 0)
        return
      // 用户刚滚走、scroll 事件还没到时，手里的滚动量是旧的：先对上，否则会误判成已经在目标位置
      syncLiveOffset()
      const item = items[clampIndex(index, items.length)]
      // 夹过的下标仍取不到条目
      if (!item)
        return
      const next = virtualizerOffsetForItem(item, align, scrollOffset, viewportSize(), Math.max(target.max(), endOffset()))
      // 目标就是当前位置：不用滚
      if (next === scrollOffset)
        return
      backward = next < scrollOffset
      // end 形态：目标是否落在尽头，决定之后还贴不贴底
      if (anchoredToEnd())
        pinnedToEnd = next >= endOffset() - END_TOLERANCE
      scrolling = true
      restartIdleTimer()
      requestScroll(next)
      // 程序化滚动不能等浏览器稍后派 scroll 才发布窗口：集合焦点要在同一轮提交里等到目标条目。
      maybeNotify()
    },

    // 把条目节点量出的真实尺寸记进账本并挂上尺寸观察；节点没有合法下标自报就不处理
    measureElement: (element) => {
      if (disposed)
        return
      // estimateFromMeasured 下已摘下或收起来的节点不量：量出来恒是 0，计进平均会把估算拉低
      if (measuredMode() && (!element.isConnected || element.hidden))
        return
      const index = indexFromElement(element)
      if (index == null)
        return
      observeItem(element)
      measureItem(index, element)
    },

    // 丢掉全部实测，整份按估算重排并通知
    reset: () => {
      if (disposed)
        return
      clearSizes()
      markDirty(0)
      followEnd()
      notify()
    },

    // 销毁：摘掉监听、取消待挂观察的帧、断开条目观察、清空账本与排布；重复调用无害
    dispose: () => {
      if (disposed)
        return
      disposed = true
      detach()
      // 有排队等着挂观察的帧：取消
      if (observeFrame != null)
        scope.getWin().cancelAnimationFrame(observeFrame)
      observeFrame = null
      pendingObserve.clear()
      itemObserver?.disconnect()
      itemObserver = null
      observedItems.clear()
      clearSizes()
      measurements = []
    },
  }
}
