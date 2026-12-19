/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SankeyChartSchema } from './sankey-chart.schema'
import { reportDiagnostic, setup } from '@xihan-ui/core'
import {
  chartBaseActions,
  chartBaseContext,
  chartBaseRefs,
  chartBaseTransitions,
  notifyChartActive,
  trackChartViewport,
} from '../shared/chart'
import { sankeyActive, sankeyDetails, sankeyMarkKey, sankeyModelOf } from './sankey-chart.logic'
import { createSankeyPipeline, sankeyEntryScene } from './sankey-chart.model'

const { createMachine } = setup<SankeyChartSchema>()

// 桑基图的机器只存事实：视口量出来的尺寸与度量、指针命中了哪个节点或流带、键盘锚点在哪、图例怎么显隐。
// 几何全在管线里，连接层与机器读同一条管线；悬停与聚焦只改状态，不让任何一段几何重算。
export const sankeyChartMachine = createMachine({
  name: 'sankey-chart',
  context: params => chartBaseContext(params),
  refs: () => ({ ...chartBaseRefs(), pipeline: createSankeyPipeline() }),
  computed: {
    scene: params => sankeyModelOf(params).scene?.scene ?? null,
  },
  initialState: () => 'idle',
  // 建机器就核一遍规格：watch 只在依赖变化时跑，挂载那一刻的不合法组合得在这里报
  entry: ['reportIssues'],
  effects: ['trackViewport'],
  // 监听：激活来源变了就通知激活；数据变了就核规格；目标场景或动效开关变了就重排过渡
  watch: ({ track, context, action, prop, computed }) => {
    // 激活的节点或流带由这几处合成，任一变都要重算；合成结果没变时 notifyActive 自己会闭嘴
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
    track([() => prop('nodes'), () => prop('links')], () => action(['reportIssues']))
    // 目标场景换了（数据、图例显隐、尺寸、度量）就安排过渡；animated 改了也要重新核一遍
    track([() => computed('scene'), () => prop('animated')], () => action(['syncTransition']))
  },
  on: chartBaseTransitions<SankeyChartSchema>(),
  states: {
    idle: {},
  },
  implementations: {
    actions: {
      ...chartBaseActions<SankeyChartSchema>({
        markKeyOf: (params, ref) => sankeyMarkKey(sankeyModelOf(params), ref),
        // 流带与节点一起淡入：流量是一整张图一起读的，不按分组错开
        transition: {
          entry: sankeyEntryScene,
          stagger: false,
          revealEasing: 'enter',
        },
      }),
      // 重新合成当前激活的节点或流带并通知
      notifyActive: (params) => {
        const model = sankeyModelOf(params)
        const active = sankeyActive(model, {
          hover: params.context.get('hover'),
          focused: params.context.get('focused'),
          focusWithin: params.context.get('focusWithin'),
          dismissed: params.context.get('dismissed'),
          activeKey: params.context.get('activeKey'),
        })
        // 联动过来的键不算本图的激活：那是另一张图在报，本图再报一次就成了回声
        const details = active == null || active.source === 'linked' ? null : sankeyDetails(model, active.ref)
        notifyChartActive(params, details)
      },
      // 把规格里的问题（成环、负值、分组过多等）报到诊断通道
      reportIssues: (params) => {
        const model = sankeyModelOf(params)
        // 规格合法时 issues 为空，什么也不报
        for (const issue of model.issues)
          reportDiagnostic({ code: issue.code, level: 'error', scope: 'sankey-chart', message: issue.message, detail: issue.detail })
      },
    },
    effects: {
      trackViewport: trackChartViewport<SankeyChartSchema>(),
    },
  },
})
