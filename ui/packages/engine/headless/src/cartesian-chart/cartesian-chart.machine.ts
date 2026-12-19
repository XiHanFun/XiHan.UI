/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { EffectParams } from '@xihan-ui/core'
import type { CartesianChartSchema } from './cartesian-chart.schema'
import type { CartesianBrushing, CartesianBrushSelection, CartesianDrag, CartesianWindow } from './cartesian-chart.types'
import { reportDiagnostic, setup } from '@xihan-ui/core'
import { isColumnSource } from '@xihan-ui/viz/columns'
import {
  chartBaseActions,
  chartBaseContext,
  chartBaseRefs,
  chartBaseTransitions,
  notifyChartActive,
  trackChartCanvas,
  trackChartViewport,
} from '../shared/chart'
import { cartesianEntryScene, cartesianRevealAt } from './cartesian-chart.entry'
import {
  cartesianActive,
  cartesianDetails,
  cartesianFollowWindow,
  cartesianHitTest,
  cartesianKeyDomain,
  cartesianMarkKey,
  cartesianModelOf,
  cartesianRenderer,
  cartesianTrigger,
  cartesianWindowAtEnd,
  FULL_CARTESIAN_WINDOW,
  sameSelection,
  sameWindow,
} from './cartesian-chart.logic'
import { cartesianLabelNumbers } from './cartesian-chart.model'
import { paintCartesianCanvas } from './cartesian-chart.paint'
import { createCartesianPipeline } from './cartesian-chart.pipeline'

const { createMachine } = setup<CartesianChartSchema>()

/** 自变量方向能不能缩放：跟随只在这时起作用。 */
function zoomsX(zoom: string | undefined): boolean {
  return zoom === 'x' || zoom === 'xy'
}

/** 记下这一份数据的最后一个键：下一次数据变了，窗口右端贴着它才跟过去。 */
function rememberLastKey(params: EffectParams<CartesianChartSchema>): void {
  params.refs.set('lastKey', cartesianKeyDomain(cartesianModelOf(params)).last)
}

/**
 * 订阅列式数据仓：推送是同步的，这里只记下「脏了」，同一帧里的多次推送合成一次 DATA.TICK。
 * 数据换了（换了一个数据仓、换成对象数组）先撤掉旧的订阅。
 */
function syncSource({ prop, refs, scope, send }: Pick<EffectParams<CartesianChartSchema>, 'prop' | 'refs' | 'scope' | 'send'>): void {
  refs.get('sourceStop')?.()
  refs.set('sourceStop', null)
  const data = prop('data')
  // 数据不是列式数据仓（对象数组没有推送）：不用订阅
  if (!isColumnSource(data))
    return
  const win = scope.getWin()
  let frame = 0
  const tick = (): void => {
    frame = 0
    send({ type: 'DATA.TICK' })
  }
  const unsubscribe = data.subscribe(() => {
    // 这一帧已经排过一次：多次推送合成一次
    if (frame !== 0)
      return
    // 排到下一帧再发 DATA.TICK；没有 requestAnimationFrame 的环境里 frame 为 0
    frame = typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame(tick) : 0
    // 没排上：当场发
    if (frame === 0)
      tick()
  })
  refs.set('sourceStop', () => {
    unsubscribe()
    // 拆订阅时一并取消还没跑的那一帧
    if (frame !== 0)
      win.cancelAnimationFrame?.(frame)
    frame = 0
  })
}

// 直角坐标图的机器只存事实：视口量出来的尺寸与度量、指针命中了谁、键盘锚点在哪、图例怎么显隐。
// 几何全在管线里，连接层与机器读同一条管线；悬停与聚焦只改状态，不让任何一段几何重算。
// 状态不编码进状态节点，机器只有一个状态，逻辑全在 context 与 actions。
export const cartesianChartMachine = createMachine({
  name: 'cartesian-chart',
  context: params => ({
    ...chartBaseContext(params),
    window: params.cell<CartesianWindow>(() => ({
      value: params.prop('window'),
      defaultValue: params.prop('defaultWindow') ?? FULL_CARTESIAN_WINDOW,
      isEqual: sameWindow,
      onChange: window => params.prop('onWindowChange')?.({ window }),
    })),
    windowStep: params.cell<boolean>(() => ({ defaultValue: false })),
    drag: params.cell<CartesianDrag | null>(() => ({ defaultValue: null })),
    // 刷选的范围：回调要带上范围里的数据，由 setBrush 在写入时自己派发
    brushSelection: params.cell<CartesianBrushSelection | null>(() => ({
      value: params.prop('brushSelection'),
      defaultValue: params.prop('defaultBrushSelection') ?? null,
      isEqual: sameSelection,
    })),
    brushing: params.cell<CartesianBrushing | null>(() => ({ defaultValue: null })),
    brushAnchor: params.cell<number | null>(() => ({ defaultValue: null })),
    follow: params.cell<boolean>(() => ({
      value: params.prop('follow'),
      defaultValue: params.prop('defaultFollow') ?? true,
      onChange: follow => params.prop('onFollowChange')?.({ follow }),
    })),
    dataVersion: params.cell<number>(() => ({ defaultValue: 0 })),
  }),
  refs: () => ({ ...chartBaseRefs(), pipeline: createCartesianPipeline(), touches: new Map(), dragMoved: false, zoomRatio: null, getCanvasEl: () => null, canvas: null, sourceStop: null, lastKey: null }),
  computed: {
    scene: params => cartesianModelOf(params).scene?.scene ?? null,
    dataIssues: params => cartesianModelOf(params).columns?.data.issues.map(issue => `${issue.code} ${JSON.stringify(issue.detail)}`).join('|') ?? '',
  },
  initialState: () => 'idle',
  // 建机器就核一遍规格：watch 只在依赖变化时跑，挂载那一刻的不合法组合得在这里报
  entry: ['reportIssues'],
  effects: ['trackViewport', 'trackCanvas', 'trackSource'],
  // 状态之外的依赖一变就触发对应动作：报激活的数据、核规格、换订阅与跟随、安排过渡与重绘
  watch: ({ track, context, action, prop, computed }) => {
    // 激活的数据由这几处合成，任一变都要重算；数据换了而激活的键没换，报出去的数也得跟着变。
    // 合成结果没变时 notifyActive 自己会闭嘴，回调不会重复派
    track([
      context.dep('hover'),
      context.dep('focused'),
      context.dep('focusWithin'),
      context.dep('dismissed'),
      context.dep('activeKey'),
      context.dep('hiddenSeries'),
      () => prop('data'),
      () => prop('series'),
      () => prop('trigger'),
      () => prop('locale'),
    ], () => action(['notifyActive']))
    // 规格换了就重新核一遍：不合法的组合经诊断通道报出，根上 data-state="error"、不画标记
    track([
      () => prop('data'),
      () => prop('series'),
      () => prop('xAxis'),
      () => prop('yAxis'),
      () => prop('orientation'),
      () => prop('annotations'),
      context.dep('hiddenSeries'),
    ], () => action(['reportIssues']))
    // 列式数据追加后自变量列出现乱序（或恢复升序）：再报一遍
    track([() => computed('dataIssues')], () => action(['reportIssues']))
    // 数据换了：换订阅；窗口右端贴着上一份数据的末端时跟过去；指针停在绘图区里时按原位置重新拾取
    track([() => prop('data')], () => action(['syncSource', 'followData', 'repick']))
    // 作者把跟随写成 true：窗口一步跳到末端
    track([() => prop('follow')], () => action(['syncFollow']))
    // 目标场景换了（数据、图例显隐、尺寸、度量）就安排过渡；animated 改了也要重新核一遍
    track([() => computed('scene'), () => prop('animated'), () => prop('renderer')], () => action(['syncTransition']))
    // 画布上的数据层：场景、渲染器、刷选与淡出（悬停图例、item 模式的强调）一变就排一次重绘，在宿主提交之后画
    track([
      () => computed('scene'),
      () => prop('renderer'),
      () => prop('palette'),
      () => prop('brush'),
      context.dep('brushSelection'),
      context.dep('brushing'),
      context.dep('legendHover'),
      context.dep('hover'),
    ], () => action(['requestPaint']))
  },
  on: {
    ...chartBaseTransitions<CartesianChartSchema>(),
    'WINDOW.SET': { actions: ['setWindow'] },
    'DRAG.START': { actions: ['startDrag'] },
    'DRAG.END': { actions: ['endDrag'] },
    'BRUSH.START': { actions: ['startBrush'] },
    'BRUSH.MOVE': { actions: ['moveBrush'] },
    'BRUSH.END': { actions: ['endBrush'] },
    'BRUSH.SET': { actions: ['setBrush'] },
    'BRUSH.ANCHOR': { actions: ['setBrushAnchor'] },
    'DATA.TICK': { actions: ['tickData', 'followData', 'repick'] },
  },
  states: {
    idle: {},
  },
  implementations: {
    actions: {
      ...chartBaseActions<CartesianChartSchema>({
        markKeyOf: (params, ref) => cartesianMarkKey(cartesianModelOf(params), ref),
        // 数据点随描线出现：描线走 continuous 曲线
        transition: {
          entry: cartesianEntryScene,
          stagger: true,
          revealAt: cartesianRevealAt,
          revealEasing: 'continuous',
          numbers: params => cartesianLabelNumbers(cartesianModelOf(params).scene),
          // 缩放与平移是连续的操作：窗口一变场景直接跟到终态，不在两帧之间插值
          extent: params => params.context.get('window'),
          // 键盘缩放、滚轮一格这类一步到位的换窗补间过去；拖着平移与捏合照旧跟手
          extentStep: params => params.context.get('windowStep'),
          // 数据层画在画布上时不播几何过渡：画布直接画终态，SVG 的坐标轴与它同步落位
          geometry: params => cartesianRenderer(params.prop('renderer'), cartesianModelOf(params)) === 'svg',
        },
      }),
      // 报告激活数据的变化：悬停、键盘聚焦、联动合成当前激活；联动来的不报
      notifyActive: (params) => {
        const model = cartesianModelOf(params)
        const active = cartesianActive(model, {
          hover: params.context.get('hover'),
          focused: params.context.get('focused'),
          focusWithin: params.context.get('focusWithin'),
          dismissed: params.context.get('dismissed'),
          activeKey: params.context.get('activeKey'),
        })
        // 联动过来的键不算本图的激活：那是另一张图在报，本图再报一次就成了回声
        const details = active == null || active.source === 'linked'
          ? null
          : cartesianDetails(model, active.ref, cartesianTrigger(params.prop('trigger'), model))
        notifyChartActive(params, details)
      },
      // 不能缩放的方向保持整条轴；越出整条轴的部分由布局按比例尺夹回来。
      // 用户换的窗口：右端离开数据末端即停止跟随，回到末端恢复
      setWindow: (params) => {
        const { context, event, prop } = params
        const e = event.current()
        if (e.type !== 'WINDOW.SET')
          return
        const zoom = prop('zoom') ?? 'none'
        const next = {
          x: zoomsX(zoom) ? e.window.x ?? null : null,
          y: zoom === 'y' || zoom === 'xy' ? e.window.y ?? null : null,
        }
        context.set('windowStep', e.step === true)
        context.set('window', next)
        // 自变量方向可缩放：窗口右端贴着数据末端就开跟随，离开就关
        if (zoomsX(zoom)) {
          const atEnd = cartesianWindowAtEnd(cartesianModelOf(params), next)
          // 跟随状态变了才写
          if (atEnd !== context.get('follow'))
            context.set('follow', atEnd)
        }
      },
      syncSource: params => syncSource(params),
      tickData: ({ context }) => context.set('dataVersion', context.get('dataVersion') + 1),
      // 跟随：窗口右端贴着上一份数据的末端时，移到新数据的末端、宽度不变；连续的推送跟手，不补间
      followData: (params) => {
        const { context, prop, refs } = params
        const reached = refs.get('lastKey')
        rememberLastKey(params)
        // 没开自变量缩放，或跟随是关着的：不跟
        if (!zoomsX(prop('zoom')) || !context.get('follow'))
          return
        const next = cartesianFollowWindow(cartesianModelOf(params), context.get('window'), reached)
        // 窗口已在末端（或上一次没贴着末端）：不动
        if (!next)
          return
        context.set('windowStep', false)
        context.set('window', next)
      },
      // 作者把 follow 写成 true 时：窗口一步移到数据末端、宽度不变
      syncFollow: (params) => {
        const { context, prop } = params
        // 没开自变量缩放，或跟随是关着的：不跟
        if (!zoomsX(prop('zoom')) || !context.get('follow'))
          return
        const next = cartesianFollowWindow(cartesianModelOf(params), context.get('window'))
        // 窗口已在末端：不动
        if (!next)
          return
        context.set('windowStep', true)
        context.set('window', next)
      },
      // 数据流过停着的指针：准线与提示框跟着指针下面换了的那个数据走
      repick: (params) => {
        const { context, prop, send } = params
        const hover = context.get('hover')
        // 没有悬停的指针：不用重新拾取
        if (!hover)
          return
        const model = cartesianModelOf(params)
        const hit = cartesianHitTest(model, hover.x, hover.y, cartesianTrigger(prop('trigger'), model), 'mouse')
        // 指针下面已没有数据就收起悬停；换成了别的数据就报新的
        if (!hit)
          send({ type: 'HOVER.CLEAR' })
        else if (hit.ref.seriesId !== hover.ref.seriesId || hit.ref.index !== hover.ref.index)
          send({ type: 'HOVER', hover: { ...hover, ref: hit.ref }, key: hit.key })
      },
      // 记下拖动（缩放条或绘图区）
      startDrag: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'DRAG.START')
          context.set('drag', e.drag)
      },
      endDrag: ({ context }) => context.set('drag', null),
      // 记下刷选的起点
      startBrush: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'BRUSH.START')
          context.set('brushing', e.brushing)
      },
      // 刷选框随指针移动：只更新另一角
      moveBrush: ({ context, event }) => {
        const e = event.current()
        const brushing = context.get('brushing')
        // 只处理刷选移动事件，且正在刷选
        if (e.type === 'BRUSH.MOVE' && brushing)
          context.set('brushing', { ...brushing, to: e.to })
      },
      endBrush: ({ context }) => context.set('brushing', null),
      // 范围没变不派发：受控时由作者写回，写回的同一个范围不算变化
      setBrush: ({ context, event, prop }) => {
        const e = event.current()
        if (e.type !== 'BRUSH.SET' || sameSelection(e.selection, context.get('brushSelection')))
          return
        context.set('brushSelection', e.selection)
        prop('onBrushSelectionChange')?.({ selection: e.selection, data: e.data })
      },
      // 记下键盘刷选的锚点下标
      setBrushAnchor: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'BRUSH.ANCHOR')
          context.set('brushAnchor', e.index)
      },
      requestPaint: ({ refs, flush }) => flush(() => refs.get('canvas')?.request()),
      // 核规格并报告：规格不合法的报错误级，注释指错目标的报提醒级
      reportIssues: (params) => {
        const model = cartesianModelOf(params)
        // 规格不合法的问题（整张图不画）
        for (const issue of model.issues)
          reportDiagnostic({ code: issue.code, level: 'error', scope: 'cartesian-chart', message: issue.message, detail: issue.detail })
        // 注释指错了目标只少画那一条，图照常画：按提醒报
        for (const issue of model.warnings)
          reportDiagnostic({ code: issue.code, level: 'warn', scope: 'cartesian-chart', message: issue.message, detail: issue.detail })
      },
    },
    effects: {
      trackViewport: trackChartViewport<CartesianChartSchema>(),
      // 订阅列式数据仓并记下当前末键（供跟随判断）；清理时取消订阅
      trackSource: (params) => {
        syncSource(params)
        rememberLastKey(params)
        return () => {
          params.refs.get('sourceStop')?.()
          params.refs.set('sourceStop', null)
        }
      },
      trackCanvas: trackChartCanvas<CartesianChartSchema>({
        active: params => cartesianRenderer(params.prop('renderer'), cartesianModelOf(params)) === 'canvas',
        paint: paintCartesianCanvas,
      }),
    },
  },
})
