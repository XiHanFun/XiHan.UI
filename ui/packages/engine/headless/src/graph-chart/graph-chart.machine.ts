/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { GraphSimulationRef } from './graph-chart.model'
import type { GraphChartSchema } from './graph-chart.schema'
import type { GraphDrag, GraphView } from './graph-chart.types'
import { reportDiagnostic, setup } from '@xihan-ui/core'
import { frameLoop, frameNow, readMotion, resolveMotionPreference } from '@xihan-ui/motion'
import {
  CHART_DRAG_SLOP,
  chartBaseActions,
  chartBaseContext,
  chartBaseRefs,
  chartBaseTransitions,
  memoizeLast,
  notifyChartActive,
  trackChartViewport,
} from '../shared/chart'
import { GRAPH_HOME_VIEW, graphActive, graphDetails, graphMarkKey, graphModelOf, graphViewOf } from './graph-chart.logic'
import { createGraphPipeline, createGraphSimulation, graphEntryScene } from './graph-chart.model'

const { createMachine } = setup<GraphChartSchema>()

/** 拖着的节点：模拟一直保持这么热，邻居跟着动；松手后降到 0、冷却到收敛。 */
const DRAG_ALPHA = 0.3

type GraphParams = Params<GraphChartSchema>

/** 两份视图等不等：按值比，受控时宿主每次给新对象也不算变化。 */
function sameView(a: GraphView, b: GraphView | undefined): boolean {
  return !!b && a.k === b.k && a.x === b.x && a.y === b.y
}

/** 屏幕坐标 → 画布世界坐标：减去平移、除以缩放（布局坐标在世界系里）。 */
function toWorld(view: GraphView, at: { x: number, y: number }): { x: number, y: number } {
  return { x: (at.x - view.x) / view.k, y: (at.y - view.y) / view.k }
}

/** 把模拟里各节点的当前坐标写回 positions，管线据此盖在底图上。 */
function writePositions({ context }: GraphParams, ref: GraphSimulationRef): void {
  const out: Record<string, { x: number, y: number }> = {}
  ref.ids.forEach((id, i) => {
    const p = ref.sim.nodes[i]!
    out[id] = { x: p.x, y: p.y }
  })
  context.set('positions', out)
}

/** 停掉视图补间的逐帧循环并清掉记录。 */
function stopViewTween({ refs }: Pick<GraphParams, 'refs'>): void {
  refs.get('viewTween')?.stop()
  refs.set('viewTween', null)
}

/** 画面从 from 补到 to（move / continuous）：逐帧把补到半路的视图写进 shownView，播完撤掉，画面回到逻辑视图。 */
function startViewTween({ context, refs, scope, send }: GraphParams, from: GraphView, to: GraphView): void {
  stopViewTween({ refs })
  const plot = scope.getById(scope.partId('graph-chart', 'plot'))
  // 绘图区还没挂上，或起止视图一样：没有可补的
  if (!plot || sameView(from, to)) {
    // 画面还停在半路视图：撤掉，回到逻辑视图
    if (context.get('shownView'))
      context.set('shownView', null)
    return
  }
  const win = scope.getWin()
  const motion = readMotion(plot)
  const stop = frameLoop(win, () => send({ type: 'VIEW.FRAME' }))
  refs.set('viewTween', { from, to, startedAt: frameNow(win), duration: motion.duration('move'), ease: motion.easing('continuous'), stop })
}

/** 停掉节点模拟的逐帧冷却循环。 */
function stopSettle({ refs }: GraphParams): void {
  refs.get('settle')?.()
  refs.set('settle', null)
}

/** 关了过渡或减弱动效时不逐帧放模拟：拖着时每一步当场推进，松手后一次跑到收敛。 */
function reduced({ refs, prop }: GraphParams): boolean {
  return prop('animated') === false || resolveMotionPreference(refs.get('getViewportEl')() ?? refs.get('getRootEl')()) === 'reduce'
}

/** 拖着的节点开始推动布局：建（或接上）力导向模拟，把它钉在指针处并加热，邻居跟着动。拖的是空白（平移画布）时不做事。 */
function pinDragged(params: GraphParams, drag: GraphDrag, at: { x: number, y: number }): void {
  const { refs, scope, send } = params
  // 拖的是空白（平移画布）：不需要模拟
  if (drag.id == null)
    return
  const model = graphModelOf(params)
  const layout = model.scene?.layout
  // 没有底图或布局（还没量过尺寸）：不模拟
  if (!model.base || !layout)
    return
  // 接着上一次还没冷却完的模拟拖：位置连续，不重建
  let ref = refs.get('simulation')
  // 没有可接的模拟，或底图已换了：重建，起点取当前已摆好的位置
  if (!ref || ref.base !== model.base) {
    ref = createGraphSimulation(model.base, layout.placed)
    refs.set('simulation', ref)
  }
  const i = ref.index.get(drag.id)
  // 拖的节点不在模拟里：不处理
  if (i == null)
    return
  const world = toWorld(drag.view, at)
  ref.sim.fix(i, world.x, world.y)
  ref.sim.reheat(Math.max(ref.sim.alpha(), DRAG_ALPHA))
  ref.sim.setAlphaTarget(DRAG_ALPHA)
  refs.set('dragPinned', true)
  const win = scope.getWin()
  // 减弱动效、没有窗口，或已有冷却循环在跑：不另起逐帧循环
  if (!reduced(params) && win && !refs.get('settle'))
    refs.set('settle', frameLoop(win, () => send({ type: 'SIM.FRAME' })))
}

// 关系图的机器只存事实：视口量出来的尺寸与度量、指针命中了哪个节点、键盘锚点在哪、图例怎么显隐、拖动后的位置与画布视图。
// 底图在管线里；拖动时另建一个活着的模拟，逐帧把位置写回 positions，管线只把它盖在底图上。
export const graphChartMachine = createMachine({
  name: 'graph-chart',
  context: (params) => {
    const { cell } = params
    return {
      ...chartBaseContext(params),
      positions: cell<GraphChartSchema['context']['positions']>(() => ({ defaultValue: null })),
      // 画布视图：给了 view 即受控，写入只发 onViewChange
      view: cell<GraphView>(() => ({
        value: params.prop('view'),
        defaultValue: params.prop('defaultView') ?? GRAPH_HOME_VIEW,
        isEqual: sameView,
        onChange: view => params.prop('onViewChange')?.({ view }),
      })),
      shownView: cell<GraphView | null>(() => ({ defaultValue: null })),
      drag: cell<GraphChartSchema['context']['drag']>(() => ({ defaultValue: null })),
    }
  },
  refs: () => ({
    ...chartBaseRefs(),
    pipeline: createGraphPipeline(),
    simulation: null,
    settle: null,
    dragMoved: false,
    dragPinned: false,
    viewTween: null,
    viewTarget: null,
    extent: memoizeLast((positions: GraphChartSchema['context']['positions'], view: GraphView) => ({ positions, view })),
  }),
  computed: {
    scene: params => graphModelOf(params).scene?.scene ?? null,
  },
  initialState: () => 'idle',
  // 建机器就核一遍规格：watch 只在依赖变化时跑，挂载那一刻的不合法组合得在这里报
  entry: ['reportIssues'],
  effects: ['trackViewport', 'stopSimulation', 'stopViewTween'],
  // 依赖变了就触发动作：通知激活节点、核对规格、作废拖动位置、安排场景过渡、跟随视图
  watch: ({ track, context, action, prop, computed }) => {
    // 激活的节点由这几处合成，任一变都要重算；合成结果没变时 notifyActive 自己会闭嘴
    track([
      context.dep('hover'),
      context.dep('focused'),
      context.dep('focusWithin'),
      context.dep('dismissed'),
      context.dep('activeKey'),
      context.dep('hiddenSeries'),
      () => prop('nodes'),
      () => prop('links'),
      () => prop('locale'),
    ], () => action(['notifyActive']))
    track([() => prop('nodes'), () => prop('links'), () => prop('layout'), () => prop('root')], () => action(['reportIssues']))
    // 数据、布局、尺寸或图例显隐一变，拖动后的位置就作废；zoom 关掉时视图回到原样
    track([
      () => prop('nodes'),
      () => prop('links'),
      () => prop('layout'),
      () => prop('root'),
      () => prop('zoom'),
      context.dep('size'),
      context.dep('hiddenSeries'),
    ], () => action(['resetPositions']))
    // 目标场景换了（数据、图例显隐、尺寸、度量）就安排过渡；animated 改了也要重新核一遍
    track([() => computed('scene'), () => prop('animated')], () => action(['syncTransition']))
    // 逻辑视图变了：落到键盘缩放的目标就从画面此刻补过去，别的改动当场落定
    track([context.dep('view')], () => action(['followView']))
  },
  on: {
    ...chartBaseTransitions<GraphChartSchema>(),
    'DRAG.START': { actions: ['startDrag'] },
    'DRAG.MOVE': { actions: ['moveDrag'] },
    'DRAG.END': { actions: ['endDrag'] },
    'SIM.FRAME': { actions: ['advanceSimulation'] },
    'VIEW.SET': { actions: ['setView'] },
    'VIEW.ANIMATE': { actions: ['animateView'] },
    'VIEW.FRAME': { actions: ['stepView'] },
  },
  states: {
    idle: {},
  },
  implementations: {
    actions: {
      ...chartBaseActions<GraphChartSchema>({
        markKeyOf: (params, ref) => graphMarkKey(graphModelOf(params), ref),
        // 节点从圆心一起长出，连线淡入：关系是整张一起读的，不按分组错开
        transition: {
          entry: graphEntryScene,
          stagger: false,
          revealEasing: 'enter',
          // 拖动与平移缩放是直接操纵：画面跟手，不播过渡
          extent: ({ refs, context, prop }) => refs.get('extent')(context.get('positions'), graphViewOf(prop, context)),
        },
      }),

      // 开始拖动：记下拖动并清掉悬停。只是按下还不推动布局，挪过阈值（见 moveDrag）才开始模拟，单纯点一下节点不惊动别的节点；
      // 上一次拖动还在冷却、节点正在动时例外，当场钉住按下的那个，免得它从指针下面滑走
      startDrag: (params) => {
        const { context, refs, event } = params
        const e = event.current()
        if (e.type !== 'DRAG.START')
          return
        context.set('drag', e.drag)
        context.set('hover', null)
        refs.set('dragPinned', false)
        if (refs.get('settle'))
          pinDragged(params, e.drag, e.at)
      },

      // 拖动中移动：把节点钉在新的指针位置
      moveDrag: (params) => {
        const { context, refs, event } = params
        const e = event.current()
        const drag = context.get('drag')
        // 没有进行中的拖动，或拖的是画布（画布平移走 VIEW.SET）：这里不管
        if (e.type !== 'DRAG.MOVE' || !drag || drag.id == null)
          return
        // 位移超过阈值才算拖过，松手后补派的 click 据此不当作按下
        if (Math.hypot(e.at.x - drag.from.x, e.at.y - drag.from.y) > CHART_DRAG_SLOP)
          refs.set('dragMoved', true)
        // 节点还没钉住：没挪过阈值按点击算，布局不动；挪过了从这里开始模拟
        if (!refs.get('dragPinned')) {
          if (!refs.get('dragMoved'))
            return
          pinDragged(params, drag, e.at)
        }
        const ref = refs.get('simulation')
        const i = ref?.index.get(drag.id)
        // 模拟已撤掉，或节点不在模拟里：不处理
        if (!ref || i == null)
          return
        const at = toWorld(drag.view, e.at)
        ref.sim.fix(i, at.x, at.y)
        // 没有逐帧循环（减弱动效）时当场推进一步
        if (!refs.get('settle')) {
          ref.sim.tick(1)
          writePositions(params, ref)
        }
      },

      // 结束拖动：清掉拖动状态；拖的是节点时松开钉住的节点并让模拟降温
      endDrag: (params) => {
        const { context, refs } = params
        const drag = context.get('drag')
        context.set('drag', null)
        // 没有拖动，拖的是画布，或只是点了一下节点、没推动过布局：到此为止
        if (!drag || drag.id == null || !refs.get('dragPinned'))
          return
        const ref = refs.get('simulation')
        const i = ref?.index.get(drag.id)
        // 模拟已撤掉，或节点不在模拟里：不处理
        if (!ref || i == null)
          return
        ref.sim.release(i)
        ref.sim.setAlphaTarget(0)
        // 没有逐帧循环时一次冷却到收敛
        if (!refs.get('settle')) {
          ref.sim.run()
          writePositions(params, ref)
          refs.set('simulation', null)
        }
      },

      // 逐帧推进模拟一步，并把位置写回
      advanceSimulation: (params) => {
        const { context, refs } = params
        const ref = refs.get('simulation')
        // 模拟已被撤掉：停掉循环
        if (!ref) {
          stopSettle(params)
          return
        }
        ref.sim.tick(1)
        writePositions(params, ref)
        // 松了手、冷却到了底：停下循环，撤掉模拟
        if (!context.get('drag') && ref.sim.alpha() < 0.001) {
          stopSettle(params)
          refs.set('simulation', null)
        }
      },

      // 外部或交互改视图：写入逻辑视图，当场落定
      setView: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'VIEW.SET')
          return
        // 滚轮、拖动与程序改视图都是当场落定：键盘缩放还在补间就撤掉它
        stopViewTween({ refs })
        refs.set('viewTarget', null)
        // 画面还停在补间半路的视图：清掉，回到逻辑视图
        if (context.get('shownView'))
          context.set('shownView', null)
        const drag = context.get('drag')
        // 平移画布且位置确实变了：记为拖过，吃掉松手后补派的 click
        if (drag && drag.id == null && (e.view.x !== drag.view.x || e.view.y !== drag.view.y))
          refs.set('dragMoved', true)
        context.set('view', e.view)
      },

      /**
       * 键盘缩放与回到原样：逻辑视图当场落到目标（只派发一次 view-change），画面从此刻补过去（move / continuous），不一步跳过去。
       * 缩放走几何插值、平移按缩放的线性插值走，绕绘图区中心缩放时中心那一点全程不动。受控时画面停在此刻，等宿主写回目标才补；
       * 减弱动效下直接到位；滚轮与拖动跟手，不走这里
       */
      animateView: (params) => {
        const { context, refs, scope, event } = params
        const e = event.current()
        if (e.type !== 'VIEW.ANIMATE')
          return
        const shown = context.get('shownView') ?? context.get('view')
        stopViewTween({ refs })
        const plot = scope.getById(scope.partId('graph-chart', 'plot'))
        // 没排版（隐藏着、无布局的宿主）画面看不见，减弱动效下不补：都直接到位
        if (!plot || plot.getClientRects().length === 0 || resolveMotionPreference(plot) === 'reduce') {
          refs.set('viewTarget', null)
          // 画面还停在半路视图：清掉，直接到位
          if (context.get('shownView'))
            context.set('shownView', null)
          context.set('view', e.view)
          return
        }
        // 逻辑视图已经是目标（补间途中又按了一次同一档）：view 不会再变，直接从画面此刻补过去
        if (sameView(e.view, context.get('view'))) {
          refs.set('viewTarget', null)
          startViewTween(params, shown, e.view)
          return
        }
        // 画面先停在此刻，view 落到目标时（followView）再从这里补过去：同一次提交里画面不会先跳到目标
        refs.set('viewTarget', e.view)
        context.set('shownView', shown)
        context.set('view', e.view)
      },
      // 逻辑视图变了之后：正是 animateView 等着的目标就从画面此刻补到目标，否则撤掉补间与半路画面
      followView: (params) => {
        const { context, refs } = params
        const target = refs.get('viewTarget')
        refs.set('viewTarget', null)
        const from = context.get('shownView')
        const view = context.get('view')
        // 是等着的目标：开始补间
        if (target && from && sameView(view, target)) {
          startViewTween(params, from, view)
          return
        }
        stopViewTween({ refs })
        // 别的原因改的视图：画面直接回到逻辑视图
        if (from)
          context.set('shownView', null)
      },
      // 补间一帧：按已过时间取缓动进度，缩放按几何插值，平移按缩放比例插值，到点收尾
      stepView: ({ context, refs, scope }) => {
        const tween = refs.get('viewTween')
        // 补间已被撤掉（帧回调晚到）：忽略
        if (!tween)
          return
        const elapsed = frameNow(scope.getWin()) - tween.startedAt
        const done = !(tween.duration > 0) || elapsed >= tween.duration
        // 时长为 0 或已到点：撤掉补间，画面回到逻辑视图
        if (done) {
          stopViewTween({ refs })
          context.set('shownView', null)
          return
        }
        const p = tween.ease(Math.max(0, elapsed / tween.duration))
        const { from, to } = tween
        const k = from.k === to.k ? from.k : from.k * (to.k / from.k) ** p
        const q = from.k === to.k ? p : (k - from.k) / (to.k - from.k)
        context.set('shownView', { k, x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q })
      },
      // 数据、布局、尺寸等变了：停掉模拟，丢掉拖动后的位置；缩放关掉时视图也复位
      resetPositions: (params) => {
        const { context, refs, prop } = params
        stopSettle(params)
        refs.set('simulation', null)
        // 有拖动后的位置才清
        if (context.get('positions') != null)
          context.set('positions', null)
        // 缩放被关掉且视图不在原样：回到原样
        if (prop('zoom') !== true && !sameView(context.get('view'), GRAPH_HOME_VIEW))
          context.set('view', GRAPH_HOME_VIEW)
      },

      // 按悬停、焦点与联动键合成当前激活的节点，把它的明细报给宿主
      notifyActive: (params) => {
        const model = graphModelOf(params)
        const active = graphActive(model, {
          hover: params.context.get('hover'),
          focused: params.context.get('focused'),
          focusWithin: params.context.get('focusWithin'),
          dismissed: params.context.get('dismissed'),
          activeKey: params.context.get('activeKey'),
        })
        // 联动过来的键不算本图的激活：那是另一张图在报，本图再报一次就成了回声
        const details = active == null || active.source === 'linked' ? null : graphDetails(model, active.ref)
        notifyChartActive(params, details)
      },

      // 规格问题报错（图不画），节点太多只提醒
      reportIssues: (params) => {
        const model = graphModelOf(params)
        // 不合法的规格逐条报错
        for (const issue of model.issues)
          reportDiagnostic({ code: issue.code, level: 'error', scope: 'graph-chart', message: issue.message, detail: issue.detail })
        // 节点多了交互变慢：图照常画，按提醒报
        for (const issue of model.warnings)
          reportDiagnostic({ code: issue.code, level: 'warn', scope: 'graph-chart', message: issue.message, detail: issue.detail })
      },
    },
    effects: {
      trackViewport: trackChartViewport<GraphChartSchema>(),
      // 卸载时停掉还在冷却的逐帧循环
      stopSimulation: params => () => stopSettle(params),
      stopViewTween: ({ refs }) => () => stopViewTween({ refs }),
    },
  },
})
