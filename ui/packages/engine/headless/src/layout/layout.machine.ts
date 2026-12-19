/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { LayoutBreakpoint, LayoutSchema, LayoutSiderPresentation } from './layout.types'
import { createEscapeFallback, setup } from '@xihan-ui/core'
import { trackLiquidPart } from '../shared/liquid'
import { pressChannelActions } from '../shared/press'
import { trackSiderBreakpoint } from './layout.breakpoint'

const { createMachine } = setup<LayoutSchema>()

/**
 * 侧栏此刻按哪一档呈现。
 * 写了断点时覆盖档只在未达那一档时成立：宽屏退回占位档，与不写 sheet 时一模一样。
 */
export function resolveSiderPresentation(
  presentation: LayoutSiderPresentation | undefined,
  breakpoint: LayoutBreakpoint | undefined,
  narrow: boolean,
): LayoutSiderPresentation {
  // 只有显式写 sheet 才是覆盖档，其余一律按占位档
  if (presentation !== 'sheet')
    return 'inline'
  return breakpoint && !narrow ? 'inline' : 'sheet'
}

// 受控（siderCollapsed 给定）时用户事件只发意图、不自改状态，由 watch 派发 CONTROLLED.* 回写。
export const layoutMachine = createMachine({
  name: 'layout',
  context: ({ cell }) => ({
    siderNarrow: cell<boolean>(() => ({ defaultValue: false })),
    // 按压通道：把手被 Space / Enter 或触屏按住，与折叠态互相独立（Enter 在 keydown 即翻面，按压面不能随之丢）
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    // 首帧直接落位：挂载那一刻的开合不是用户的操作
    siderInstant: cell<boolean>(() => ({ defaultValue: true })),
  }),
  refs: () => ({
    config: null,
  }),
  initialState: ({ prop }) => ((prop('siderCollapsed') ?? prop('defaultSiderCollapsed')) ? 'collapsed' : 'expanded'),
  watch: ({ track, prop, action }) => track([() => prop('siderCollapsed')], () => action(['syncSiderCollapsed'])),
  // 挂根级：断点与折叠态无关，跟着状态挂会在每次折叠时重挂并重发一次当前值
  effects: ['trackSiderBreakpoint', 'trackLiquid', 'settleSiderInstant'],
  // 按压通道挂根级：把手在两个折叠态下都在场；它没有禁用态，按住一律进，不设守卫
  on: {
    'PRESS.START': { actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    expanded: {
      // 只在展开期间挂：Escape 收的是已经盖在内容之上的那一层，收起态没有可收的东西
      effects: ['dismissSiderSheet'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'SIDER.COLLAPSE': [
          { guard: 'isSiderCollapsedControlled', actions: ['markSiderSource', 'invokeOnCollapse'] },
          { target: 'collapsed', actions: ['markSiderSource', 'invokeOnCollapse'] },
        ],
        // 展开时切换 = 收起：分支与 SIDER.COLLAPSE 相同
        'SIDER.TOGGLE': [
          { guard: 'isSiderCollapsedControlled', actions: ['markSiderSource', 'invokeOnCollapse'] },
          { target: 'collapsed', actions: ['markSiderSource', 'invokeOnCollapse'] },
        ],
        'CONTROLLED.COLLAPSE': { target: 'collapsed' },
      },
    },
    // 收起态：只认展开，没有 Escape 收起的 effect
    collapsed: {
      on: {
        // 受控命中只发意图，等宿主回写 CONTROLLED.EXPAND；非受控直接转到 expanded
        'SIDER.EXPAND': [
          { guard: 'isSiderCollapsedControlled', actions: ['markSiderSource', 'invokeOnExpand'] },
          { target: 'expanded', actions: ['markSiderSource', 'invokeOnExpand'] },
        ],
        // 收起时切换 = 展开：分支与 SIDER.EXPAND 相同
        'SIDER.TOGGLE': [
          { guard: 'isSiderCollapsedControlled', actions: ['markSiderSource', 'invokeOnExpand'] },
          { target: 'expanded', actions: ['markSiderSource', 'invokeOnExpand'] },
        ],
        'CONTROLLED.EXPAND': { target: 'expanded' },
      },
    },
  },
  implementations: {
    guards: {
      isSiderCollapsedControlled: ({ prop }) => prop('siderCollapsed') !== undefined,
    },
    actions: {
      ...pressChannelActions,
      // 跨过断点引起的开合直接落位；用户的开合（把手、遮罩、Escape、API）照常过渡
      markSiderSource: ({ context, event }) => {
        const e = event.current()
        context.set('siderInstant', (e.type === 'SIDER.COLLAPSE' || e.type === 'SIDER.EXPAND') && e.source === 'breakpoint')
      },
      invokeOnCollapse: ({ prop }) => prop('onSiderCollapsedChange')?.({ collapsed: true }),
      invokeOnExpand: ({ prop }) => prop('onSiderCollapsedChange')?.({ collapsed: false }),
      // 只在受控（siderCollapsed 为布尔）时回写；变回 undefined = 转非受控，不强制展开
      syncSiderCollapsed: ({ prop, send }) => {
        const collapsed = prop('siderCollapsed')
        // 非受控：没有可回写的值，不处理
        if (collapsed === undefined)
          return
        send(collapsed ? { type: 'CONTROLLED.COLLAPSE' } : { type: 'CONTROLLED.EXPAND' })
      },
    },
    effects: {
      trackSiderBreakpoint,
      /**
       * 落位之后撤下 data-instant：首帧、开合或窄屏判定变了之后等宿主提交，先按落位后的样子把侧栏的样式
       * 算一遍（此时还带着标记、不走过渡），再撤标记——撤标记只改过渡声明，不改任何取值，不会补播。
       * 受控时断点只发意图，宿主写回之后开合才落下，所以跟着开合与判定走，而不是跟着意图走。
       */
      settleSiderInstant: ({ state, prop, context, scope, flush, track }) => {
        let disposed = false
        const settle = (): void => flush(() => {
          // 已经销毁或标记已撤：不用再处理
          if (disposed || !context.get('siderInstant'))
            return
          const sider = scope.getById(scope.partId('layout', 'sider'))
          if (sider) {
            // 同一批回调里开合刚变、宿主还没提交：留给提交之后由开合的跟踪再排的那一轮
            const presentation = resolveSiderPresentation(prop('siderPresentation'), prop('siderBreakpoint'), context.get('siderNarrow'))
            // 开合或呈现形态还没跟上宿主：这一轮先放过，等提交之后的跟踪再排一轮
            if (sider.hasAttribute('data-collapsed') !== state.matches('collapsed') || sider.getAttribute('data-presentation') !== presentation)
              return
            void scope.getComputedStyle(sider).translate
          }
          context.set('siderInstant', false)
        })
        settle()
        track([() => state.get(), context.dep('siderNarrow')], settle)
        return () => {
          disposed = true
        }
      },
      /** 吸顶的顶栏浮在内容之上：材质轴为 liquid 时按下层换色调、亮边随指针。随 headerFixed 挂撤 */
      trackLiquid: ({ prop, scope, flush, track }) => {
        let stop: (() => void) | undefined
        const sync = (): void => {
          stop?.()
          stop = prop('headerFixed') ? trackLiquidPart(scope, flush, 'layout', 'header') : undefined
        }
        sync()
        track([() => prop('headerFixed')], sync)
        return () => stop?.()
      },
      /**
       * 覆盖档的 Escape 后备出口。Hub 在 capture 阶段先让 Layer 消费本次按键，
       * 只有这条 lane 当时为空且票据一直有效，才在 bubble 阶段收起最近展开的侧栏。
       */
      dismissSiderSheet: ({ prop, context, send, scope, refs }) => {
        const config = refs.get('config')
        // 覆盖档的 Escape 兜底要靠运行时配置接入层栈；没有说明适配器没接线，直接报错
        if (!config)
          throw new Error('[xh] Layout 覆盖式侧栏缺少 RuntimeConfig')
        const doc = scope.getDoc()
        // 配置里的 Scope 与层注册表必须和机器同属一个 Document，否则 Escape 会落到别的文档上
        if (config.scope.getDoc() !== doc || config.layerRegistry.ownerDocument !== doc)
          throw new Error('[xh] Layout 的 RuntimeConfig、LayerRegistry 与机器 Scope 必须属于同一 Document')
        const fallback = createEscapeFallback({
          config,
          isEnabled: () => resolveSiderPresentation(
            prop('siderPresentation'),
            prop('siderBreakpoint'),
            context.get('siderNarrow'),
          ) === 'sheet',
          onEscape: () => send({ type: 'SIDER.COLLAPSE' }),
        })
        return fallback.dispose
      },
    },
  },
})
