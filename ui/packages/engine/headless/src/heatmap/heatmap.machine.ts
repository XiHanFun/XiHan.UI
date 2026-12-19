/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, PropFn, Scope } from '@xihan-ui/core'
import type { HeatmapCellRef } from './heatmap.grid'
import type { HeatmapGridOptions } from './heatmap.options'
import type { HeatmapTipRect } from './heatmap.tip'
import type { HeatmapSchema } from './heatmap.types'
import { resolveLocale, setTimeoutEffect, setup } from '@xihan-ui/core'
import { readMotion } from '@xihan-ui/motion'
import { buildHeatmapGrid } from './heatmap.calendar'
import { heatmapCellKey, heatmapDetailsOf, sameHeatmapCell } from './heatmap.grid'
import { buildHeatmapMatrixGrid } from './heatmap.matrix'
import { buildHeatmapMonthGrid } from './heatmap.month'
import { sameHeatmapTip } from './heatmap.tip'

const { createMachine } = setup<HeatmapSchema>()

/**
 * 从 props 里取出建网格要用的那几项。
 * 连接层与机器都得算同一张网格，取值收在这一处，两边就不会各算各的。
 * locale 在这里就按解析链定死，缺省不再由建网格的纯函数各自兜。
 */
export function heatmapGridOptions(prop: PropFn<HeatmapSchema>, scope?: Scope): HeatmapGridOptions {
  return {
    variant: prop('variant'),
    startDate: prop('startDate'),
    endDate: prop('endDate'),
    value: prop('value'),
    rows: prop('rows'),
    columns: prop('columns'),
    levels: prop('levels'),
    thresholds: prop('thresholds'),
    scale: prop('scale'),
    midpoint: prop('midpoint'),
    continuous: prop('continuous'),
    firstDayOfWeek: prop('firstDayOfWeek'),
    locale: resolveLocale(prop('locale'), scope),
    format: prop('format'),
  }
}

/** 详情取自哪一路。 */
export type HeatmapActiveSource = 'hovered' | 'focused' | null

/** 判「详情取自哪一路」要读的那几处 context。 */
export interface HeatmapActiveContext {
  hoveredCell: HeatmapCellRef | null
  focusedCell: HeatmapCellRef | null
  focusWithin: boolean
  dismissed: boolean
}

/**
 * 详情取自哪一路：指针压过键盘，Escape 收起后两路都不取。
 * 内容与落点都由它挑，两者因此不会一个念 A 的数、一个摆在 B 的位置上。
 */
export function heatmapActiveSource(context: HeatmapActiveContext): HeatmapActiveSource {
  // 按 Escape 收起过：指针与键盘两路都不取
  if (context.dismissed)
    return null
  // 指针停在某一格上：以指针为准
  if (context.hoveredCell != null)
    return 'hovered'
  return context.focusWithin && context.focusedCell != null ? 'focused' : null
}

/** 详情该显示哪一格；不显示时给 null。 */
export function heatmapActiveCell(context: HeatmapActiveContext): HeatmapCellRef | null {
  const source = heatmapActiveSource(context)
  // 指针那一路取悬停格；键盘那一路取焦点格；都不取时不显示
  if (source === 'hovered')
    return context.hoveredCell
  return source === 'focused' ? context.focusedCell : null
}

/** 详情条该落在哪：与 heatmapActiveCell 取自同一路的那一次量测。 */
export function heatmapActiveTip(
  context: HeatmapActiveContext & { hoverTip: HeatmapTipRect | null, focusTip: HeatmapTipRect | null },
): HeatmapTipRect | null {
  const source = heatmapActiveSource(context)
  // 同上：量测也取与内容同一路的那一次
  if (source === 'hovered')
    return context.hoverTip
  return source === 'focused' ? context.focusTip : null
}

/** 这组输入有没有画得出来的格子（档位大于 0）：一格都没有时画面只是空网格。 */
function heatmapDrawsData(options: HeatmapGridOptions): boolean {
  const variant = options.variant ?? 'calendar'
  const cells = variant === 'matrix'
    ? buildHeatmapMatrixGrid(options).cells.values()
    : variant === 'month' ? buildHeatmapMonthGrid(options).cells.values() : buildHeatmapGrid(options).cells.values()
  // 只要有一格的档位大于 0，就说明画得出颜色
  for (const cell of cells) {
    if (cell.level > 0)
      return true
  }
  return false
}

/**
 * 数据换了（或挂载后第一次核对）：决定这一次播什么过渡。
 * 显示过的画面里一格颜色都没有就是首次出现，有数据的格子按先后填色——数据晚于挂载到达（Web Components
 * 连上之后才赋 value、异步取数）也一样；否则是更新，各格从旧档的颜色换到新档。填色与换色都由样式播，
 * 这里只按令牌算出要播多久、到点撤掉标记。关掉 animated、没有渲染宿主或还没有画得出来的格子时不播。
 */
function syncHeatmapTransition({ prop, context, refs, scope, send }: Params<HeatmapSchema>): void {
  refs.get('stopTransition')?.()
  refs.set('stopTransition', null)
  const root = refs.get('getRootEl')()
  // 还没有渲染宿主就什么都没显示过：留到挂载之后再核
  if (!root) {
    context.set('transition', null)
    return
  }
  const drawn = heatmapDrawsData(heatmapGridOptions(prop, scope))
  const entry = !refs.get('drawn')
  refs.set('drawn', drawn)
  // 作者关了动画，或首次出现却没有可画的格子：不播
  if (prop('animated') === false || (entry && !drawn)) {
    context.set('transition', null)
    return
  }
  // 时长从根上读：作者对令牌的覆盖、容器上的 data-motion 与系统的减弱动效同时生效。
  // 首次出现要等扫描走完、最后一格也填完；更新等换色走完
  const motion = readMotion(root)
  const hold = entry ? motion.duration('reveal') + motion.duration('enter') : motion.duration('morph')
  // 时长为 0（如系统减弱动效）：没有过渡可播
  if (!(hold > 0)) {
    context.set('transition', null)
    return
  }
  context.set('transition', entry ? 'entry' : 'update')
  refs.set('stopTransition', setTimeoutEffect(() => send({ type: 'TRANSITION.END' }), hold))
}

// 热力图没有可选中的值，机器只管三件事：焦点走到了哪一格（好让整张网格只占一个 Tab 位），
// 详情此刻该显示哪一格，以及数据变化时播哪一段过渡。都不受控、也不进状态，机器因此只有一个状态。
export const heatmapMachine = createMachine({
  name: 'heatmap',
  refs: () => ({ getRootEl: () => null, drawn: false, stopTransition: null }),
  context: ({ cell, prop }) => ({
    // 身份是对象，不给 isEqual 的话每次上报都算变更，版本号会一直空转自增
    focusedCell: cell<HeatmapCellRef | null>(() => ({ defaultValue: null, isEqual: sameHeatmapCell })),
    focusWithin: cell<boolean>(() => ({ defaultValue: false })),
    hoveredCell: cell<HeatmapCellRef | null>(() => ({ defaultValue: null, isEqual: sameHeatmapCell })),
    dismissed: cell<boolean>(() => ({ defaultValue: false })),
    // 两路各存各的量测：合成时按同一条优先级挑，内容与落点因此同源
    hoverTip: cell<HeatmapTipRect | null>(() => ({ defaultValue: null, isEqual: sameHeatmapTip })),
    focusTip: cell<HeatmapTipRect | null>(() => ({ defaultValue: null, isEqual: sameHeatmapTip })),
    // 激活的键：给了 activeKey 即受控，写入只发 onActiveKeyChange
    activeKey: cell<string | null>(() => ({
      value: prop('activeKey'),
      defaultValue: null,
      onChange: activeKey => prop('onActiveKeyChange')?.({ activeKey }),
    })),
    // 上一次通知过的详情身份与数值，用来判「还是不是同一格、数还是不是那个数」
    notified: cell<string | null>(() => ({ defaultValue: null })),
    transition: cell<'entry' | 'update' | null>(() => ({ defaultValue: null })),
  }),
  initialState: () => 'idle',
  effects: ['trackTransition'],
  watch: ({ track, context, action, prop }) => {
    // 详情落在哪一格由前四处 context 合成，任一变都要重算一次；
    // 其后那几项 props 是数字的来源：格子没换而数据换了，条上的数也得跟着变。
    // 合成后身份与数值都没变时 notifyActive 自己会闭嘴，回调不会重复派
    track([
      context.dep('hoveredCell'),
      context.dep('focusedCell'),
      context.dep('focusWithin'),
      context.dep('dismissed'),
      () => prop('variant'),
      () => prop('value'),
      () => prop('levels'),
      () => prop('thresholds'),
      () => prop('startDate'),
      () => prop('endDate'),
      () => prop('rows'),
      () => prop('columns'),
      () => prop('format'),
      () => prop('locale'),
    ], () => action(['notifyActive']))
    // 决定格子颜色的输入换了就安排过渡；animated 改了也要重新核一遍
    track([
      () => prop('variant'),
      () => prop('value'),
      () => prop('levels'),
      () => prop('thresholds'),
      () => prop('startDate'),
      () => prop('endDate'),
      () => prop('rows'),
      () => prop('columns'),
      () => prop('animated'),
    ], () => action(['syncTransition']))
  },
  states: {
    // 机器只有 idle 一个状态：事件只改 context（焦点格、悬停格、详情是否被收起、过渡阶段），不引起状态流转
    idle: {
      on: {
        'CELL.FOCUS': { actions: ['setFocusedCell'] },
        'FOCUS.SET': { actions: ['setFocusedCell'] },
        'CELL.BLUR': { actions: ['clearFocusWithin'] },
        'CELL.ENTER': { actions: ['setHoveredCell'] },
        'CELL.LEAVE': { actions: ['clearHoveredCell'] },
        'DETAIL.DISMISS': { actions: ['dismissDetail'] },
        'TRANSITION.END': { actions: ['endTransition'] },
      },
    },
  },
  implementations: {
    actions: {
      // 记下焦点所在的格子：CELL.FOCUS 是焦点真落上去了，还要打开详情并更新激活键；FOCUS.SET 只挪锚点
      setFocusedCell: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'CELL.FOCUS' && e.type !== 'FOCUS.SET')
          return
        const next = e.cell
        // 同一格不重复写入
        if (!sameHeatmapCell(context.get('focusedCell'), next))
          context.set('focusedCell', next)
        // FOCUS.SET 只挪锚点、焦点没动，激活的键不跟着换
        if (e.type !== 'CELL.FOCUS')
          return
        // 焦点真落上去了：详情跟着走，Escape 收起过也重新打开
        context.set('focusWithin', true)
        context.set('dismissed', false)
        context.set('focusTip', e.tip)
        // 指针停在别的格子上时激活的仍是指针那一格
        if (context.get('hoveredCell') == null)
          context.set('activeKey', heatmapCellKey(e.cell))
      },

      // 焦点离开网格：详情不再取焦点那一路
      clearFocusWithin: ({ context }) => {
        // 锚点留着：清掉就意味着 Tab 回来永远落回第一格
        context.set('focusWithin', false)
        // 指针也不在格子上时才清掉激活键，指针那一格仍然算激活
        if (context.get('hoveredCell') == null)
          context.set('activeKey', null)
      },

      // 指针进入一格：详情改取指针那一路，并重新打开被 Escape 收起的详情
      setHoveredCell: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'CELL.ENTER')
          return
        context.set('hoveredCell', e.cell)
        context.set('dismissed', false)
        context.set('hoverTip', e.tip)
        context.set('activeKey', heatmapCellKey(e.cell))
      },

      // 指针离开：清掉悬停身份与量测，激活键退回键盘所在的格子
      clearHoveredCell: ({ context }) => {
        context.set('hoveredCell', null)
        // 量测跟着身份一起清：留着它，指针离开后详情会退回聚焦的那一格，
        // 却还摆在指针刚离开的那一格上
        context.set('hoverTip', null)
        // 键盘还在网格里时激活的键退回聚焦的那一格
        const focused = context.get('focusedCell')
        context.set('activeKey', context.get('focusWithin') && focused != null ? heatmapCellKey(focused) : null)
      },

      dismissDetail: ({ context }) => context.set('dismissed', true),

      // 合成当前该显示的详情并通知；格子与数值都和上次通知的一样就不再派回调
      notifyActive: ({ context, prop }) => {
        const active = heatmapActiveCell({
          hoveredCell: context.get('hoveredCell'),
          focusedCell: context.get('focusedCell'),
          focusWithin: context.get('focusWithin'),
          dismissed: context.get('dismissed'),
        })
        const details = active == null ? null : heatmapDetailsOf(heatmapGridOptions(prop), active)
        // 去重键把数值一起拼进去：格子没换而数据换了，条上的数也要跟着更新
        const key = active == null || details == null
          ? null
          : `${details.key}|${details.count}|${details.level}|${details.formatted.value}`
        // 悬停与聚焦落在同一格时两处 context 各变一次，合成结果没变就不必再派一次回调
        if ((context.get('notified') ?? null) === key)
          return
        context.set('notified', key)
        prop('onDatumActive')?.(details)
      },

      syncTransition: params => syncHeatmapTransition(params),

      endTransition: ({ context, refs }) => {
        refs.set('stopTransition', null)
        context.set('transition', null)
      },
    },
    effects: {
      // 建立：机器启动时；清理：机器停止时撤掉尚在等待的过渡计时
      // 挂载这一刻根节点未必就位：推迟到宿主提交之后再核一遍，挂载时就带着数据的也播入场
      trackTransition: (params) => {
        params.flush(() => params.action(['syncTransition']))
        return () => {
          params.refs.get('stopTransition')?.()
          params.refs.set('stopTransition', null)
        }
      },
    },
  },
})
