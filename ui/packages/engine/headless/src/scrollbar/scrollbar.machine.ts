/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation, Params, Transition } from '@xihan-ui/core'
import type { ScrollAxisMetrics } from './scrollbar.geometry'
import type { ScrollbarLayerBox, ScrollbarRevealMode, ScrollbarSchema } from './scrollbar.types'
import { createResizeObserver, DIAGNOSTIC_CODES, reportDiagnostic, setTimeoutEffect, setup } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { clamp } from '../shared/number'
import { watchCoarsePointer } from './scrollbar.coarse-pointer'
import {
  maxScrollOffset,
  pointerDelta,
  SCROLL_MIN_THUMB_SIZE,
  scrollFromThumbDrag,
  scrollFromTrackPoint,
  toDomScroll,
  toLogicalScroll,
  trackOffset,
} from './scrollbar.geometry'

const { createMachine } = setup<ScrollbarSchema>()

/** 收起前的默认等待毫秒。 */
export const SCROLLBAR_HIDE_DELAY = 600

/** 未指定 revealMode 时的露面时机。 */
export const SCROLLBAR_DEFAULT_REVEAL_MODE: ScrollbarRevealMode = 'scroll-hover'

/** 这一档在指针进入滚动容器或滚动条时露面。 */
function showsOnHover(revealMode: ScrollbarRevealMode): boolean {
  return revealMode === 'hover' || revealMode === 'scroll-hover'
}

/** 这一档在滚动时露面。 */
function showsOnScroll(revealMode: ScrollbarRevealMode): boolean {
  return revealMode === 'scroll' || revealMode === 'scroll-hover'
}

/** 这一档的显隐不看状态机，由 connect 直接按 revealMode 判。 */
function alwaysDecided(revealMode: ScrollbarRevealMode): boolean {
  return revealMode === 'auto' || revealMode === 'always'
}

/** 方向键一步默认滚多少像素。 */
export const SCROLLBAR_STEP = 40

/** 停手多久算这一段滚动结束。取值只影响 onScrollStart / onScrollEnd 的成段粒度。 */
export const SCROLLBAR_SCROLL_END_DELAY = 120

const EMPTY_METRICS: ScrollAxisMetrics = { viewport: 0, content: 0, scroll: 0, track: 0 }
const EMPTY_BOX: ScrollbarLayerBox = { x: 0, y: 0, width: 0, height: 0 }

/**
 * 挂了自绘滚动条的容器带这个标记，皮肤据此藏掉原生滚动条的外观。
 * 值是挂在它身上的滚动条数：横竖两条共用一个容器，最后一条拆走才撤标记。
 * 交给了原生滚动的那条（触屏且没开 forceVisible）不打标记——原生滚动条得留着。
 */
export const SCROLLBAR_HOST_ATTR = 'data-xh-scrollbar'

/** 给容器记一笔挂在它身上的滚动条数：大于 0 写回计数，减到 0 撤掉标记。 */
function markHost(el: HTMLElement, delta: 1 | -1): void {
  const next = Number(el.getAttribute(SCROLLBAR_HOST_ATTR) ?? 0) + delta
  // 还有滚动条挂着：写回新的计数；否则撤掉标记
  if (next > 0)
    el.setAttribute(SCROLLBAR_HOST_ATTR, String(next))
  else
    el.removeAttribute(SCROLLBAR_HOST_ATTR)
}

/**
 * 收起延时。缺省用默认值，负数按立即收起。
 * 非有限值（Infinity 就是「永不收起」的写法）返回 null，由调用方跳过排期——
 * 直接喂给定时器会在 dev 下当场抛。
 */
function resolveHideDelay(ms: number | undefined): number | null {
  // 没给：用默认延时
  if (ms == null)
    return SCROLLBAR_HIDE_DELAY
  // Infinity 等非有限值：永不收起，不排期
  if (!Number.isFinite(ms))
    return null
  return Math.max(0, ms)
}

/** 逐字段比：每次量尺寸都产出新对象，默认的 Object.is 恒不相等。 */
function sameMetrics(a: ScrollAxisMetrics, b: ScrollAxisMetrics | undefined): boolean {
  return !!b && a.viewport === b.viewport && a.content === b.content && a.scroll === b.scroll && a.track === b.track
}

/** 逐字段比：偏移盒同样每次量都是新对象。 */
function sameBox(a: ScrollbarLayerBox, b: ScrollbarLayerBox | undefined): boolean {
  return !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

/** 量尺寸与写回滚动位置用到的参数子集。 */
type MeasureParams = Pick<Params<ScrollbarSchema>, 'refs' | 'prop' | 'context'>

/** 取这台机器管的轴与文字方向。 */
function axisOf(p: Pick<Params<ScrollbarSchema>, 'prop'>): { axis: Orientation, dir: Direction | undefined } {
  return { axis: p.prop('orientation') ?? 'vertical', dir: p.prop('dir') }
}

/** 量一条轴：视口、内容、滚动量（换成从逻辑起始缘算起）与轨道长度。 */
function measureAxis(
  scrollable: HTMLElement,
  track: HTMLElement | null,
  axis: Orientation,
  dir: Direction | undefined,
): ScrollAxisMetrics {
  const vertical = axis === 'vertical'
  return {
    viewport: vertical ? scrollable.clientHeight : scrollable.clientWidth,
    content: vertical ? scrollable.scrollHeight : scrollable.scrollWidth,
    scroll: toLogicalScroll(vertical ? scrollable.scrollTop : scrollable.scrollLeft, { axis, dir }),
    track: track ? (vertical ? track.clientHeight : track.clientWidth) : 0,
  }
}

/** 量一遍，值没变就不写回 context。 */
function runMeasure(p: MeasureParams): void {
  const scrollable = p.refs.get('getScrollableEl')()
  // 无 DOM 环境或作者还没把容器交上来：尺寸留在初值，状态转移不受影响
  if (!scrollable)
    return
  const { axis, dir } = axisOf(p)
  const next = measureAxis(scrollable, p.refs.get('getTrackEl')(), axis, dir)
  // 量值没变就不写，免得触发无谓更新
  if (!sameMetrics(next, p.context.get('metrics')))
    p.context.set('metrics', next)
  // 贴在滚动层上的根节点按层在壳内的偏移盒定位：offset* 相对定位祖先的内边距盒，与绝对定位同一参照
  if (p.prop('anchor') === 'layer') {
    const box: ScrollbarLayerBox = {
      x: scrollable.offsetLeft,
      y: scrollable.offsetTop,
      width: scrollable.offsetWidth,
      height: scrollable.offsetHeight,
    }
    // 偏移盒没变就不写
    if (!sameBox(box, p.context.get('layerBox')))
      p.context.set('layerBox', box)
  }
}

/** 写回滚动位置；RTL 横轴要翻回负数。 */
function applyScroll(p: MeasureParams, offset: number): void {
  const scrollable = p.refs.get('getScrollableEl')()
  // 容器还没挂上：无从滚动
  if (!scrollable)
    return
  const { axis, dir } = axisOf(p)
  const raw = toDomScroll(clamp(offset, 0, maxScrollOffset(p.context.get('metrics'))), { axis, dir })
  // 竖轴写 scrollTop，横轴写 scrollLeft
  if (axis === 'vertical')
    scrollable.scrollTop = raw
  else
    scrollable.scrollLeft = raw
  // 立刻回读：原生 scroll 事件要等下一帧派发，且浏览器可能把值夹过
  runMeasure(p)
}

/** 滑块的最小长度：作者给了有限值就取（不小于 0），否则用默认。 */
function minThumbOf(p: Pick<Params<ScrollbarSchema>, 'prop'>): number {
  const declared = p.prop('minThumbSize')
  return declared != null && Number.isFinite(declared) ? Math.max(0, declared) : SCROLL_MIN_THUMB_SIZE
}

/** 判定"已经到头"的容差（px）：滚动量是小数，差不到一像素不算还能滚。 */
const REACH_END_TOLERANCE = 1

/** 通知回调带的明细：当前滚动量与最大滚动量。 */
function detailsOf(p: MeasureParams): { offset: number, max: number } {
  const m = p.context.get('metrics')
  return { offset: m.scroll, max: maxScrollOffset(m) }
}

// 指针进出在四个状态里的分工不同，逐个声明。
/** 收起或将收起时指针进入：这一档悬停露面就转 visible 并稍后重量轨道，否则只记账。 */
const ENTER_SHOWS: Array<Transition<ScrollbarSchema>> = [
  { guard: 'showsOnHover', target: 'visible', actions: ['markPointerInside', 'measureSoon'] },
  { actions: ['markPointerInside'] },
]
/** 收起或收起中收到滚动：这一档滚动露面就转 hiding 开始倒计时，否则只量、记滚动中并通知。 */
const SCROLL_KEEPS_ALIVE: Array<Transition<ScrollbarSchema>> = [
  { guard: 'showsOnScroll', target: 'hiding', actions: ['measure', 'markScrolling', 'reportScroll'] },
  { actions: ['measure', 'markScrolling', 'reportScroll'] },
]

export const scrollbarMachine = createMachine({
  name: 'scrollbar',
  context: ({ cell }) => ({
    // 尺寸是量出来的，不受控、不对外通知
    metrics: cell<ScrollAxisMetrics>(() => ({ defaultValue: EMPTY_METRICS, isEqual: sameMetrics })),
    layerBox: cell<ScrollbarLayerBox>(() => ({ defaultValue: EMPTY_BOX, isEqual: sameBox })),
    pointerInside: cell<boolean>(() => ({ defaultValue: false })),
    drag: cell<ScrollbarSchema['context']['drag']>(() => ({ defaultValue: null })),
    scrolling: cell<boolean>(() => ({ defaultValue: false })),
    coarse: cell<boolean>(() => ({ defaultValue: false })),
    scrollableId: cell<string | null>(() => ({ defaultValue: null })),
    rootMounted: cell<boolean>(() => ({ defaultValue: false })),
    reportedScroll: cell<number>(() => ({ defaultValue: 0 })),
  }),
  refs: () => ({
    getScrollableEl: () => null,
    getTrackEl: () => null,
    getRootEl: () => null,
  }),
  // auto / always 的可见性不看状态，起点落在 visible；其余几档从收着起步，不然挂载那一帧会闪一下
  initialState: ({ prop }) => (alwaysDecided(prop('revealMode') ?? SCROLLBAR_DEFAULT_REVEAL_MODE) ? 'visible' : 'hidden'),
  // 尺寸监听、首帧测量与指针类型探测全程挂着
  effects: ['trackScrollable', 'trackPointerType'],
  on: {
    'MEASURE': { actions: ['measure'] },
    // 这几件在哪个状态下都是同一件事
    'SCROLL.IDLE': { actions: ['clearScrolling'] },
    'TRACK.CLICK': { guard: 'canInteract', actions: ['scrollToTrackPoint'] },
    'STEP': { guard: 'canInteract', actions: ['stepScroll'] },
    'SCROLL.TO': { actions: ['scrollToOffset'] },
  },
  states: {
    // 收起：滚动条不显形。指针进入、滚动按档位决定是否露面，也可直接抓滑块进入拖动
    hidden: {
      on: {
        'POINTER.ENTER': ENTER_SHOWS,
        // 收起态只记账，跳去 hiding 会让滚动条凭空冒出来
        'POINTER.LEAVE': { actions: ['clearPointerInside'] },
        'SCROLL': SCROLL_KEEPS_ALIVE,
        'DRAG.START': { guard: 'canInteract', target: 'dragging', actions: ['startDrag'] },
      },
    },
    // 显形：指针在场或常驻档会留着；指针离开（悬停档）或滚动停下后转 hiding 倒计时
    visible: {
      on: {
        'POINTER.ENTER': { actions: ['markPointerInside'] },
        // 指针离开：悬停露面的档转 hiding 开始倒计时，其余档只记账
        'POINTER.LEAVE': [
          { guard: 'showsOnHover', target: 'hiding', actions: ['clearPointerInside'] },
          { actions: ['clearPointerInside'] },
        ],
        // 指针占着这块地方时滚动只记账，留在 visible：起了倒计时会当着指针的面收起
        // 滚动：指针占着（或常驻档）就留在 visible，只量与通知；否则按档位进 hiding
        'SCROLL': [
          { guard: 'staysVisible', actions: ['measure', 'markScrolling', 'reportScroll'] },
          ...SCROLL_KEEPS_ALIVE,
        ],
        'DRAG.START': { guard: 'canInteract', target: 'dragging', actions: ['startDrag'] },
      },
    },
    // 收起倒计时：hideDelay 到点转 hidden；期间指针进入回 visible，滚动重新计时，抓滑块转 dragging
    hiding: {
      // 进这个态时滚动条可能是刚露出来的，轨道长度得等它真的布局完才量得到
      entry: ['measureSoon'],
      effects: ['waitForHideDelay'],
      on: {
        'after.hideDelay': { target: 'hidden' },
        'POINTER.ENTER': ENTER_SHOWS,
        'POINTER.LEAVE': { actions: ['clearPointerInside'] },
        // reenter 强制重挂计时器，把倒计时推倒重来
        // 滚动：这一档滚动露面就重新倒计时，否则只量与通知
        'SCROLL': [
          { guard: 'showsOnScroll', target: 'hiding', reenter: true, actions: ['measure', 'markScrolling', 'reportScroll'] },
          { actions: ['measure', 'markScrolling', 'reportScroll'] },
        ],
        'DRAG.START': { guard: 'canInteract', target: 'dragging', actions: ['startDrag'] },
      },
    },
    // 拖动滑块：指针会话跟手，松手后按指针是否还在场回 visible 或进 hiding
    dragging: {
      effects: ['trackPointer'],
      on: {
        // 手可以把滑块拖到组件外面，进出的记账照收，但不改状态
        'POINTER.ENTER': { actions: ['markPointerInside'] },
        'POINTER.LEAVE': { actions: ['clearPointerInside'] },
        'SCROLL': { actions: ['measure', 'markScrolling', 'reportScroll'] },
        'DRAG.MOVE': { actions: ['dragScroll'] },
        // 松手后指针还在容器里就留着滚动条，不然开始倒计时
        'DRAG.END': [
          { guard: 'staysVisible', target: 'visible', actions: ['endDrag'] },
          { target: 'hiding', actions: ['endDrag'] },
        ],
      },
    },
  },
  implementations: {
    guards: {
      showsOnHover: ({ prop }) => showsOnHover(prop('revealMode') ?? SCROLLBAR_DEFAULT_REVEAL_MODE),
      showsOnScroll: ({ prop }) => showsOnScroll(prop('revealMode') ?? SCROLLBAR_DEFAULT_REVEAL_MODE),
      canInteract: ({ prop }) => !prop('disabled'),
      // 常驻档恒留；悬停档要指针还在场才留
      staysVisible: ({ prop, context }) => {
        const revealMode = prop('revealMode') ?? SCROLLBAR_DEFAULT_REVEAL_MODE
        // auto / always 的显隐不看状态机：恒为真
        if (alwaysDecided(revealMode))
          return true
        return showsOnHover(revealMode) && context.get('pointerInside')
      },
    },
    actions: {
      measure: params => runMeasure(params),

      /** 推迟一拍再量：滚动条收着时 clientHeight 是 0，要等这一帧提交后才量得到轨道长度。 */
      measureSoon: params => params.flush(() => runMeasure(params)),

      markPointerInside: ({ context }) => context.set('pointerInside', true),
      clearPointerInside: ({ context }) => context.set('pointerInside', false),

      /** 一段滚动的起点：只有从「没在滚」翻成「在滚」那一下才通知。 */
      markScrolling: (params) => {
        // 已经在滚：不重复通知
        if (params.context.get('scrolling'))
          return
        params.context.set('scrolling', true)
        params.prop('onScrollStart')?.(detailsOf(params))
      },

      // 停手到时：结束这一段滚动并通知
      clearScrolling: (params) => {
        // 本来就没在滚：不重复通知
        if (!params.context.get('scrolling'))
          return
        params.context.set('scrolling', false)
        params.prop('onScrollEnd')?.(detailsOf(params))
      },

      // 按下滑块：现量尺寸，记下按下点与当时滚动量作为拖动基准，并通知拖动开始
      startDrag: (params) => {
        const e = params.event.current()
        if (e.type !== 'DRAG.START')
          return
        // 轨道长度按下这一刻现量：此前滚动条多半还收着，量到的是 0
        runMeasure(params)
        const { axis } = axisOf(params)
        params.context.set('drag', {
          origin: axis === 'vertical' ? e.point.clientY : e.point.clientX,
          startScroll: params.context.get('metrics').scroll,
        })
        params.prop('onDragStart')?.(detailsOf(params))
      },

      // 拖动中：指针相对按下点的位移换成滚动量写回容器
      dragScroll: (params) => {
        const e = params.event.current()
        if (e.type !== 'DRAG.MOVE')
          return
        const drag = params.context.get('drag')
        // 没有进行中的拖动：忽略
        if (!drag)
          return
        const { axis, dir } = axisOf(params)
        const current = axis === 'vertical' ? e.point.clientY : e.point.clientX
        const delta = pointerDelta(drag.origin, current, { axis, dir })
        applyScroll(params, scrollFromThumbDrag(drag.startScroll, delta, params.context.get('metrics'), minThumbOf(params)))
      },

      endDrag: (params) => {
        params.context.set('drag', null)
        params.prop('onDragEnd')?.(detailsOf(params))
      },

      // 点轨道：把滑块中心挪到落点
      scrollToTrackPoint: (params) => {
        const e = params.event.current()
        if (e.type !== 'TRACK.CLICK')
          return
        const track = params.refs.get('getTrackEl')()
        // 轨道节点没挂上：无从换算
        if (!track)
          return
        runMeasure(params)
        const { axis, dir } = axisOf(params)
        const offset = trackOffset(e.point, track.getBoundingClientRect(), { axis, dir })
        applyScroll(params, scrollFromTrackPoint(offset, params.context.get('metrics'), minThumbOf(params)))
      },

      // 在当前滚动量上加一个增量（键盘与 scrollBy 走这里）
      stepScroll: (params) => {
        const e = params.event.current()
        if (e.type !== 'STEP')
          return
        runMeasure(params)
        applyScroll(params, params.context.get('metrics').scroll + e.delta)
      },

      /**
       * 滚动量相对上一次通知变了才通知；到头只在跨过末端那一下通知一次。
       * 命令式滚动与拖动当场已经量过，量值与上次通知比，原生 scroll 事件晚到一帧也照样通知得到。
       */
      reportScroll: (params) => {
        const metrics = params.context.get('metrics')
        const previous = params.context.get('reportedScroll')
        // 滚动量没变：不通知
        if (metrics.scroll === previous)
          return
        params.context.set('reportedScroll', metrics.scroll)
        params.prop('onScrollChange')?.(detailsOf(params))
        const max = maxScrollOffset(metrics)
        const atEnd = (offset: number): boolean => max > REACH_END_TOLERANCE && offset >= max - REACH_END_TOLERANCE
        // 刚跨过末端那一下才通知触底
        if (atEnd(metrics.scroll) && !atEnd(previous))
          params.prop('onReachEnd')?.(detailsOf(params))
      },

      // 滚到指定位置，夹在 0 到最大滚动量之间
      scrollToOffset: (params) => {
        const e = params.event.current()
        if (e.type !== 'SCROLL.TO')
          return
        runMeasure(params)
        applyScroll(params, e.offset)
      },
    },
    effects: {
      /**
       * 滚动容器的 scroll 事件与尺寸变化，只能在 DOM 上观察，因此落在效应里。
       * 容器归作者，它可能条件渲染、可能换成另一个盒子：这里盯着「此刻解析到的节点」，
       * 变了就把监听从旧节点挪到新节点；解析不到时投一条诊断，不静默。
       * 推迟一拍首次挂：挂载这一刻作者未必已经把容器交上来。
       *
       * 指针进出同时挂在滚动容器与滚动条根上：hover 档要的是「手还在这一片」，
       * 只听滚动条的话，那条 10px 宽的窄条几乎碰不到。根节点也可能条件渲染，监听跟着它走。
       */
      trackScrollable: ({ refs, send, scope, flush, track, context, prop }) => {
        let disposed = false
        // undefined 是还没对过；null 是对过但没有容器
        let attached: HTMLElement | null | undefined
        let detach: (() => void) | undefined
        /** 此刻打了标记的容器；容器换了或交给原生滚动时撤掉 */
        let marked: HTMLElement | null = null

        const onEnter = (): void => send({ type: 'POINTER.ENTER' })
        const onLeave = (): void => send({ type: 'POINTER.LEAVE' })
        /** 此刻挂着指针监听的根节点；作者换了节点（条件渲染出另一条）就挪过去 */
        let attachedRoot: HTMLElement | null = null

        // 对一眼滚动条根节点：记下它在不在，换了节点就把指针进出监听挪过去
        const syncRoot = (): void => {
          const next = refs.get('getRootEl')()
          context.set('rootMounted', next != null)
          // 还是同一个节点：不动
          if (next === attachedRoot)
            return
          attachedRoot?.removeEventListener('pointerenter', onEnter)
          attachedRoot?.removeEventListener('pointerleave', onLeave)
          next?.addEventListener('pointerenter', onEnter)
          next?.addEventListener('pointerleave', onLeave)
          attachedRoot = next
        }

        // 对容器上的标记：自绘滚动条在场且生效才打标记，其余撤掉
        const syncMark = (): void => {
          // 交给原生滚动的、禁用的（恒不显形）都不藏原生滚动条，容器得留着滚动指示
          const native = context.get('coarse') && !prop('forceVisible')
          const want = !native && !prop('disabled') && attached ? attached : null
          // 标记状态没变
          if (want === marked)
            return
          // 先撤旧标记
          if (marked)
            markHost(marked, -1)
          // 再打新标记
          if (want)
            markHost(want, 1)
          marked = want
        }

        // 给容器挂上滚动、指针进出、尺寸与内容变化监听，返回拆除函数
        const attach = (scrollable: HTMLElement): (() => void) => {
          const win = scope.getWin()
          let idle: ReturnType<Window['setTimeout']> | undefined
          // 每次滚动：通知机器，并重新计时「这一段滚动结束」
          const onScroll = (): void => {
            send({ type: 'SCROLL' })
            // 上一段的结束计时还没到：先清掉重计
            if (idle !== undefined)
              win.clearTimeout(idle)
            // 成段判定不进状态机：它与显隐那四个状态正交，塞进去要给每个状态各写一条
            idle = win.setTimeout(() => {
              idle = undefined
              send({ type: 'SCROLL.IDLE' })
            }, SCROLLBAR_SCROLL_END_DELAY)
          }
          // 不拦滚动、不 preventDefault，用 passive 监听
          scrollable.addEventListener('scroll', onScroll, { passive: true })

          // 这两个事件不冒泡，只在指针进出各自边界时来一次
          scrollable.addEventListener('pointerenter', onEnter)
          scrollable.addEventListener('pointerleave', onLeave)

          // 无布局环境没有 ResizeObserver：不再跟随尺寸变化，滚动与显式 measure() 仍会重量
          const resize = createResizeObserver(win, () => send({ type: 'MEASURE' }))
          resize?.observe(scrollable)
          // 贴在滚动层上时，层在壳内的位置还随并排的兄弟伸缩、增减而变：壳与每个兄弟的尺寸一变、
          // 兄弟一增减，都重量一次偏移盒（兄弟增减后把新来的也盯上）
          const parent = prop('anchor') === 'layer' ? scrollable.parentElement : null
          // 让尺寸监听盯着壳与每个并排的元素兄弟；兄弟增减后会重新登记
          const watchSiblings = (): void => {
            // 不是贴层锚定，或没有尺寸监听：不用盯
            if (!parent || !resize)
              return
            resize.observe(parent)
            // 兄弟里排除滚动容器自己，只盯元素节点
            for (const sibling of parent.children) {
              if (sibling !== scrollable && sibling instanceof win.HTMLElement)
                resize.observe(sibling)
            }
          }
          watchSiblings()
          const siblings = parent && typeof win.MutationObserver === 'function'
            ? new win.MutationObserver(() => {
                watchSiblings()
                send({ type: 'MEASURE' })
              })
            : null
          siblings?.observe(parent!, { childList: true })

          /**
           * 内容长短变了也要重量，而 ResizeObserver 看不见这件事：容器是定高的，
           * 往里塞十行还是一百行，它自己的盒子一动不动，只有 scrollHeight 在变。
           * 一拍里的连续改动并成一次：读 scrollHeight 会强制布局，不合并会把它按帧摊开。
           */
          let queued = false
          const mutate = typeof win.MutationObserver === 'function'
            ? new win.MutationObserver(() => {
                // 这一拍里已经排了重量：合并
                if (queued)
                  return
                queued = true
                queueMicrotask(() => {
                  queued = false
                  send({ type: 'MEASURE' })
                })
              })
            : null
          mutate?.observe(scrollable, { childList: true, subtree: true, characterData: true })

          return () => {
            // 结束计时还没到就清掉
            if (idle !== undefined)
              win.clearTimeout(idle)
            scrollable.removeEventListener('scroll', onScroll)
            scrollable.removeEventListener('pointerenter', onEnter)
            scrollable.removeEventListener('pointerleave', onLeave)
            resize?.disconnect()
            mutate?.disconnect()
            siblings?.disconnect()
          }
        }

        /** 对一眼此刻的容器：同一个就不动；换了先拆旧的再挂新的；没有就投诊断。 */
        // 对一眼容器与根节点：没变就只刷标记；换了先拆旧监听再挂新的；找不到就报诊断
        const sync = (): void => {
          // 已销毁：不再处理
          if (disposed)
            return
          syncRoot()
          const next = refs.get('getScrollableEl')()
          // 还是同一个容器
          if (next === attached) {
            syncMark()
            return
          }
          detach?.()
          detach = undefined
          attached = next
          // 没有容器
          if (!next) {
            syncMark()
            context.set('scrollableId', null)
            // 禁用着的轴不显形，容器暂缺属于预期（例如列表内容懒挂载、还没展开过），不报诊断
            if (prop('disabled'))
              return
            reportDiagnostic({
              code: DIAGNOSTIC_CODES.scrollbarMissingScrollable,
              level: 'warn',
              scope: 'scrollbar',
              message: '滚动条找不到它要管的滚动容器：给 scrollable 一个节点，或给 controls 一个能查到节点的 id；容器后到时调一次 measure()',
            })
            return
          }
          detach = attach(next)
          context.set('scrollableId', next.id || null)
          syncMark()
          // 首次测量排进微任务：同一批挂载的轴先全部挂完、打完标记，再集中读尺寸。
          // 页面上几百条轴（关着的下拉、选择器里各有一条）同时挂载时，逐条「写标记—读尺寸」会把
          // 布局强制刷几百遍；排到微任务里，写全在读之前，整批只排一次布局，量的时机仍在同一拍
          queueMicrotask(() => {
            // 排队期间容器没换也没销毁，才重量
            if (!disposed && attached === next)
              send({ type: 'MEASURE' })
          })
        }

        flush(sync)
        // 容器节点是谁由作者的 props 决定，变了就挪监听；尺寸一变也顺手对一眼，
        // 这样容器后到时作者调 measure() 就能接上；指针类型或 forceVisible 变了要重打标记
        track([
          () => refs.get('getScrollableEl')(),
          () => refs.get('getRootEl')(),
          context.dep('metrics'),
          context.dep('coarse'),
          () => prop('forceVisible'),
          () => prop('disabled'),
        ], sync)

        return () => {
          disposed = true
          detach?.()
          detach = undefined
          attachedRoot?.removeEventListener('pointerenter', onEnter)
          attachedRoot?.removeEventListener('pointerleave', onLeave)
          attachedRoot = null
          // 拆除时撤掉容器上的标记
          if (marked)
            markHost(marked, -1)
          marked = null
        }
      },

      /** 触屏（粗指针）上默认交给原生滚动；外接鼠标等设备切换时跟着变。媒体查询全窗口共用一份 */
      trackPointerType: ({ scope, context }) =>
        watchCoarsePointer(scope.getWin(), coarse => context.set('coarse', coarse)) ?? undefined,

      // 收起倒计时：延时到点发 after.hideDelay
      waitForHideDelay: ({ prop, send }) => {
        const delay = resolveHideDelay(prop('hideDelay'))
        // 延时是非有限值：永不收起，不排期
        if (delay == null)
          return undefined
        return setTimeoutEffect(() => send({ type: 'after.hideDelay' }), delay)
      },

      // 跟手交给指针会话：监听挂在文档上，指针拖出滚动条仍要跟手，系统收走指针也会收尾
      trackPointer: ({ refs, send }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(refs.get('getScrollableEl')()),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: () => send({ type: 'DRAG.END' }),
        })
        return () => session.dispose()
      },
    },
  },
})
