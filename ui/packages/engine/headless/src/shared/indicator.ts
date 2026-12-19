/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 滑动指示器的共用几何：当前项相对列表容器的位置与尺寸，以及几时该重量。
//
// Tabs、RadioGroup segmented 形态的滑块、Anchor、NavigationMenu 的指示器都是容器里一个绝对定位的小元素，
// 位置交给 transform、尺寸交给 inline-size / block-size，数值由这里量出、连接层投成私有槽。

import type { Direction } from '@xihan-ui/core'
import type { AnimationHandle, SpringValue } from '@xihan-ui/motion'
import { createResizeObserver, readDirection } from '@xihan-ui/core'
import { isLiquidMaterial } from '@xihan-ui/core/visual-environment'
import { animate, createSpringValue, readMotion } from '@xihan-ui/motion'
import { roundTo } from './number'

/** 指示器的盒子，逻辑方向：起始缘从行首 / 块首量起，单位 px。 */
export interface IndicatorBox {
  inlineStart: number
  blockStart: number
  inlineSize: number
  blockSize: number
}

/**
 * 量条目相对容器内衬盒的排布位。
 *
 * 沿 offsetParent 链累加到容器，量的是排布位而不是屏幕上的矩形：祖先的 transform
 * （对话框进场时的缩放、标签带的平移）不改变结果；getBoundingClientRect 在这些时候量到的
 * 是缩放后或位移半路上的值，指示器会跟着偏小、偏位。容器必须是条目的定位祖先
 * （指示器绝对定位于它）：条目不在容器里、或定位链越过了容器时返回 null。
 * 链上没有定位祖先可循（宿主不排版、祖先 display: none）时按已经量到的那一段算。
 *
 * 起始缘按书写方向算：RTL 下从容器内衬盒的右缘往左量。方向缺省从容器的计算样式现读，
 * 祖先链上任意一处 dir 或 CSS direction 都算数。
 */
export function measureIndicatorBox(container: HTMLElement, item: HTMLElement, dir?: Direction): IndicatorBox | null {
  // 条目不在容器里：量不了
  if (!container.contains(item))
    return null
  let left = 0
  let top = 0
  let node = item
  // 沿 offsetParent 链往上累加偏移，直到走到容器
  while (node !== container) {
    left += node.offsetLeft
    top += node.offsetTop
    const parent = node.offsetParent as HTMLElement | null
    // 没有定位祖先可循：按已经量到的那一段算
    if (!parent)
      break
    // 容器不是定位祖先：偏移量的是容器外的参照系
    if (parent !== container && !container.contains(parent))
      return null
    // offset* 从定位祖先的内衬边量起；越过中间一层定位祖先时补上它自己的描边
    if (parent !== container) {
      left += parent.clientLeft
      top += parent.clientTop
    }
    node = parent
  }
  const rtl = (dir ?? readDirection(container)) === 'rtl'
  return {
    inlineStart: rtl ? container.clientWidth - left - item.offsetWidth : left,
    blockStart: top,
    inlineSize: item.offsetWidth,
    blockSize: item.offsetHeight,
  }
}

/** 两次量测是否一样：作 cell 的 isEqual 用，量到同一结果不多推一次更新。 */
export function sameIndicatorBox(a: IndicatorBox | null, b: IndicatorBox | null | undefined): boolean {
  // 有一次没量到（null）：两次都没量到才算相同
  if (a == null || b == null)
    return a === b
  return a.inlineStart === b.inlineStart && a.blockStart === b.blockStart
    && a.inlineSize === b.inlineSize && a.blockSize === b.blockSize
}

export interface IndicatorLayoutOptions {
  /** 指示器的定位容器。 */
  container: HTMLElement
  /** 会改变指示器落点的条目；条目增减后按它重新取一遍。 */
  items: () => Iterable<Element>
  /** 要重量了。同一帧里的多次变化只回调一次。 */
  onChange: () => void
}

/**
 * 盯住会让指示器错位的变化：容器与各条目的尺寸（容器变窄换行、条目文案变长）、
 * 条目增减、字体加载完成（换上正式字体后字宽变了）。宿主没有哪种观察器就少盯哪一路，
 * 选中值变化与组件自己的显式重量照常生效。
 */
export function trackIndicatorLayout(win: Window & typeof globalThis, options: IndicatorLayoutOptions): () => void {
  const { container, items, onChange } = options
  let disposed = false
  let frame = 0
  // 合并到下一帧再通知变化；已排过队或已卸载则忽略
  const schedule = (): void => {
    // 已卸载，或已排过队：忽略
    if (disposed || frame)
      return
    frame = win.requestAnimationFrame(() => {
      frame = 0
      // 帧到了仍未卸载才通知
      if (!disposed)
        onChange()
    })
  }

  const resizeObserver = createResizeObserver(win, schedule)
  // 重新登记要观察尺寸的节点：容器与当前所有条目（条目增减后要重来一遍）
  const observeAll = (): void => {
    // 宿主没有 ResizeObserver：少盯这一路
    if (!resizeObserver)
      return
    resizeObserver.disconnect()
    resizeObserver.observe(container)
    // 逐个条目登记观察
    for (const item of items())
      resizeObserver.observe(item)
  }
  observeAll()

  const MutationObserverCtor = win.MutationObserver
  const mutationObserver = typeof MutationObserverCtor === 'function'
    ? new MutationObserverCtor(() => {
        observeAll()
        schedule()
      })
    : null
  mutationObserver?.observe(container, { childList: true, subtree: true })

  const fonts = container.ownerDocument.fonts as FontFaceSet | undefined
  fonts?.addEventListener?.('loadingdone', schedule)

  return () => {
    disposed = true
    // 帧还排着就取消
    if (frame)
      win.cancelAnimationFrame(frame)
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
    fonts?.removeEventListener?.('loadingdone', schedule)
  }
}

/** 指示器沿哪条轴走：横排的条目沿行向，竖排的沿块向。 */
export type IndicatorAxis = 'inline' | 'block'

export interface LiquidIndicatorOptions {
  /** 指示器沿哪条轴走，每次落位时现读：运行期改排布方向也跟得上。 */
  axis: () => IndicatorAxis
  /** 取弹簧的宿主元素：据它判断材质轴与减弱动效、取窗口。拿不到时一律直接落定。 */
  host: () => HTMLElement | null
  /**
   * 要投出去的盒子与拉伸比。拉伸比是指示器沿主轴比目标长出的那一截占目标的比例，
   * 皮肤据它在另一个方向上压扁；直接落定与停稳时为 0。
   *
   * instant：这一落点不经皮肤的过渡、直接到位。只有标准档的换项（key 变了）交给皮肤过渡；
   * 首次落位、同一项的重量（尺寸变化、换上正式字体）与液态档逐帧推着走的都直接到位。
   * 同一项重量出的落点与上一帧相同（换项的同步量与推迟量各跑一遍）时沿用上一帧的判断，
   * 不把正在走的过渡掐掉。连接层把它投成指示器的 data-instant，皮肤在它身上撤掉几何过渡。
   */
  onFrame: (box: IndicatorBox | null, stretch: number, instant: boolean) => void
}

export interface LiquidIndicator {
  /**
   * 落到新盒子。key 是指示器所指的那一项：key 变了、宿主在液态档下、此前已有落点时，
   * 两沿各一支弹簧追过去——去向那一侧的沿用前沿参数，另一侧用后沿参数，途中被拉长、停下时收回；
   * 其余情形直接落定：标准档的换项由皮肤的过渡接手，尺寸变化重量与首次落位直接到位（见 onFrame 的 instant）。
   *
   * glide：同一项的落点是因为条目换了位才挪动的（宿主重排了顺序，条目正沿同一段 move 滑过去），
   * 按换项处理，指示器跟着一起滑，不直接到位。
   */
  place: (box: IndicatorBox | null, key: unknown, options?: { glide?: boolean }) => void
  dispose: () => void
}

/** 条目沿某根轴的起止两条边（起点沿、终点沿） */
function edgesOf(box: IndicatorBox, axis: IndicatorAxis): [number, number] {
  return axis === 'inline'
    ? [box.inlineStart, box.inlineStart + box.inlineSize]
    : [box.blockStart, box.blockStart + box.blockSize]
}

/** 液态档的双沿指示器：两条边各一支弹簧，移动中拉长、停下收回。 */
export function createLiquidIndicator(options: LiquidIndicatorOptions): LiquidIndicator {
  let current: IndicatorBox | null = null
  let target: IndicatorBox | null = null
  let lastKey: unknown
  // 上一帧交出去的「直接到位」：首次落位之前恒为真
  let instant = true
  let axis: IndicatorAxis = 'inline'
  // 起始沿、结束沿各一支；谁领先按这一轮的去向定
  const edges: [SpringValue | null, SpringValue | null] = [null, null]
  // 每一轮弹簧一个编号：上一轮被打断后迟到的收尾不再落定
  let round = 0

  // 停掉两沿的弹簧并清空
  const stopEdges = (): void => {
    edges[0]?.stop()
    edges[1]?.stop()
    edges[0] = null
    edges[1] = null
  }

  // 弹簧每走一步：把两沿的位置合成指示器的盒（起点取较小者，长度为两沿之差），并算出拉长比例交给 onFrame
  const emit = (): void => {
    const [startEdge, endEdge] = edges
    // 还没有落点或弹簧：不输出
    if (!target || !startEdge || !endEdge)
      return
    const start = roundTo(Math.min(startEdge.value, endEdge.value), 1)
    const end = roundTo(Math.max(startEdge.value, endEdge.value), 1)
    const [targetStart, targetEnd] = edgesOf(target, axis)
    const size = Math.max(0, end - start)
    const targetSize = targetEnd - targetStart
    current = axis === 'inline'
      ? { ...target, inlineStart: start, inlineSize: size }
      : { ...target, blockStart: start, blockSize: size }
    const stretch = targetSize > 0 ? Math.max(0, size - targetSize) / targetSize : 0
    // 两沿由弹簧逐帧推着走，皮肤不再补过渡
    instant = true
    options.onFrame(current, Math.round(stretch * 1000) / 1000, instant)
  }

  return {
    // 指示器落到 box（key 标识是哪一项）：液态材质下两沿弹簧追过去，否则直接到位交给皮肤过渡；box 为 null 表示没有落点
    place: (box, key, placing) => {
      const host = options.host()
      const moved = key !== lastKey || !!placing?.glide
      lastKey = key
      axis = options.axis()
      const running = Boolean(edges[0]?.animating || edges[1]?.animating)
      // 同一项又量了一遍（量测本就同步、推迟各跑一遍）：落点没变就接着走；
      // 走到一半落点变了（尺寸变化），两沿改追新落点，位置与速度都不跳
      if (!moved && running && box && target) {
        // 落点变了：两沿改追新落点；没变就接着走
        if (!sameIndicatorBox(box, target)) {
          target = box
          const to = edgesOf(box, axis)
          void edges[0]!.to(to[0])
          void edges[1]!.to(to[1])
        }
        return
      }
      // 不走弹簧的情形：没有落点、首次落位、没换项、没有宿主，或宿主不是液态材质
      if (!box || !current || !moved || !host || !isLiquidMaterial(host)) {
        round++
        stopEdges()
        // 标准档的换项交给皮肤过渡；首次落位与挪动了落点的重量直接到位；重量没挪动落点时沿用上一帧
        if (!box || !current)
          instant = true
        else if (moved)
          instant = false
        else if (!sameIndicatorBox(box, current))
          instant = true
        target = box
        current = box
        options.onFrame(box, 0, instant)
        return
      }
      const from = edgesOf(current, axis)
      const to = edgesOf(box, axis)
      const forward = to[0] + to[1] > from[0] + from[1]
      target = box
      const id = ++round
      const settled = ([0, 1] as const).map((edge) => {
        // 去向那一侧的沿领先：往后走时结束沿用前沿参数，往前走时起始沿用
        const leads = forward ? edge === 1 : edge === 0
        const previous = edges[edge]
        // 上一轮还在走就接着它的位置与速度，位置与速度都不跳
        const value = previous ? previous.value : from[edge]
        const velocity = previous ? previous.velocity : 0
        previous?.stop()
        const next = createSpringValue({ spring: leads ? 'lead' : 'trail', value, target: host, onUpdate: emit })
        edges[edge] = next
        return next.to(to[edge], { velocity })
      })
      emit()
      void Promise.all(settled).then((results) => {
        // 这一轮已被打断，或某支弹簧不是自然停下：不落定
        if (id !== round || results.some(result => result !== 'rest'))
          return
        current = target
        options.onFrame(target, 0, instant)
      })
    },
    dispose: () => {
      round++
      stopEdges()
    },
  }
}

export interface IndicatorPresenceOptions<B> {
  /** 指示条节点，现取；拿不到时落点直接写，不播淡入淡出。 */
  el: () => HTMLElement | null
  /** 机器里此刻的落点。 */
  read: () => B | null
  /** 写落点（连接层按它有无写 hidden）。 */
  write: (box: B | null) => void
  flush: (fn: () => void) => void
}

export interface IndicatorPresence<B> {
  /** 落到新落点；null 表示没有可指的项。 */
  set: (box: B | null) => void
  dispose: () => void
}

/** 取过渡曲线令牌的 CSS 串，读不到时退回 JS 侧的同名缓动。 */
function easeOf(el: Element, name: 'enter' | 'exit'): string {
  return readMotion(el).easingCss(name)
}

/**
 * 指示条的出没：落点从有到无时不当场清掉，先在原处淡出（exit），播完才清，连接层这时才写 hidden；
 * 之前落过位、又从无到有时原地淡入（enter），首次落位直接呈现。淡出途中又有了落点：撤掉淡出、从此刻的透明度淡回来
 */
export function createIndicatorPresence<B>(options: IndicatorPresenceOptions<B>): IndicatorPresence<B> {
  let placed = false
  let leaving: AnimationHandle | null = null
  let fading: AnimationHandle | null = null

  const appear = (el: HTMLElement, from: number): void => {
    fading?.cancel()
    fading = animate(el, [{ opacity: from }, { opacity: 1 }], { duration: readMotion(el).duration('enter'), easing: easeOf(el, 'enter') })
  }

  return {
    // 设置落点：从有到无先在原处淡出再清掉；之前落过位又从无到有则原地淡入；首次落位直接呈现
    set: (box) => {
      const prev = options.read()
      // 没有落点：走淡出
      if (box == null) {
        // 本来就没有落点，或已经在淡出：不重复
        if (prev == null || leaving)
          return
        const el = options.el()
        // 找不到节点：直接清掉
        if (!el) {
          options.write(null)
          return
        }
        fading?.cancel()
        fading = null
        const handle = animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: readMotion(el).duration('exit'), easing: easeOf(el, 'exit'), fill: 'forwards' })
        leaving = handle
        void handle.finished.then(() => {
          // 淡出被新的落点打断（leaving 已换掉）：不清
          if (leaving !== handle)
            return
          leaving = null
          options.write(null)
          // 落定之后撤掉 forwards 留下的透明度：下一次露面从连接层与皮肤给的样子起
          handle.cancel()
        })
        return
      }
      const reveal = placed && (prev == null || leaving != null)
      let from = 0
      // 淡出途中又有了落点：撤掉淡出，记下此刻的透明度作淡入起点
      if (leaving) {
        const el = options.el()
        from = el ? Number(el.ownerDocument.defaultView?.getComputedStyle(el).opacity ?? 0) || 0 : 0
        leaving.cancel()
        leaving = null
      }
      options.write(box)
      placed = true
      // 之前落过位、且是从无到有：等宿主提交后原地淡入
      if (reveal) {
        options.flush(() => {
          const el = options.el()
          // 节点在才淡入
          if (el)
            appear(el, from)
        })
      }
    },
    // 撤掉在途的淡出与淡入
    dispose: () => {
      leaving?.cancel()
      leaving = null
      fading?.cancel()
      fading = null
    },
  }
}
