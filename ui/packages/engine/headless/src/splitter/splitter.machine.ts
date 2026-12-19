/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PanelConstraint } from './splitter.sizing'
import type { SplitterSchema } from './splitter.types'
import { setup } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { sameArray } from '../shared/collection/array'
import { clampIndex } from '../shared/number'
import {
  collapsePanel,
  equalSizes,
  expandPanel,
  isCollapsed,
  normalizeSizes,
  panelConstraints,
  panelRange,
  resizePanels,
  setBoundarySize,
  SPLITTER_TOTAL,
} from './splitter.sizing'

const { createMachine } = setup<SplitterSchema>()

/** 方向键每下走多少个百分点。 */
export const SPLITTER_STEP = 1
/** Shift + 方向键每下走多少个百分点。 */
export const SPLITTER_LARGE_STEP = 10
/** 三处声明都没给时的面板块数。 */
export const SPLITTER_DEFAULT_PANELS = 2

type Props = SplitterSchema['props']
type PropReader = <K extends keyof Props>(key: K) => Props[K]

/** 面板块数的唯一判据：panels / size / defaultSizes 谁先给就听谁的，都没给就是两栏。 */
export function panelCount(prop: PropReader): number {
  const declared = prop('panels')?.length ?? prop('sizes')?.length ?? prop('defaultSizes')?.length
  return Math.max(1, declared ?? SPLITTER_DEFAULT_PANELS)
}

/** 逐块约束，connect 与机器读的是同一份。 */
export function splitterConstraints(prop: PropReader): PanelConstraint[] {
  return panelConstraints(prop('panels'), panelCount(prop))
}

/**
 * 展开时回到哪：优先用折叠前记下的尺寸；从没折叠过时回到 min，min 是 0 则退到等分。
 */
function restoreSizeOf(
  restore: Map<number, number>,
  index: number,
  c: PanelConstraint,
  count: number,
): number {
  const remembered = restore.get(index)
  // 折叠前记过尺寸就回到它
  if (remembered != null)
    return remembered
  return c.min > 0 ? c.min : SPLITTER_TOTAL / Math.max(1, count)
}

export const splitterMachine = createMachine({
  name: 'splitter',
  context: ({ prop, cell }) => ({
    // 布局是数组，走 cell 原生受控（sizes 给定即受控，写只发 onSizesChange 不落内部值）
    sizes: cell<number[]>(() => {
      const controlled = prop('sizes')
      const constraints = splitterConstraints(prop)
      return {
        // 受控值也要过一遍归位：总和必须为 100
        value: controlled == null ? undefined : normalizeSizes(controlled, constraints),
        defaultValue: normalizeSizes(prop('defaultSizes') ?? equalSizes(panelCount(prop)), constraints),
        // 数组每帧都是新引用，默认的 Object.is 会把"没变"也判成变了
        isEqual: sameArray,
        // 通知必须挂在 cell 上：受控时 set 不写内部值，只有这条回调能把用户意图送出去
        onChange: sizes => prop('onSizesChange')?.({ sizes }),
      }
    }),
    activeIndex: cell<number>(() => ({ defaultValue: 0 })),
    animating: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    getRootEl: () => null,
    drag: null,
    restore: new Map<number, number>(),
  }),
  initialState: () => 'idle',
  // 折叠 / 展开的面板过渡：播着的时候盯住它播完
  effects: ['trackPanelTransition'],
  // 键盘与命令式出口从哪个状态发出都一样（拖动期间也可能有键盘事件），因此挂根级。
  // 整份赋值、步进与拖拽跟手，打断正在播的折叠过渡
  on: {
    'SIZES.SET': { guard: 'canResize', actions: ['stopAnimating', 'setSizes'] },
    'BOUNDARY.STEP': { guard: 'canResize', actions: ['stopAnimating', 'setActiveIndex', 'stepBoundary'] },
    'BOUNDARY.TO_MIN': { guard: 'canResize', actions: ['stopAnimating', 'setActiveIndex', 'boundaryToMin'] },
    'BOUNDARY.TO_MAX': { guard: 'canResize', actions: ['stopAnimating', 'setActiveIndex', 'boundaryToMax'] },
    'BOUNDARY.SET': { guard: 'canResize', actions: ['stopAnimating', 'setActiveIndex', 'setBoundary'] },
    'ANIMATION.END': { actions: ['stopAnimating'] },
    'BOUNDARY.FOCUS': { actions: ['setActiveIndex'] },
    'PANEL.COLLAPSE': { guard: 'canResize', actions: ['collapse'] },
    'PANEL.EXPAND': { guard: 'canResize', actions: ['expand'] },
  },
  states: {
    // 空闲：没有拖拽。按下分隔条进入 dragging，键盘与命令式调整走根级事件，不改变状态
    idle: {
      on: {
        // 按下不改布局：分隔条本来就在指针底下
        'DRAG.START': { guard: 'canResize', target: 'dragging', actions: ['stopAnimating', 'setActiveIndex'] },
      },
    },
    // 拖拽中：进入时量容器并建指针会话、挂 Escape 监听，离开时两者都拆掉。移动改布局，松手收尾，取消还原
    dragging: {
      effects: ['trackPointer', 'trackCancelKey'],
      on: {
        'DRAG.MOVE': { actions: ['dragBoundary'] },
        // 收尾通知只在这里发一次，拖动途中 onSizesChange 已连发多次
        'DRAG.END': { target: 'idle', actions: ['invokeChangeEnd', 'clearDrag'] },
        // 取消不发收尾通知：这一场当作没发生过
        'DRAG.CANCEL': { target: 'idle', actions: ['cancelDrag'] },
      },
    },
  },
  implementations: {
    guards: {
      canResize: ({ prop }) => !prop('disabled'),
    },
    actions: {
      // 整份赋值：外部给的布局归位后写入（逐块夹进约束，总和补到 100）
      setSizes: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'SIZES.SET')
          return
        context.set('sizes', normalizeSizes(e.sizes, splitterConstraints(prop)))
      },
      /**
       * 带下标的事件一律先过这里，后面几个动作直接读 activeIndex，不再碰事件上的原值。
       * 分界线比面板少一条，条数按面板数减一给，下标因此夹在 [0, 面板数 - 2]。
       */
      setActiveIndex: ({ context, event }) => {
        const e = event.current()
        if ('index' in e && typeof e.index === 'number')
          context.set('activeIndex', clampIndex(e.index, context.get('sizes').length - 1))
      },
      // 键盘步进：按 step 或 largeStep 把当前分隔条挪一格，方向由事件给出
      stepBoundary: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BOUNDARY.STEP')
          return
        const size = e.large
          ? (prop('largeStep') ?? SPLITTER_LARGE_STEP)
          : (prop('step') ?? SPLITTER_STEP)
        context.set('sizes', resizePanels(context.get('sizes'), context.get('activeIndex'), e.direction * size, splitterConstraints(prop)))
      },
      // 端点取眼下真能走到的区间，不是纸面上的 min/max
      boundaryToMin: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BOUNDARY.TO_MIN')
          return
        const constraints = splitterConstraints(prop)
        const sizes = context.get('sizes')
        const index = context.get('activeIndex')
        context.set('sizes', setBoundarySize(sizes, index, panelRange(sizes, index, constraints).min, constraints))
      },
      // 与 boundaryToMin 对称：把当前分隔条挪到眼下能走到的最大值
      boundaryToMax: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BOUNDARY.TO_MAX')
          return
        const constraints = splitterConstraints(prop)
        const sizes = context.get('sizes')
        const index = context.get('activeIndex')
        context.set('sizes', setBoundarySize(sizes, index, panelRange(sizes, index, constraints).max, constraints))
      },
      // 命令式设定：把某条分隔条前一块面板调到指定尺寸
      setBoundary: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BOUNDARY.SET')
          return
        const constraints = splitterConstraints(prop)
        context.set('sizes', setBoundarySize(context.get('sizes'), context.get('activeIndex'), e.size, constraints))
      },
      // 折叠面板：记下折叠前尺寸并开启过渡标记，腾出的空间让给邻近面板
      collapse: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'PANEL.COLLAPSE')
          return
        const constraints = splitterConstraints(prop)
        const sizes = context.get('sizes')
        const c = constraints[e.index]
        const size = sizes[e.index]
        // 不可折叠、下标越界或已经折叠：什么都不做
        if (!c?.collapsible || size == null || isCollapsed(size, c))
          return
        // 折叠前记住当前尺寸，展开时照它还原
        refs.get('restore').set(e.index, size)
        context.set('animating', true)
        context.set('sizes', collapsePanel(sizes, e.index, constraints))
      },
      // 展开面板：回到折叠前的尺寸（没记过就取 min 或等分），并开启过渡标记
      expand: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'PANEL.EXPAND')
          return
        const constraints = splitterConstraints(prop)
        const sizes = context.get('sizes')
        const c = constraints[e.index]
        const size = sizes[e.index]
        // 不可折叠、下标越界或本来就是展开的：什么都不做
        if (!c?.collapsible || size == null || !isCollapsed(size, c))
          return
        const restore = restoreSizeOf(refs.get('restore'), e.index, c, sizes.length)
        context.set('animating', true)
        context.set('sizes', expandPanel(sizes, e.index, constraints, restore))
      },
      stopAnimating: ({ context }) => context.set('animating', false),
      // 拖拽跟手：用指针相对按下点的位移换算成百分点，从按下那一刻的布局重新分配
      dragBoundary: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.MOVE')
          return
        const session = refs.get('drag')
        // 容器还没布局（排布轴上量出来是 0）时不猜：除以 0 会得到 Infinity 并一路写进 aria-valuenow
        if (!session || session.extent <= 0)
          return
        const vertical = prop('orientation') === 'vertical'
        const moved = vertical
          ? e.point.clientY - session.origin.clientY
          : e.point.clientX - session.origin.clientX
        // 从右往左排版时屏幕右移是把前一块压小；竖直排布与 dir 无关（上下不随文字方向换向）
        const towards = !vertical && prop('dir') === 'rtl' ? -moved : moved
        const delta = towards / session.extent * SPLITTER_TOTAL
        // 基准是按下那一刻的布局，不是上一帧：增量累加在顶到 min 之后回不来
        context.set('sizes', resizePanels(session.sizes, session.index, delta, splitterConstraints(prop)))
      },
      // 拖拽正常结束：把最终布局与被拖的分隔条下标交给 onSizesChangeEnd
      invokeChangeEnd: ({ context, prop }) => {
        prop('onSizesChangeEnd')?.({
          sizes: [...context.get('sizes')],
          index: context.get('activeIndex'),
        })
      },
      clearDrag: ({ refs }) => {
        refs.set('drag', null)
      },
      // 布局退回按下那一刻的快照；受控时这一步只发 onSizesChange，由宿主写回
      cancelDrag: ({ context, refs }) => {
        const session = refs.get('drag')
        // 没有拖拽快照时只清掉引用，不动布局
        if (session)
          context.set('sizes', [...session.sizes])
        refs.set('drag', null)
      },
    },
    effects: {
      /**
       * 折叠 / 展开时面板尺寸走过渡：等宿主提交，按面板上浏览器实际起播的 flex-basis 过渡等它们播完，
       * 再撤下 animating；没有可等的过渡（减弱动效、无 DOM）即刻撤下。不按声明的时长猜。
       */
      trackPanelTransition: ({ context, refs, send, flush, track }) => {
        let cancel: (() => void) | undefined
        // 重新盯一轮：先撤掉上一轮的等待，仍在折叠 / 展开过渡中才去收集并等待面板上的 flex-basis 过渡
        const watch = (): void => {
          cancel?.()
          cancel = undefined
          // 没有在播折叠 / 展开：不用等
          if (!context.get('animating'))
            return
          flush(() => {
            const root = refs.get('getRootEl')()
            const transitions = root
              ? [...root.querySelectorAll<HTMLElement>('[data-scope="splitter"][data-part="panel"]')]
                  .flatMap(panel => typeof panel.getAnimations === 'function' ? panel.getAnimations() : [])
                  .filter(animation => 'transitionProperty' in animation && animation.transitionProperty === 'flex-basis')
              : []
            // 没有起播的过渡（减弱动效、没有 DOM、尺寸没变）：立刻结束动画态
            if (!transitions.length) {
              send({ type: 'ANIMATION.END' })
              return
            }
            let cancelled = false
            cancel = () => {
              cancelled = true
            }
            void Promise.allSettled(transitions.map(transition => transition.finished)).then(() => {
              // 等待期间被撤销（又起了一轮或效应清理）：不再发结束事件
              if (!cancelled)
                send({ type: 'ANIMATION.END' })
            })
          })
        }
        // animating 或 sizes 变化都重新盯一遍；效应清理时撤掉未完的等待
        track([context.dep('animating'), context.dep('sizes')], watch)
        return () => cancel?.()
      },
      /**
       * 一场拖拽只量一次容器，拖拽途中容器尺寸不会变。
       * 量在效应里：connect 在 Vue 的 render 期求值，此时 DOM 尚不存在，不得读 DOM；
       * 效应挂载发生在 DRAG.START 的转移里，节点已在文档上，不必推迟到下一帧。
       * 跟手交给指针会话：监听挂在文档上，指针拖出容器仍要跟手，系统收走指针也会收尾。
       */
      trackPointer: ({ context, prop, refs, event, send }) => {
        const start = event.current()
        const root = refs.get('getRootEl')()
        // 只有从分隔条按下进入拖拽、且找得到容器时才记快照；没有快照时 DRAG.MOVE 会被忽略
        if (start.type === 'DRAG.START' && root) {
          const rect = root.getBoundingClientRect()
          refs.set('drag', {
            // 取夹过的那个：setActiveIndex 在本效应挂载之前就跑完了
            index: context.get('activeIndex'),
            origin: start.point,
            extent: prop('orientation') === 'vertical' ? rect.height : rect.width,
            sizes: [...context.get('sizes')],
          })
        }
        const session = createPointerSession({
          doc: resolveSessionDoc(root),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: () => send({ type: 'DRAG.END' }),
        })
        // 快照留给离开 dragging 的那两条转移去清：效应的收尾排在转移动作之前，
        // 在这里清掉，取消动作就读不到要还原的布局了
        return () => session.dispose()
      },

      /** 拖动期间按 Escape 放弃这一场。监听挂在文档上：指针拖出容器时焦点未必还在分隔条上。 */
      trackCancelKey: ({ refs, send }) => {
        const doc = resolveSessionDoc(refs.get('getRootEl')())
        // 没有文档可挂（容器还没渲染）：不监听
        if (!doc)
          return undefined
        // 只认 Escape：放弃这一场拖拽，布局回到按下前
        const onKeyDown = (event: KeyboardEvent): void => {
          if (event.key !== 'Escape')
            return
          event.preventDefault()
          send({ type: 'DRAG.CANCEL' })
        }
        doc.addEventListener('keydown', onKeyDown)
        return () => doc.removeEventListener('keydown', onKeyDown)
      },
    },
  },
})
