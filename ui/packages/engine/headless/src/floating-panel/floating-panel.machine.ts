/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { FloatingPanelPressedPart, FloatingPanelSchema, FloatingPanelWindowState } from './floating-panel.types'
import { getWindowStack, setup, tweenBlockSize } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { attachDisclosureMotion } from '../shared/disclosure/disclosure-motion'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { floatingPanelAnatomy } from './floating-panel.anatomy'
import {
  clampFloatingPanelSize,
  fitFloatingPanelToViewport,
  FLOATING_PANEL_DEFAULT_POSITION,
  FLOATING_PANEL_DEFAULT_SIZE,
  floatingPanelViewportFrom,
  moveFloatingPanel,
  resizeFloatingPanel,
  sameFloatingPanelPosition,
  sameFloatingPanelSize,
} from './floating-panel.geometry'

const { createMachine } = setup<FloatingPanelSchema>()

// 位置、尺寸、形态三样都住在 context 的 cell 里，受控与非受控在 cell 收口；
// 只有开合编进 FSM 状态，走守卫对 + CONTROLLED.* 影子事件 + watch。
// 展开态下再分闲置、指针搬动、指针改尺三段，后两段各挂一份跟手副作用。
export const floatingPanelMachine = createMachine({
  name: 'floating-panel',
  context: ({ prop, cell, scope }) => {
    // 内建默认矩形按挂载时的视口夹一次：360×240 落在 (24,24) 时右缘恒 384，
    // 窄屏上它连同右侧那几个改尺把手一起落在屏外。
    // 作者写了 defaultPosition / defaultDimensions 就照写的来，那是明说的落位
    const home = fitFloatingPanelToViewport(
      FLOATING_PANEL_DEFAULT_POSITION,
      FLOATING_PANEL_DEFAULT_SIZE,
      floatingPanelViewportFrom(scope),
    )
    return {
      // 首帧标记：挂载时开着、还没收起过
      openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
      position: cell(() => ({
        value: prop('position'),
        defaultValue: prop('defaultPosition') ?? home.position,
        // 坐标每帧都是新对象，默认的 Object.is 会把"没动"也判成动了
        isEqual: sameFloatingPanelPosition,
        // 通知必须挂在 cell 上：受控时 set 不写内部值，只有这条回调能把用户意图送出去
        onChange: position => prop('onPositionChange')?.({ position }),
      })),
      dimensions: cell(() => {
        const min = prop('minSize')
        const max = prop('maxSize')
        const controlled = prop('dimensions')
        return {
          // 受控值也要过一遍上下限：作者写进来的尺寸同样不该小于 minSize。
          // undefined 原样留着，那是"非受控"的唯一表达
          value: controlled === undefined ? undefined : clampFloatingPanelSize(controlled, min, max),
          defaultValue: clampFloatingPanelSize(prop('defaultDimensions') ?? home.size, min, max),
          isEqual: sameFloatingPanelSize,
          onChange: dimensions => prop('onDimensionsChange')?.({ dimensions }),
        }
      }),
      windowState: cell(() => ({
        value: prop('windowState'),
        defaultValue: prop('defaultWindowState') ?? 'default',
        onChange: windowState => prop('onWindowStateChange')?.({ windowState }),
      })),
      // 按压通道：正被按住的那颗按钮，与开合、拖动无关
      pressed: cell<FloatingPanelPressedPart | null>(() => ({ defaultValue: null })),
      windowAnimating: cell<boolean>(() => ({ defaultValue: false })),
      settledWindowState: cell<FloatingPanelWindowState>(() => ({ defaultValue: prop('windowState') ?? prop('defaultWindowState') ?? 'default' })),
      windowDepth: cell<number>(() => ({ defaultValue: 0 })),
    }
  },
  refs: () => ({
    getContentEl: () => null,
    session: null,
    dragPoint: null,
    stackKey: {},
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 受控时用户事件只发意图、不自改状态；宿主写回 open 后由这条 watch 派发影子事件回写。
  // 形态钮按住途中被禁用：aria-disabled 的按钮仍会派 keyup，但守卫已不认它，按压面由机器自己收
  watch: ({ track, prop, action, context }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
    // 形态变了（用户切换或宿主受控写回）：进出最大化那一段挂几何过渡
    track([context.dep('windowState')], () => action(['syncWindowAnimation']))
  },
  // 摆位置、改尺寸、切形态与开合无关：面板收起着也能被作者摆好，展开时就在那儿
  on: {
    // 按压通道：开合触发器与关闭钮不受禁用影响，形态钮禁用时按不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'POSITION.SET': { guard: 'canInteract', actions: ['setPosition'] },
    'POSITION.NUDGE': { guard: 'canDrag', actions: ['nudgePosition'] },
    'DIMENSIONS.SET': { guard: 'canInteract', actions: ['setDimensions'] },
    'DIMENSIONS.NUDGE': { guard: 'canResize', actions: ['nudgeDimensions'] },
    'WINDOW_STATE.SET': { guard: 'canInteract', actions: ['setWindowState'] },
    'WINDOW_STATE.SETTLED': { actions: ['clearWindowAnimation'] },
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
        // 同 OPEN：受控只发意图，非受控转入展开
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // 展开态分三段：idle 闲置、dragging 指针搬动、resizing 指针改尺寸；展开期间加入窗口叠放序，收起时退出
    open: {
      initial: 'idle',
      // 展开期间在页面的窗口叠放序里：一展开就提到最上面，收起时退出；收拢时正文的退场也只在展开期间接
      effects: ['joinWindowStack', 'trackBodyDisclosure'],
      on: {
        'WINDOW.RAISE': { actions: ['raiseWindow'] },
        'WINDOW.DEPTH': { actions: ['setWindowDepth'] },
        // 关闭：受控只发意图交宿主写回 open，非受控转入收起
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        // 同 CLOSE：展开时再切换即收起
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
      states: {
        // 闲置：等在把手上按下，按下后依守卫进入拖动或改尺寸
        idle: {
          on: {
            // 按下不改矩形：面板本来就在指针底下，位移从下一次 DRAG.MOVE 才开始算
            'DRAG.START': { guard: 'canDrag', target: 'open.dragging', actions: ['startSession', 'invokeDragStart'] },
            'RESIZE.START': { guard: 'canResize', target: 'open.resizing', actions: ['startSession'] },
          },
        },
        // 搬动面板：指针移动更新位置，松手回到闲置
        dragging: {
          effects: ['trackPointer'],
          // 松手、系统收回指针、面板中途收起或改了形态，离开拖动态都从这里报结束
          exit: ['invokeDragEnd'],
          on: {
            'DRAG.MOVE': { actions: ['dragMove'] },
            'DRAG.END': { target: 'open.idle' },
          },
        },
        // 改尺寸：指针移动按所拖的边重算位置与尺寸，松手回到闲置
        resizing: {
          effects: ['trackPointer'],
          on: {
            'DRAG.MOVE': { actions: ['dragMove'] },
            'DRAG.END': { target: 'open.idle' },
          },
        },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<FloatingPanelSchema>(),
      canInteract: ({ prop }) => !prop('disabled'),
      // 铺满的面板没有"位置"可言，搬它等于把它从视口里推出去
      canDrag: ({ prop, context }) =>
        !prop('disabled') && (prop('draggable') ?? true) && context.get('windowState') !== 'maximized',
      // 收拢与铺满两种形态的尺寸都不由 dimensions 决定，此时改尺寸是改一个看不见的值
      canResize: ({ prop, context }) =>
        !prop('disabled') && (prop('resizable') ?? true) && context.get('windowState') === 'default',
      // 禁用只挡形态钮：开合与关闭不受禁用影响（与 canInteract 的管辖面一致）
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type !== 'PRESS.START' || !e.part.startsWith('window-state:') || !prop('disabled')
      },
    },
    actions: {
      ...controlledOpenActions<FloatingPanelSchema>({ reason: true }),
      clearOpenedAtMount,
      // 记下正被按住的按钮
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
      /**
       * 形态切进或切出最大化：定位层投影 data-animating，皮肤在这一档挂位置与尺寸的过渡；
       * 宿主把这一帧提交出去之后，等定位层上起播的那几支过渡播完再撤。没有可等的过渡即刻撤。
       * 收拢与还原之间的高度补间在 setWindowState 里起头：要在宿主提交之前量下此刻的高度
       */
      syncWindowAnimation: ({ context, refs, send, flush }) => {
        const next = context.get('windowState')
        const prev = context.get('settledWindowState')
        // 形态没变：不用动
        if (next === prev)
          return
        context.set('settledWindowState', next)
        // 只有进出最大化才挂几何过渡；收拢与还原之间的高度补间另在 setWindowState 里起头
        if (next !== 'maximized' && prev !== 'maximized')
          return
        context.set('windowAnimating', true)
        flush(() => {
          const positioner = refs.get('getContentEl')()?.closest<HTMLElement>(floatingPanelAnatomy.build().positioner.selector)
          const moves = positioner && typeof positioner.getAnimations === 'function'
            ? positioner.getAnimations().filter(animation => 'transitionProperty' in animation)
            : []
          void Promise.allSettled(moves.map(animation => animation.finished)).then(() => {
            // 等的这段时间里形态又变了：这一轮的收尾作废
            if (context.get('windowState') === next)
              send({ type: 'WINDOW_STATE.SETTLED' })
          })
        })
      },
      clearWindowAnimation: ({ context }) => context.set('windowAnimating', false),
      raiseWindow: ({ refs, scope }) => getWindowStack(scope.getDoc()).raise(refs.get('stackKey')),
      // 记下本面板在叠放序里自上往下数第几扇，层号据此往下减
      setWindowDepth: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'WINDOW.DEPTH')
          context.set('windowDepth', e.depth)
      },
      // 形态钮被按住时控件被禁用：替它松开
      releaseWhenInert: ({ context, prop }) => {
        if (prop('disabled') && context.get('pressed')?.startsWith('window-state:'))
          context.set('pressed', null)
      },

      // 写入作者指定的位置
      setPosition: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'POSITION.SET')
          return
        context.set('position', { x: e.position.x, y: e.position.y })
      },
      // 方向键推动：在现有位置上平移
      nudgePosition: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'POSITION.NUDGE')
          return
        context.set('position', moveFloatingPanel(context.get('position'), e.dx, e.dy))
      },
      // 写入作者指定的尺寸，先夹进上下限
      setDimensions: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'DIMENSIONS.SET')
          return
        // 公开出口不得造出界面造不出的值：小于下限的尺寸拖也拖不出来
        context.set('dimensions', clampFloatingPanelSize(e.dimensions, prop('minSize'), prop('maxSize')))
      },
      // 方向键推某条边：按边重算位置与尺寸，受上下限约束
      nudgeDimensions: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'DIMENSIONS.NUDGE')
          return
        const next = resizeFloatingPanel(
          context.get('position'),
          context.get('dimensions'),
          e.edge,
          e.dx,
          e.dy,
          prop('minSize'),
          prop('maxSize'),
        )
        context.set('position', next.position)
        context.set('dimensions', next.size)
      },
      /**
       * 收拢与还原：内容面的高度从旧的一档补到新的一档，改形态之前量下此刻的高度、宿主提交之后起补。
       * 收拢时正文当场藏起，原处的替身随内容面一路收短、同帧淡出（trackBodyDisclosure）；还原时正文当场露出，随内容面一路展开。
       * 进出最大化另走定位层的几何过渡（syncWindowAnimation）
       */
      setWindowState: ({ context, event, refs, flush }) => {
        const e = event.current()
        if (e.type !== 'WINDOW_STATE.SET')
          return
        const prev = context.get('windowState')
        const content = refs.get('getContentEl')()
        const start = content && prev !== e.windowState && prev !== 'maximized' && e.windowState !== 'maximized'
          ? tweenBlockSize(content)
          : null
        context.set('windowState', e.windowState)
        // 收拢与还原之间才有高度补间：宿主提交后起补
        if (start)
          flush(() => start())
      },

      /**
       * 冻住这一场拖动的依据。写在转移的 actions 里而不是效应里：
       * 依据全部取自 context 与事件，不需要量任何 DOM。
       */
      startSession: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.START' && e.type !== 'RESIZE.START')
          return
        refs.set('session', {
          kind: e.type === 'DRAG.START' ? 'move' : 'resize',
          edge: e.type === 'RESIZE.START' ? e.edge : null,
          origin: { clientX: e.point.clientX, clientY: e.point.clientY },
          position: { ...context.get('position') },
          size: { ...context.get('dimensions') },
        })
      },
      // 记下拖动起点并通知拖动开始
      invokeDragStart: ({ prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.START')
          return
        refs.set('dragPoint', { clientX: e.point.clientX, clientY: e.point.clientY })
        prop('onDragStart')?.({ clientX: e.point.clientX, clientY: e.point.clientY })
      },
      // 离开拖动态时通知拖动结束；没记过起点（不是从拖动进来的）就不报
      invokeDragEnd: ({ prop, refs, event }) => {
        const last = refs.get('dragPoint')
        if (!last)
          return
        refs.set('dragPoint', null)
        const e = event.current()
        const canceled = e.type !== 'DRAG.END' || !!e.canceled
        // 被收回时浏览器给的坐标没有意义，报最后跟到的那一点
        const end = !canceled && e.type === 'DRAG.END' && e.point ? e.point : last
        prop('onDragEnd')?.({ clientX: end.clientX, clientY: end.clientY, canceled })
      },
      // 指针移动：按会话起点算位移，搬动或改尺寸
      dragMove: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.MOVE')
          return
        const session = refs.get('session')
        // 没有会话依据（已收尾）：忽略
        if (!session)
          return
        // 拖动中才记着最新指针点，结束被收回时报这一点
        if (refs.get('dragPoint'))
          refs.set('dragPoint', { clientX: e.point.clientX, clientY: e.point.clientY })
        // 基准是按下那一刻的矩形，不是上一帧：增量累加在顶到尺寸下限之后回不来
        const dx = e.point.clientX - session.origin.clientX
        const dy = e.point.clientY - session.origin.clientY
        // 搬动：按下那一刻的位置加上位移
        if (session.kind === 'move') {
          context.set('position', moveFloatingPanel(session.position, dx, dy))
          return
        }
        // 改尺寸却没记是哪条边：无从计算
        if (!session.edge)
          return
        const next = resizeFloatingPanel(
          session.position,
          session.size,
          session.edge,
          dx,
          dy,
          prop('minSize'),
          prop('maxSize'),
        )
        context.set('position', next.position)
        context.set('dimensions', next.size)
      },
    },
    effects: {
      /**
       * 收拢时正文的退场：正文当场藏起，原处的替身同帧淡出；它是伸缩项，随内容面的高度补间（syncWindowAnimation）
       * 一路收短，与内容面同时播完。只补收拢这一向；还原时正文直接露出，随内容面一路展开
       */
      trackBodyDisclosure: ({ scope, context, flush }) =>
        attachDisclosureMotion(scope, flush, scope.partId('floating-panel', 'content'), () => ({
          content: `[data-scope='floating-panel'][data-part='body']`,
          enabled: () => context.get('windowState') === 'minimized',
        })).stop,
      /**
       * 页面窗口叠放序：先订阅再提到最上面，叠放序每变一次就把自己从上往下数第几扇报回来；
       * 收起或卸载时先退订再移出，别的面板随之收紧。
       */
      joinWindowStack: ({ refs, scope, send }) => {
        const stack = getWindowStack(scope.getDoc())
        const key = refs.get('stackKey')
        const stop = stack.subscribe(() => send({ type: 'WINDOW.DEPTH', depth: stack.depthOf(key) }))
        stack.raise(key)
        return () => {
          stop()
          stack.remove(key)
        }
      },
      /**
       * 跟手期间的指针会话。监听挂在文档上而不是把手上：指针拖出把手甚至拖出面板仍要跟手；
       * 系统收走指针也会收尾，不收会让状态永远停在拖动中，面板从此粘在指针上。
       */
      trackPointer: ({ refs, send }) => {
        const pointer = createPointerSession({
          doc: resolveSessionDoc(refs.get('getContentEl')()),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: ({ point, reason }) => send({
            type: 'DRAG.END',
            point: { clientX: point.clientX, clientY: point.clientY },
            canceled: reason === 'pointercancel',
          }),
        })
        return () => {
          refs.set('session', null)
          pointer.dispose()
        }
      },
    },
  },
})
