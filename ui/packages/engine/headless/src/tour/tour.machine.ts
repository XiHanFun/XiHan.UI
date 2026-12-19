/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, PositionResult, PropFn, Scope } from '@xihan-ui/core'
import type { OverlayRelease } from '../shared/overlay/overlay-shell'
import type { TourBoundaryRect, TourPressedPart, TourSchema, TourSpotlightRect, TourStep, TourTarget } from './tour.types'
import { canTakeFocus, requireOverlayKit, setTimeoutEffect, setup } from '@xihan-ui/core'
import { animate, readMotion } from '@xihan-ui/motion'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { followAncestorMotion } from '../shared/dom/ancestor-motion'
import { clampIndex } from '../shared/number'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_PLACEMENT_ANCHORED, overlayPositionOptions } from '../shared/overlay/overlay'
import { setupLayerTransaction, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { sameTourSpotlight, tourSpotlightBox } from './tour.spotlight'

const { createMachine } = setup<TourSchema>()

/** 未指定 placement 时的落位：气泡挂在目标下方。 */
export const TOUR_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_ANCHORED

/** 与共享的 OVERLAY_OFFSET 不同：气泡要给聚光灯的描边与留白让出位置，间距更大。 */
export const TOUR_DEFAULT_OFFSET = 12

/**
 * 气泡贴在目标旁边至少要有的主轴空间（px）。够它就贴在旁边，皮肤按这一侧的可用空间限高、正文在面内滚；
 * 不到它（目标贴着视口边、或几乎与视口等高）就不把气泡挤成一条，改为盖住目标的一部分挪进视口里。
 */
export const TOUR_MIN_SIDE_SPACE = 160

/** 目标缺席时等它出现的缺省时长（ms）。 */
export const TOUR_TARGET_TIMEOUT = 3000

/** 总步数。作者给什么都得先落成非负整数。 */
export function tourStepCount(steps: readonly TourStep[] | undefined): number {
  return Array.isArray(steps) ? steps.length : 0
}

/**
 * 把任意来路的步序夹进 [0, count - 1]。
 * 上界取 count - 1：末步再往前一步就是完成，而完成即关闭，没有多出来的那一格。
 */
export function clampTourStep(step: number | undefined, count: number): number {
  return clampIndex(step ?? 0, count)
}

/** 停在末步了吗。空清单也算末步：一步都没声明时下一步直接完成。 */
export function isTourLastStep(step: number, count: number): boolean {
  return count <= 0 || step >= count - 1
}

/** 取当前步的声明；越界与空清单一律 null。 */
export function currentTourStep(steps: readonly TourStep[] | undefined, step: number): TourStep | null {
  // 清单没传（不是数组）：没有当前步
  if (!Array.isArray(steps))
    return null
  return steps[step] ?? null
}

/** 把步序夹进当前清单的合法区间。 */
function stepOf(prop: PropFn<TourSchema>, raw: number): number {
  return clampTourStep(raw, tourStepCount(prop('steps')))
}

/**
 * 取当前步的目标节点：选择器经 scope 的根节点查（组件可能活在 shadow root 里），元素原样用，函数现调。
 * 已脱离文档的节点量不出几何，按取不到处理。
 */
export function resolveTourTarget(scope: Scope, step: TourStep | null): HTMLElement | null {
  return resolveTourNode(scope, step?.target)
}

/** 取限定区域的节点，规则同步骤的目标；取不到时引导按整个视口进行。 */
export function resolveTourBoundary(scope: Scope, boundary: TourTarget | null | undefined): HTMLElement | null {
  return resolveTourNode(scope, boundary)
}

/** 解析步骤目标：选择器现查（非法选择器当作没有），函数现调，元素直取；节点不在文档里则返回 null。 */
function resolveTourNode(scope: Scope, target: TourTarget | null | undefined): HTMLElement | null {
  // 没声明目标：居中步
  if (!target)
    return null
  let el: HTMLElement | null
  // 选择器字符串：在组件所在的根节点里查
  if (typeof target === 'string') {
    try {
      el = scope.getRootNode().querySelector<HTMLElement>(target)
    }
    catch {
      // 作者手写的选择器可能非法；查不到就是不锚定，不让它抛出去
      return null
    }
  }
  else {
    el = typeof target === 'function' ? target() : target
  }
  return el?.isConnected ? el : null
}

/** 量一遍限定区域与目标的高亮框，写进 context。 */
function measureGeometry({ prop, context, scope, state }: Pick<Params<TourSchema>, 'prop' | 'context' | 'scope' | 'state'>): void {
  // 收起后不再量：退场在最后一次量到的位置播完，下次展开由 entry 清掉重量
  if (state.get() !== 'open')
    return
  const area = resolveTourBoundary(scope, prop('boundary'))
  const box = area?.getBoundingClientRect()
  context.set('boundary', box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null)
  const step = currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
  const target = resolveTourTarget(scope, step)
  // 当前步没有目标，或目标取不到：不画高亮框
  if (!target) {
    context.set('spotlight', null)
    return
  }
  const view = target.ownerDocument.defaultView
  // 没有所属窗口（节点已脱离文档）：同样不画
  if (!view) {
    context.set('spotlight', null)
    return
  }
  context.set('spotlight', tourSpotlightBox(
    target.getBoundingClientRect(),
    prop('spotlightPadding'),
    view.getComputedStyle(target).borderRadius,
  ))
}

// 步序住在 context 的 cell 里，受控/非受控在 cell 收口，这一路不需要影子事件。
// 开合编进 FSM 状态，走守卫对加 CONTROLLED.* 影子事件加 watch 那一套。
export const tourMachine = createMachine({
  name: 'tour',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    value: cell<number>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? 0,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 高亮框由 measureSpotlight 量出来写进来；带 isEqual，量到同一个结果不多推一轮重渲
    spotlight: cell<TourSpotlightRect | null>(() => ({ defaultValue: null, isEqual: sameTourSpotlight })),
    // 限定区域的矩形与高亮框一起量，同样带 isEqual
    boundary: cell<TourBoundaryRect | null>(() => ({ defaultValue: null, isEqual: sameTourSpotlight })),
    // 按压通道：正被按住的那颗按钮，四颗都住在气泡里，只在展开态收事件
    pressed: cell<TourPressedPart | null>(() => ({ defaultValue: null })),
    // 声明的目标等满时长仍没出现：该步按居中呈现
    missingTarget: cell<boolean>(() => ({ defaultValue: false })),
    // 换步进行中：气泡与聚光框一起滑，过渡播完即撤
    stepping: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    reanchor: null,
    followMotion: null,
    stepRound: 0,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 逻辑收起之后，层、消解与焦点域必须等所有视觉退场租约结清才归还。
  effects: ['trackOverlay'],
  // 属性与 context 变化的联动：受控开合回写，换步时的滚动、重定位、重量，以及换步落定的检测
  watch: ({ track, prop, context, action }) => {
    // 受控时用户事件只发意图回调、不自改状态；宿主写回 open 后由这里派发 CONTROLLED.* 无条件回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 步序变了要先把目标滚进视口，再换锚点、重量高亮框；挂在 watch 上，
    // 受控时步序是宿主写进来的，不经过走步动作。换步本身也排一轮落定：
    // 两步的几何恰好相同时不会再有几何更新来收尾，这一轮见不到起播的过渡就当帧落定
    track([context.dep('value')], () => action(['startStepping', 'fadeStepContent', 'scrollTargetIntoView', 'reanchorPosition', 'measureSpotlight', 'awaitStepSettle']))
    // 换步途中几何更新了：等这一轮起播的位置与尺寸过渡播完再撤换步标记
    track([context.dep('position'), context.dep('spotlight')], () => action(['awaitStepSettle']))
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 进入 open：定位 → 高亮 → 消解与焦点。退出 open 时按同序清理。
      effects: ['trackPosition', 'trackSpotlight', 'trackTarget'],
      // 几何在展开那一刻清掉再量：留着上一轮坐标会让这次展开先按旧位置闪一帧。
      // 收起时不清——退场要在原处播完，清成 0 气泡与高亮框会一路滑向视口左上角
      entry: ['clearGeometry', 'endStepping'],
      // 收起即松开：按住 Enter 走完末步或跳过，那颗按钮随内容藏起，不会再来 keyup 或 blur
      exit: ['releasePress'],
      on: {
        // 收起：受控只发意图，非受控转到 closed 并通知
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'VALUE.SET': { actions: ['setValue'] },
        'STEP.PREV': { actions: ['goPrev'] },
        // 末步再走一步即完成：先发 onComplete 再按受控与否关闭
        'STEP.NEXT': [
          { guard: 'isLastStepOpenControlled', actions: ['invokeOnComplete', 'invokeOnClose'] },
          { guard: 'isLastStep', target: 'closed', actions: ['invokeOnComplete', 'invokeOnClose'] },
          { actions: ['goNext'] },
        ],
        // 放弃引导：先发 onSkip 再按受控与否关闭
        'SKIP': [
          { guard: 'isOpenControlled', actions: ['invokeOnSkip', 'invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnSkip', 'invokeOnClose'] },
        ],
        'GEOMETRY.SYNC': { actions: ['recheckTarget', 'reanchorPosition', 'measureSpotlight'] },
        'STEP.SETTLED': { actions: ['endStepping'] },
        // 等到了目标：先滚进视口，再挂锚点、量高亮框
        'TARGET.FOUND': { actions: ['scrollTargetIntoView', 'reanchorPosition', 'measureSpotlight'] },
        // 等不到：该步按居中呈现，锚点与高亮框随之撤掉
        'TARGET.MISSING': { actions: ['markTargetMissing', 'reanchorPosition', 'measureSpotlight'] },
        // 按压通道：首步的上一步是原生禁用，按住它不进按压面；其余三颗照收
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<TourSchema>(),
      isLastStep: ({ prop, context }) => {
        const count = tourStepCount(prop('steps'))
        return isTourLastStep(clampTourStep(context.get('value'), count), count)
      },
      // 末步与受控要一起判：守卫是且的关系，而转移数组按顺序取第一条命中的
      isLastStepOpenControlled: ({ prop, context }) => {
        // 没受控：这一路不适用
        if (prop('open') === undefined)
          return false
        const count = tourStepCount(prop('steps'))
        return isTourLastStep(clampTourStep(context.get('value'), count), count)
      },
      // 上一步在首步是原生 disabled：真实浏览器不会给它派键盘与指针事件，这里再守一道，纯逻辑测试与合成事件也不会把它按下
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        // 只有「上一步」按钮的按下要看是不是首步；其余按钮照常可按
        if (e.type !== 'PRESS.START' || e.part !== 'prev-trigger')
          return true
        return stepOf(prop, context.get('value')) > 0
      },
    },
    actions: {
      // 走完末步与选完即收同属完成了这一轮，报 selection；放弃（SKIP）按来源报 esc / close-trigger，代码调的 skip() 报 programmatic
      ...controlledOpenActions<TourSchema>({ reason: true, extra: event => (event.type === 'STEP.NEXT' ? 'selection' : undefined) }),
      clearOpenedAtMount,
      invokeOnComplete: ({ prop, context }) =>
        prop('onComplete')?.({ step: stepOf(prop, context.get('value')) }),
      invokeOnSkip: ({ prop, context }) =>
        prop('onSkip')?.({ step: stepOf(prop, context.get('value')) }),
      // 越界步序在写入口就夹掉，受控宿主拿到的回调值永远可用
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.SET')
          context.set('value', stepOf(prop, e.value))
      },
      // 先把当前值夹回合法区间再加减：清单变短后内部值可能停在已不存在的步上，
      // 而界面显示的是夹过的那一步
      goPrev: ({ context, prop }) => context.set('value', stepOf(prop, stepOf(prop, context.get('value')) - 1)),
      goNext: ({ context, prop }) => context.set('value', stepOf(prop, stepOf(prop, context.get('value')) + 1)),
      // 展开时清掉上一轮的位置、高亮框与限定区域，等重新量
      clearGeometry: ({ context }) => {
        context.set('position', null)
        context.set('spotlight', null)
        context.set('boundary', null)
      },
      /**
       * 展开着换步：气泡定位层与聚光框投影 data-animating，皮肤只在这一档挂位置与尺寸的过渡，
       * 两者同一段时长、同一条曲线一起滑过去。还没量到过几何（刚展开、居中步）时不挂：没有起点可滑。
       */
      startStepping: ({ context, state }) => {
        // 展开着且量到过几何，才有起点可滑
        if (state.get() === 'open' && (context.get('position') != null || context.get('spotlight') != null))
          context.set('stepping', true)
      },
      /**
       * 展开着换步：气泡里的标题与说明原地淡入，跟着气泡一起滑到新位置，不一下子换掉；
       * 刚展开那一次随气泡进场，不另播（startStepping 只在量到过几何时才挂上换步）
       */
      fadeStepContent: ({ context, scope, flush }) => {
        // 不在换步中：不播淡入
        if (!context.get('stepping'))
          return
        flush(() => {
          const content = scope.getById(scope.partId('tour', 'content'))
          // 标题与说明各淡入一遍
          for (const el of content?.querySelectorAll<HTMLElement>(`[data-scope='tour']:is([data-part='title'], [data-part='description'])`) ?? []) {
            const motion = readMotion(el)
            void animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: motion.duration('enter'), easing: motion.easingCss('enter') })
          }
        })
      },
      /**
       * 换步途中几何更新了一回：宿主把这一帧提交出去之后，等两者身上起播的过渡都播完再报落定。
       * 每回更新各起一轮，只有最新那一轮报——同步量与推迟量、定位引擎的回报先后到，前一轮的过渡还在跑。
       */
      awaitStepSettle: ({ context, refs, scope, send, flush }) => {
        // 不在换步中：无需等落定
        if (!context.get('stepping'))
          return
        const round = refs.get('stepRound') + 1
        refs.set('stepRound', round)
        flush(() => {
          const nodes = [refs.get('getFloatingEl')(), scope.getById(scope.partId('tour', 'spotlight'))]
          const moves = nodes.flatMap(node => node && typeof node.getAnimations === 'function'
            ? node.getAnimations().filter(animation => 'transitionProperty' in animation)
            : [])
          // 只有最新一轮、且仍在换步中，才报落定
          const settle = (): void => {
            if (refs.get('stepRound') === round && context.get('stepping'))
              send({ type: 'STEP.SETTLED' })
          }
          // 两者身上都没有起播的过渡（减弱动效、没有皮肤、宿主没有 Web Animations）：这一帧就是落定
          if (moves.length === 0) {
            settle()
            return
          }
          void Promise.allSettled(moves.map(animation => animation.finished)).then(settle)
        })
      },
      endStepping: ({ context }) => context.set('stepping', false),
      // 记下被按住的按钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.part)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.part)
          context.set('pressed', null)
      },
      releasePress: ({ context }) => context.set('pressed', null),
      markTargetMissing: ({ context }) => context.set('missingTarget', true),
      // 超时后目标才挂上来：remeasure 时再取一次，取到了就回到锚定
      recheckTarget: ({ prop, context, scope }) => {
        // 没被判缺席：无需复查
        if (!context.get('missingTarget'))
          return
        const step = currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
        // 这回取到了：回到锚定
        if (resolveTourTarget(scope, step))
          context.set('missingTarget', false)
      },
      reanchorPosition: ({ refs }) => refs.get('reanchor')?.(),
      // 目标不在视口内先滚进来（nearest：已可见时不动）；量测与定位随后按滚完的布局取
      scrollTargetIntoView: ({ prop, context, scope }) => {
        // 作者关了自动滚动
        if (prop('autoScroll') === false)
          return
        const step = currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
        const target = resolveTourTarget(scope, step)
        target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      },
      /**
       * 量高亮框与限定区域，量两遍：同步那遍照顾展开态里换步，推迟那遍照顾首帧、目标节点刚挂上来、
       * 以及从收起转到展开的那一拍（效应在状态位落定之前挂载，同步那遍读到的还是旧状态）。
       * cell 带 isEqual，两遍量到同一个结果不多推一轮重渲。
       * 推迟那遍之后接着看祖先：它们还在播动画时，这两遍量到的都是半路上的位置。
       */
      measureSpotlight: (params) => {
        measureGeometry(params)
        params.flush(() => {
          measureGeometry(params)
          params.refs.get('followMotion')?.()
        })
      },
    },
    effects: {
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读。
      trackPosition: ({ refs, prop, context, scope, flush }) => {
        const stepNow = (): ReturnType<typeof currentTourStep> => currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
        // 居中步没有锚点（或气泡还没就位）时位置结果一并清掉，否则会留着上一步的坐标
        const orClear = <T>(found: T | null): T | null => {
          // 没找到：清掉上一步留下的位置结果
          if (!found)
            context.set('position', null)
          return found
        }
        return trackOverlayPosition({
          engine: refs.get('position'),
          flush,
          getFloating: () => orClear(refs.get('getFloatingEl')()),
          getAnchor: () => orClear(resolveTourTarget(scope, stepNow())),
          options: () => ({
            ...overlayPositionOptions({
              placement: stepNow()?.placement ?? prop('placement') ?? TOUR_DEFAULT_PLACEMENT,
              offset: prop('offset') ?? TOUR_DEFAULT_OFFSET,
              dir: prop('dir'),
              arrow: true,
              size: true,
            }),
            // 两侧都窄得放不下时宁可盖住目标的一部分，也不让标题或按钮伸到视口外；
            // 盖住时可用空间按整个视口（或限定区域）算，气泡与它取小
            overlap: { minSize: TOUR_MIN_SIDE_SPACE },
            // 限定在区域里时气泡以它为界避让
            boundary: resolveTourBoundary(scope, prop('boundary')) ?? undefined,
          }),
          onResult: result => context.set('position', result),
          // 换步时由 watch 调这个句柄重挂一轮；换锚点先撤旧订阅，引擎的自动跟随不会再跟着旧目标算
          onSchedule: schedule => refs.set('reanchor', schedule),
        })
      },
      /**
       * 高亮框跟随窗口尺寸、滚动与祖先的动画。滚动走捕获段，嵌套滚动容器的滚动也收得到；
       * 高频事件按帧合并，一帧至多量一次。读 DOM 由 measureSpotlight 自己推迟，
       * 这里不必再包一层 flush；disposed 标记仍要留，监听器与 cleanup 之间总有一帧可能被触发。
       */
      trackSpotlight: (params) => {
        const { prop, context, refs, scope, action } = params
        let disposed = false
        let frame = 0
        const win = scope.getWin()
        // 限定区域自己变了尺寸（宿主改布局）也重量；它挪了位置多半伴着滚动或缩放，由下面两路收
        const area = resolveTourBoundary(scope, prop('boundary'))
        let skipFirst = true
        const observer = area && win.ResizeObserver
          ? new win.ResizeObserver(() => {
              // ResizeObserver 挂上去时会立刻回调一次：跳过这一次
              if (skipFirst) {
                skipFirst = false
                return
              }
              // 清理之后迟到的回调不再量
              if (!disposed)
                action(['endStepping', 'measureSpotlight'])
            })
          : null
        observer?.observe(area!)
        // 页面滚动与视口缩放是跟手的重量：先撤换步标记，两者直接到位、不拖尾
        const onResize = (): void => {
          // 清理之后迟到的事件不再量
          if (!disposed)
            action(['endStepping', 'measureSpotlight'])
        }
        // 滚动按帧合并：一帧内只排一次量
        const onScroll = (): void => {
          // 已清理，或这一帧已经排了量：不重复排
          if (disposed || frame)
            return
          frame = win.requestAnimationFrame(() => {
            frame = 0
            // 帧到时若已清理就不量
            if (!disposed)
              action(['endStepping', 'measureSpotlight'])
          })
        }
        // 限定区域或目标的祖先还在播动画（对话框缩放着打开、抽屉滑进来）：高亮框与气泡逐帧跟着走，
        // 播完那一帧再量一次最终位置。每次从头找一遍在播的动画，上一轮跟随随之作废
        let stopFollowing: (() => void) | undefined
        refs.set('followMotion', () => {
          stopFollowing?.()
          const step = currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
          stopFollowing = followAncestorMotion(
            [resolveTourBoundary(scope, prop('boundary')), resolveTourTarget(scope, step)],
            () => {
              // 换步正滑着时不逐帧改终点：过渡会每帧从头起播、原地拖着不走，留到播完那一帧改一次
              if (context.get('stepping'))
                return
              // 定位引擎自己的跟随只管滚动、缩放与偶尔被挤走的锚点，跟不上一路在动的，要重挂一轮
              refs.get('reanchor')?.()
              measureGeometry(params)
            },
            () => action(['reanchorPosition', 'measureSpotlight']),
          )
        })
        action(['scrollTargetIntoView', 'measureSpotlight'])
        win.addEventListener('resize', onResize)
        win.addEventListener('scroll', onScroll, { capture: true, passive: true })
        return () => {
          disposed = true
          refs.set('followMotion', null)
          stopFollowing?.()
          observer?.disconnect()
          // 还有排着的帧：取消
          if (frame)
            win.cancelAnimationFrame(frame)
          win.removeEventListener('resize', onResize)
          win.removeEventListener('scroll', onScroll, { capture: true })
        }
      },
      /**
       * 当前步声明了目标而取不到时等它出现：盯住组件所在的根节点，任何节点增删与属性变化后再取一次，
       * 取到即发 TARGET.FOUND；等满 targetTimeout 仍没有就发 TARGET.MISSING。展开与每次换步重新开始等，
       * 收起即撤掉观察与计时。
       */
      trackTarget: ({ prop, context, scope, send, track }) => {
        let stop: (() => void) | undefined
        // 换步或展开时重新开始等目标：撤旧观察，目标已在就不等，否则监听 DOM 变化并计时
        const sync = (): void => {
          stop?.()
          stop = undefined
          context.set('missingTarget', false)
          const step = currentTourStep(prop('steps'), stepOf(prop, context.get('value')))
          // 没声明目标，或目标已经在：不用等
          if (!step?.target || resolveTourTarget(scope, step))
            return
          const timeout = prop('targetTimeout') ?? TOUR_TARGET_TIMEOUT
          // 0 即不等：当场按居中呈现，不起零时长的计时器——那会让各端在挂载那一帧各自停在不同的中间态
          if (timeout === 0) {
            send({ type: 'TARGET.MISSING' })
            return
          }
          const root = scope.getRootNode()
          const Observer = scope.getWin().MutationObserver
          const observer = Observer
            ? new Observer(() => {
                // DOM 变了但目标仍没出现：继续等
                if (!resolveTourTarget(scope, step))
                  return
                stop?.()
                stop = undefined
                send({ type: 'TARGET.FOUND' })
              })
            : null
          observer?.observe(root, { childList: true, subtree: true, attributes: true })
          const cancelTimer = setTimeoutEffect(() => {
            stop?.()
            stop = undefined
            send({ type: 'TARGET.MISSING' })
          }, timeout)
          stop = () => {
            observer?.disconnect()
            cancelTimer()
          }
        }
        // 只盯步序：清单常以字面量传入，每轮渲染都是新数组，盯它会让等待与超时反复重来
        track([context.dep('value')], sync)
        sync()
        return () => stop?.()
      },
      // 层、消解层与焦点域共享 Presence 生命周期：逻辑关闭先让内容失活，
      // 真正的视觉退场结束后才逆序归还。Tour 本身没有滚动锁或背景失活资源，不能在这里虚构它们。
      trackOverlay: ({ refs, prop, context, scope, send, flush, state, track }) => {
        const config = refs.get('config')
        const registerLayer = refs.get('registerLayer')
        // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
        if (!config || !registerLayer)
          return undefined

        let reactivateFocus: (() => void) | undefined
        let returnFocusNow: (() => void) | undefined
        const acquire = (): OverlayRelease => setupLayerTransaction(registerLayer, (layer, defer) => {
          const kit = requireOverlayKit()
          const getContentEl = refs.get('getContentEl')
          const dismiss = kit.createDismissLayer({
            config,
            layer,
            // 退场帧仍持有 Layer，但不能再接受第二次关闭意图。
            onEscapeKeyDown: (event) => {
              // 已不在展开态，或作者关了 Escape 关闭：拦下这次 Escape
              if (state.get() !== 'open' || !(prop('closeOnEscape') ?? true))
                event.preventDefault()
            },
            // 层外按下或焦点跑到层外：要不要让它关掉引导
            onInteractOutside: (event) => {
              // 退场中，或作者没开层外关闭：拦下这次层外交互
              if (state.get() !== 'open' || !(prop('closeOnInteractOutside') ?? false))
                event.preventDefault()
            },
            // 两个开关都现读 prop，引导中途改也立刻生效
            onDismiss: (reason) => {
              // Escape：开了 closeOnEscape 才放弃；没开就什么也不做
              if (reason === 'escape-key') {
                if (prop('closeOnEscape') ?? true)
                  // Escape 走放弃这条路而不是单纯关闭，onSkip 要发出去
                  send({ type: 'SKIP', src: 'esc' })
                return
              }
              // 指针落在层外、焦点跑到层外都归这一条；closeOnInteractOutside 缺省 false
              if (prop('closeOnInteractOutside') ?? false)
                send({ type: 'CLOSE', src: 'interact-outside' })
            },
          })
          defer(() => dismiss.dispose())

          const focus = kit.createFocusScope({
            config,
            layer,
            flush,
            // 每次读最新 ref，容器晚一拍就位也能命中
            container: () => getContentEl(),
            // 退场内容已经 inert，保留焦点域的归还资格但不再把焦点拉回去；限定在区域里时区域外照常可用，不困焦点
            trapped: () => state.get() === 'open' && context.get('boundary') == null,
            loop: true,
            // 焦点落在 content 容器本身而不是第一个按钮：读屏念完整段文案，Enter/Space 归下一步管。
            // 容器还没显形时回 null，回非空会被当成焦点已安排好
            initialFocus: () => {
              const el = getContentEl()
              return canTakeFocus(el, scope) ? el : null
            },
            restoreFocus: () => true,
          })
          reactivateFocus = focus.reactivate
          returnFocusNow = focus.returnFocus
          defer(() => {
            // 只在引用仍是自己那份时才清掉，避免误清重开后新建的那份
            if (reactivateFocus === focus.reactivate)
              reactivateFocus = undefined
            // 归还焦点的句柄同理
            if (returnFocusNow === focus.returnFocus)
              returnFocusNow = undefined
            focus.dispose()
          })
        }, { registry: config.layerRegistry, flush })

        // 层、消解层、焦点域与模态资源共用一份租约：展开时至多建一次，退场播完才释放，退场途中重开原样复用
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => {
            const release = acquire()
            return Object.assign(() => release(), {
              // 关闭那一刻归还焦点：内容随即 inert，资源要留到退场播完，焦点不能跟着等
              returnFocus: () => returnFocusNow?.(),
              reactivate: () => reactivateFocus?.(),
              // 退场播完后等开在本层里的层（比如内容里一颗按钮的提示）先退栈再释放
              nested: release.nested,
            })
          },
          doc: scope.getDoc(),
          flush,
          scope,
        })
      },
    },
  },
})
