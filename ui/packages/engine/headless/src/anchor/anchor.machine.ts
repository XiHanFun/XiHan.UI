/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, Scope } from '@xihan-ui/core'
import type { IndicatorPresence } from '../shared/indicator'
import type { AnchorIndicatorRect, AnchorNodeMeta, AnchorSchema, AnchorTargetOffset } from './anchor.types'
import { itemValue, queryItems, resolveScrollBehavior, setup } from '@xihan-ui/core'
import { frameLoop } from '@xihan-ui/motion'
import { createIndicatorPresence, createLiquidIndicator, measureIndicatorBox, sameIndicatorBox, trackIndicatorLayout } from '../shared/indicator'
import { anchorItemQuery } from './anchor.anatomy'

const { createMachine } = setup<AnchorSchema>()

/**
 * 指示条的出没：落点从有到无时先在原处淡出、播完才清（连接层这时才写 hidden）；之前落过位、又从无到有时原地淡入。
 * 第一次写落点时建好放进 refs，之后的落点都经它写
 */
function indicatorPresenceOf({ refs, context, flush }: Params<AnchorSchema>): IndicatorPresence<AnchorIndicatorRect> {
  let presence = refs.get('indicatorPresence')
  // 还没建过：第一次写落点时建好放进 refs
  if (!presence) {
    presence = createIndicatorPresence<AnchorIndicatorRect>({
      el: () => refs.get('getListEl')()?.querySelector<HTMLElement>(`[data-scope='anchor'][data-part='indicator']`) ?? null,
      read: () => context.get('indicator'),
      write: box => context.set('indicator', box),
      flush,
    })
    refs.set('indicatorPresence', presence)
  }
  return presence
}

/** 判定线默认贴着滚动容器视口的顶边。 */
export const ANCHOR_DEFAULT_OFFSET = 0

/** 压线判定的容差（px）。布局尺寸带小数，平滑滚动停稳时目标顶边常落在 offset+0.34 这类位置，严格比较会判成还没到。 */
const EDGE_TOLERANCE = 1

/** bounds 缺省时的容差，与 EDGE_TOLERANCE 同值。 */
export const ANCHOR_DEFAULT_BOUNDS = EDGE_TOLERANCE

/** 滚动动过之后，连续这么多帧位置不再变就算停稳。 */
const SETTLE_FRAMES = 3

/**
 * 一直没动过时等的帧数。平滑滚动在头一两帧就会起步，等满这些帧仍没动，就是没有可滚的
 * （目标本就在视野里，或减弱动效下已经瞬移到位）。
 */
const IDLE_FRAMES = 12

/**
 * 判定哪一节算"当前"。
 *
 * @param targets 按文档序排好的目标区块，取最后一个越过判定线的
 * @param offset 判定线距容器视口顶边的距离
 * @param atEnd 滚动容器是否已经到底
 * @param bounds 压线容差，缺省 ANCHOR_DEFAULT_BOUNDS
 */
export function resolveActiveAnchor(
  targets: readonly AnchorTargetOffset[],
  offset: number,
  atEnd: boolean,
  bounds: number = ANCHOR_DEFAULT_BOUNDS,
): string | null {
  // 页面里没有任何目标区块：没有哪一节算当前
  if (targets.length === 0)
    return null
  // 已滚到底：末尾几节可能都很短，谁也越不过判定线，不特判则末条永远高亮不了
  if (atEnd)
    return targets[targets.length - 1]!.value
  let active: string | null = null
  // 文档序里最后一个压线或已越过判定线的区块算当前
  for (const target of targets) {
    // 区块顶边到判定线的距离不超过容差：已压线或已越过
    if (target.top - offset <= bounds)
      active = target.value
  }
  // 一节都没越过 = 还停在首节上方（大图、简介），此时宁可谁都不亮
  return active
}

/** 按 id 取目标区块。 */
function findTargetEl(scope: Scope, id: string): HTMLElement | null {
  return scope.getRootNode().getElementById(id)
}

/** 目录数据摊成元信息：没写 label 的条目，链接文字就是 id 本身。 */
export function anchorNodeMetas(collection: AnchorSchema['props']['collection']): AnchorNodeMeta[] {
  return (collection ?? []).map(node => ({ value: node.value, label: node.label ?? node.value }))
}

/** 目标 id 清单：优先用作者给的，否则按渲染出来的链接现查。 */
function collectTargetIds(targets: AnchorSchema['props']['collection'], list: HTMLElement | null): string[] {
  // 作者给了目录数据就以它为准，否则按渲染出来的链接现查
  if (targets && targets.length > 0)
    return anchorNodeMetas(targets).map(node => node.value)
  return queryItems(list, anchorItemQuery)
    .map(el => itemValue(el))
    .filter((v): v is string => v != null)
}

/** 滚动容器是否已经到底；内容撑不满容器时（scrollHeight == clientHeight）视为未到底，否则空页面会恒判到底。 */
function isScrolledToEnd(container: HTMLElement | null, win: Window): boolean {
  // 在滚动容器里：用容器自己的高度与滚动量判断
  if (container) {
    // 内容撑不满容器：无从滚到底
    if (container.scrollHeight <= container.clientHeight)
      return false
    return container.scrollTop + container.clientHeight >= container.scrollHeight - EDGE_TOLERANCE
  }
  // 视口高度取 documentElement.clientHeight 而非 win.innerHeight：后者把横向滚动条那条也算进高度，
  // 而 scrollHeight 不含它，口径一混、页面一出横向滚动条就会提前十几像素判成到底
  const doc = win.document.documentElement
  const viewport = doc.clientHeight
  // 整页内容撑不满视口：同样无从滚到底
  if (doc.scrollHeight <= viewport)
    return false
  return win.scrollY + viewport >= doc.scrollHeight - EDGE_TOLERANCE
}

export const anchorMachine = createMachine({
  name: 'anchor',
  context: ({ prop, cell }) => ({
    value: cell<string | null>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? null,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 量测结果不受控、不对外通知
    indicator: cell<AnchorIndicatorRect | null>(() => ({ defaultValue: null, isEqual: sameIndicatorBox })),
    indicatorStretch: cell<number>(() => ({ defaultValue: 0 })),
    // 指示器这一落点直接到位（首次落位与同一项的重量），还是交给皮肤滑过去（标准档换项）
    indicatorInstant: cell<boolean>(() => ({ defaultValue: true })),
    // 按压通道：正被按住的链接（按 value 记），与激活项、平滑滚动锁无关
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    getTargetEl: () => null,
    getListEl: () => null,
    liquidIndicator: null,
  }),
  initialState: () => 'idle',
  // 挂载即量一次指示条
  entry: ['measureIndicator'],
  effects: ['trackScroll', 'trackIndicatorLayout', 'trackLiquidIndicator'],
  watch: ({ track, context, action }) => {
    // 激活值一变就重量指示条
    track([context.dep('value')], () => action(['measureIndicator']))
  },
  // 按压通道挂根级：按住 Enter 激活的那一下会把机器送进 scrolling，keyup 在那里到达，两个状态都要认。
  // 锚点没有禁用，也没有整组不可点的时刻，守卫只把事件形状核一遍
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // 空闲：由观察器报告当前节；点击链接时按是否开了平滑滚动决定要不要进 scrolling
    idle: {
      on: {
        // 观察器报告当前节：直接采用
        'SPY.RESOLVE': { actions: ['setValue'] },
        // 点击当场切换激活值，不等观察器
        // 点击链接：开了平滑滚动就转 scrolling 并开始滚；否则只切换激活值，由浏览器原生跳转
        'LINK.CLICK': [
          { guard: 'isSmooth', target: 'scrolling', actions: ['setValue', 'scrollToTarget'] },
          { actions: ['setValue'] },
        ],
        'VALUE.SET': { actions: ['setValue'] },
      },
    },
    // 平滑滚动中：锁住观察器的结果，滚到目标、被改写或停稳后才回到 idle
    scrolling: {
      effects: ['waitForScrollSettle'],
      on: {
        // 滚到目标才解锁，途中扫过的区块不采信
        'SPY.RESOLVE': { guard: 'isTargetReached', target: 'idle' },
        // 锁定期间再点别处：换目标重新滚，reenter 重新从头判定停稳
        // 锁定期间再点链接：仍是平滑滚动就换目标重滚，否则解锁回 idle 并只切换激活值
        'LINK.CLICK': [
          { guard: 'isSmooth', target: 'scrolling', reenter: true, actions: ['setValue', 'scrollToTarget'] },
          { target: 'idle', actions: ['setValue'] },
        ],
        // 永远滚不到目标（最后一节贴着页底、顶不到判定线）：滚动停稳即解锁
        'SCROLL.SETTLE': { target: 'idle' },
        // 程序化改写优先于滚动锁
        'VALUE.SET': { target: 'idle', actions: ['setValue'] },
      },
    },
  },
  implementations: {
    guards: {
      isSmooth: ({ prop }) => !!prop('smooth'),
      isTargetReached: ({ context, event }) => {
        const e = event.current()
        // value 与 defaultValue 皆缺省时 cell 初值是 undefined，先归一成 null 再比：
        // 不归一则"观察器报 null、当前也没有激活项"这一路永远判不成立，锁只能等兜底计时器
        return e.type === 'SPY.RESOLVE' && e.value === (context.get('value') ?? null)
      },
      canPress: ({ event }) => event.current().type === 'PRESS.START',
    },
    actions: {
      // 记下正被按住的是哪一条链接
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一条链接的 keyup 不该把正按着的这条松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的正是按着的那一条才清掉
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      // 写入激活项：观察器结算、点击链接与程序化设值三路都走这里
      setValue: ({ context, event }) => {
        const e = event.current()
        // 其余事件不带 value：不处理
        if (e.type === 'SPY.RESOLVE' || e.type === 'LINK.CLICK' || e.type === 'VALUE.SET')
          context.set('value', e.value)
      },

      /** 滚到目标区块，按 offset 让出吸顶高度。不走 scrollIntoView：它没法让出吸顶栏，目标会正好被栏压住。 */
      scrollToTarget: ({ refs, prop, scope, event }) => {
        const e = event.current()
        if (e.type !== 'LINK.CLICK')
          return
        const target = findTargetEl(scope, e.value)
        // 目标区块还没渲染出来：不滚
        if (!target)
          return
        const offset = prop('offset') ?? ANCHOR_DEFAULT_OFFSET
        const top = target.getBoundingClientRect().top
        const container = refs.get('getTargetEl')()
        // 减弱动效档下降成瞬移，与 back-top 走同一条归一化；按滚动目标所在的作用域判断
        const behavior = resolveScrollBehavior('smooth', scope, container ?? scope.getDoc().scrollingElement)
        // 在容器里滚：按容器自己的顶边算位移，否则滚整个窗口
        if (container) {
          const delta = top - container.getBoundingClientRect().top - offset
          container.scrollTo?.({ top: container.scrollTop + delta, behavior })
          return
        }
        const win = scope.getWin()
        win.scrollTo?.({ top: win.scrollY + top - offset, behavior })
      },

      /**
       * 量指示条。必须量两遍：同步那遍照顾"链接早就在 DOM 里"的常规情形，推迟那遍照顾首帧
       * （WC 侧的身份标记要等首次 wire 才写上，这一刻一条链接都查不到）。cell 带 isEqual，量到同一结果不会多推更新。
       */
      measureIndicator: (params) => {
        const { refs, prop, context, flush } = params
        // 量一次指示条落点：没有激活项或找不到对应链接时落点为空，指示条淡出
        const run = (): void => {
          const list = refs.get('getListEl')()
          const value = context.get('value')
          // 量到的落点交给液态指示器：液态档下选中项一变，两沿走弹簧过去；其余直接落定
          const place = (box: AnchorIndicatorRect | null): void => {
            const liquid = refs.get('liquidIndicator')
            // 液态指示器已建好：交给它走弹簧到新落点
            if (liquid) {
              liquid.place(box, value)
            }
            else {
              // 指示器的落位器建起之前（挂载即量的那一次）：首次落位，直接到位
              indicatorPresenceOf(params).set(box)
              context.set('indicatorInstant', true)
            }
          }
          // 目录还没挂上或没有激活项：不显示指示条
          if (!list || value == null) {
            place(null)
            return
          }
          const link = queryItems(list, anchorItemQuery).find(el => itemValue(el) === value)
          // 激活值对应的链接不在目录里：同样不显示
          if (!link) {
            place(null)
            return
          }
          // 量排布位而不是 rect：目录放在正在缩放进场的浮层里时 rect 量到的是缩小后的值。
          // 方向缺省从目录现读，与皮肤按 :dir(rtl) 翻转位移同一个来源
          place(measureIndicatorBox(list, link, prop('dir')))
        }
        run()
        flush(run)
      },
    },
    effects: {
      /** 液态档的双沿指示器：建好放进 refs，先把眼下的落点交给它，之后的落位都经它走。 */
      trackLiquidIndicator: (params) => {
        const { refs, prop, context } = params
        const liquid = createLiquidIndicator({
          axis: () => (prop('orientation') === 'vertical' ? 'block' : 'inline'),
          host: () => refs.get('getListEl')(),
          // 液态指示器每一帧回报：写落点、拉伸比例与是否直接到位
          onFrame: (box, stretch, instant) => {
            indicatorPresenceOf(params).set(box)
            context.set('indicatorStretch', stretch)
            context.set('indicatorInstant', instant)
          },
        })
        liquid.place(context.get('indicator'), context.get('value'))
        refs.set('liquidIndicator', liquid)
        return () => {
          liquid.dispose()
          refs.get('indicatorPresence')?.dispose()
          refs.set('indicatorPresence', null)
          refs.set('liquidIndicator', null)
        }
      },
      /** 目录或链接变尺寸、链接增减、字体加载完成都会让指示条错位：合并到一帧重量。 */
      trackIndicatorLayout: ({ refs, scope, action, flush }) => {
        let disposed = false
        let stop: (() => void) | undefined
        const win = scope.getWin()
        // 与滚动观察器同一时机：React 的祖先 ref 在子组件 layout effect 之后才附着，延到提交后的微任务再取
        flush(() => {
          win.queueMicrotask(() => {
            // 等到微任务执行时效应已清理：不再挂监听
            if (disposed)
              return
            const list = refs.get('getListEl')()
            // 目录列表还没挂上：没有要观察的东西
            if (!list)
              return
            stop = trackIndicatorLayout(win, {
              container: list,
              items: () => queryItems(list, anchorItemQuery),
              onChange: () => action(['measureIndicator']),
            })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },

      /**
       * 滚动停稳判定：逐帧读滚动位置，不按毫秒猜平滑滚动要走多久——浏览器的时长随距离变，
       * 减弱动效下还是瞬移。动过之后连续几帧不变即停稳；一直没动过则多等一些帧。
       */
      waitForScrollSettle: ({ refs, scope, send }) => {
        const win = scope.getWin()
        const read = (): number => refs.get('getTargetEl')()?.scrollTop ?? win.scrollY
        let last = read()
        let moved = false
        let still = 0
        return frameLoop(win, () => {
          const now = read()
          // 位置变了：记下滚动过，并把静止帧数清零
          if (now !== last) {
            moved = true
            still = 0
            last = now
            return
          }
          still++
          // 连续静止够久才算停稳：滚动过的少等，一直没动过的多等一些帧
          if (still >= (moved ? SETTLE_FRAMES : IDLE_FRAMES))
            send({ type: 'SCROLL.SETTLE' })
        })
      },

      /** 滚动观察器：每次滚动重量各区块顶边，结算出当前是哪一节。 */
      trackScroll: ({ refs, prop, scope, send, action, flush }) => {
        let disposed = false
        let detach: (() => void) | undefined
        const win = scope.getWin()

        // 量各区块顶边，结算出当前该是哪一节并报给机器
        const resolve = (): void => {
          // 效应已清理：迟到的回调作废
          if (disposed)
            return
          const ids = collectTargetIds(prop('collection'), refs.get('getListEl')())
          // 没有可追踪的目标：不结算
          if (ids.length === 0)
            return
          const container = refs.get('getTargetEl')()
          // 判定原点：整页滚动时是视口顶边，容器滚动时是容器自己的顶边
          const originTop = container ? container.getBoundingClientRect().top : 0
          const offsets: AnchorTargetOffset[] = []
          // 逐个量目标区块顶边（相对判定原点）
          for (const id of ids) {
            const el = findTargetEl(scope, id)
            // 区块尚未渲染：跳过
            if (el)
              offsets.push({ value: id, top: el.getBoundingClientRect().top - originTop })
          }
          // 一个目标都没找到 = 区块还没渲染出来，此时报 null 会把作者给的初值抹掉
          if (offsets.length === 0)
            return
          send({
            type: 'SPY.RESOLVE',
            value: resolveActiveAnchor(
              offsets,
              prop('offset') ?? ANCHOR_DEFAULT_OFFSET,
              isScrolledToEnd(container, win),
              prop('bounds') ?? ANCHOR_DEFAULT_BOUNDS,
            ),
          })
        }

        // 推迟一拍再挂，等链接、目标区块与滚动容器 ref 就位
        flush(() => {
          // React 的祖先 ref 在子组件 layout effect 之后才附着；延到提交后的微任务再解析。
          win.queueMicrotask(() => {
            // 等到微任务执行时效应已清理：不再监听
            if (disposed)
              return
            const source: EventTarget = refs.get('getTargetEl')() ?? win
            const onScroll = (): void => resolve()
            // 窗口尺寸变化后归属与指示条位置都要重算
            const onResize = (): void => {
              // 效应已清理后迟到的 resize：忽略
              if (disposed)
                return
              resolve()
              action(['measureIndicator'])
            }
            source.addEventListener('scroll', onScroll, { passive: true })
            win.addEventListener('resize', onResize)
            detach = (): void => {
              source.removeEventListener('scroll', onScroll)
              win.removeEventListener('resize', onResize)
            }
            resolve()
          })
        })

        return () => {
          disposed = true
          detach?.()
        }
      },
    },
  },
})
