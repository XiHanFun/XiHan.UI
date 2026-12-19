/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ResizeConstraints, ResizeEdge } from '@xihan-ui/pointer'
import type { ResizableDimensions, ResizableSchema } from './resizable.types'
import { setup } from '@xihan-ui/core'
import { clampSize, createPointerSession, resizeRect, resolveSessionDoc } from '@xihan-ui/pointer'

const { createMachine } = setup<ResizableSchema>()

/** 没给初值时的尺寸。 */
export const RESIZABLE_DEFAULT_DIMENSIONS: ResizableDimensions = { width: 240, height: 160 }

/** 方向键一次推多远（px）。 */
export const RESIZABLE_STEP = 8

/** 按住 Shift 时的步长（px）。 */
export const RESIZABLE_LARGE_STEP = 40

/** 八个方向。edges 不给时全开。 */
export const RESIZABLE_EDGES: readonly ResizeEdge[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']

const ZERO = { x: 0, y: 0 }

/** props 翻成 resize 层的约束形状。 */
export function resizableConstraints(
  prop: <K extends keyof ResizableSchema['props']>(k: K) => ResizableSchema['props'][K],
): ResizeConstraints {
  return {
    minWidth: prop('minWidth'),
    minHeight: prop('minHeight'),
    maxWidth: prop('maxWidth'),
    maxHeight: prop('maxHeight'),
    aspectRatio: prop('aspectRatio'),
    step: prop('step'),
  }
}

export const resizableMachine = createMachine({
  name: 'resizable',
  context: ({ cell, prop }) => ({
    dimensions: cell<ResizableDimensions>(() => ({
      value: prop('dimensions'),
      defaultValue: clampSize(prop('defaultDimensions') ?? RESIZABLE_DEFAULT_DIMENSIONS, resizableConstraints(prop)),
      // 每帧都是新对象，默认的 Object.is 会把「没变」也判成变了
      isEqual: (a, b) => !!b && a.width === b.width && a.height === b.height,
      // 通知挂在 cell 上：受控时 set 不写内部值，只有这条能把意图送出去
      onChange: dimensions => prop('onDimensionsChange')?.({ dimensions }),
    })),
    offset: cell<ResizableSchema['context']['offset']>(() => ({
      defaultValue: ZERO,
      isEqual: (a, b) => !!b && a.x === b.x && a.y === b.y,
    })),
    activeEdge: cell<ResizeEdge | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    getRootEl: () => null,
    session: null,
  }),
  initialState: () => 'idle',
  // 键盘与命令式出口从哪个状态发出都一样，因此挂根级
  on: {
    // 键盘按一下就是一次完整的调整，因此顺手把收尾通知也发了
    'RESIZE.NUDGE': { guard: 'canResize', actions: ['nudge', 'invokeChangeEnd'] },
    'RESIZE.TO_BOUND': { guard: 'canResize', actions: ['toBound', 'invokeChangeEnd'] },
    'DIMENSIONS.SET': { actions: ['setDimensions'] },
  },
  states: {
    // 空闲：等把手按下；禁用时按下无效，否则进入调整
    idle: {
      on: {
        'RESIZE.START': { guard: 'canResize', target: 'resizing', actions: ['startResize'] },
      },
    },
    // 调整中：挂指针会话与取消键监听，移动时更新尺寸，松手收尾，被打断则退回按下前
    resizing: {
      effects: ['trackPointer', 'trackCancelKey'],
      on: {
        'RESIZE.MOVE': { actions: ['trackResize'] },
        // 收尾通知只在这里发一次，拖动途中 onDimensionsChange 已连发多次
        'RESIZE.END': { target: 'idle', actions: ['invokeChangeEnd', 'endResize'] },
        // 系统收走指针、或按下 Escape 都按取消算：尺寸退回按下那一刻
        'RESIZE.CANCEL': { target: 'idle', actions: ['cancelResize'] },
      },
    },
  },
  implementations: {
    guards: {
      canResize: ({ prop }) => !prop('disabled'),
    },
    actions: {
      // 开始一次调整：量根节点真实矩形，记下按下点、边与当时的位移，作为本次会话的基准
      startResize: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'RESIZE.START')
          return
        const el = refs.get('getRootEl')()
        const box = el?.getBoundingClientRect()
        const dimensions = context.get('dimensions')
        refs.set('session', {
          edge: e.edge,
          // 量真实矩形；无 DOM 时退回内部尺寸，纯逻辑测试照样能推
          rect: { x: box?.x ?? 0, y: box?.y ?? 0, width: box?.width ?? dimensions.width, height: box?.height ?? dimensions.height },
          originX: e.point.clientX,
          originY: e.point.clientY,
          offset: context.get('offset'),
        })
        context.set('activeEdge', e.edge)
      },

      // 指针移动：用相对按下点的位移重算尺寸与位移
      trackResize: ({ context, prop, refs, event }) => {
        const e = event.current()
        const session = refs.get('session')
        if (e.type !== 'RESIZE.MOVE' || !session)
          return
        applyRect(context, prop, session, {
          x: e.point.clientX - session.originX,
          y: e.point.clientY - session.originY,
        }, prop('dir') === 'rtl')
      },

      // 键盘微调：没有拖动会话时造一份以当前尺寸为基准的临时会话，再走与拖动同一条路
      nudge: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'RESIZE.NUDGE')
          return
        // 键盘与拖动走同一条路：一次按键就是一小段位移
        const dimensions = context.get('dimensions')
        const session = refs.get('session') ?? {
          edge: e.edge,
          rect: { x: 0, y: 0, width: dimensions.width, height: dimensions.height },
          originX: 0,
          originY: 0,
          offset: context.get('offset'),
        }
        applyRect(context, prop, { ...session, edge: e.edge }, { x: e.dx, y: e.dy }, prop('dir') === 'rtl')
      },

      // 跳到最小或最大：水平边改宽、垂直边改高，另一维不动，结果仍受约束夹取
      toBound: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'RESIZE.TO_BOUND')
          return
        const horizontal = e.edge !== 'n' && e.edge !== 's'
        const current = context.get('dimensions')
        const c = resizableConstraints(prop)
        // 端点取这条边真走得到的位置：没给上限时 max 那一端不动
        const target: ResizableDimensions = e.bound === 'min'
          ? { width: horizontal ? (c.minWidth ?? 0) : current.width, height: horizontal ? current.height : (c.minHeight ?? 0) }
          : { width: horizontal ? (c.maxWidth ?? current.width) : current.width, height: horizontal ? current.height : (c.maxHeight ?? current.height) }
        context.set('dimensions', clampSize(target, c))
      },

      // 命令式设尺寸：夹到约束范围内再写入
      setDimensions: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'DIMENSIONS.SET')
          return
        context.set('dimensions', clampSize(e.dimensions, resizableConstraints(prop)))
      },

      // 调整收尾通知：带最终尺寸与所推的那条边
      invokeChangeEnd: ({ context, prop, event }) => {
        const e = event.current()
        // 拖动收尾时边还在 activeEdge 上（endResize 排在本动作之后）；
        // 键盘那两条没有拖动态，边由事件自己带
        const edge = context.get('activeEdge')
          ?? ((e.type === 'RESIZE.NUDGE' || e.type === 'RESIZE.TO_BOUND') ? e.edge : null)
        // 既没有拖动中的边、也不是键盘事件带的边：无从通知
        if (!edge)
          return
        prop('onDimensionsChangeEnd')?.({ dimensions: { ...context.get('dimensions') }, edge })
      },

      endResize: ({ context, refs }) => {
        refs.set('session', null)
        context.set('activeEdge', null)
      },

      // 取消：尺寸和位移退回按下那一刻，清掉会话
      cancelResize: ({ context, prop, refs }) => {
        const session = refs.get('session')
        // 会话还在（拖动被打断）才有基准可退
        if (session) {
          context.set('dimensions', clampSize({ width: session.rect.width, height: session.rect.height }, resizableConstraints(prop)))
          context.set('offset', session.offset)
        }
        refs.set('session', null)
        context.set('activeEdge', null)
      },
    },
    effects: {
      /** 跟手交给指针会话：拖出把手甚至拖出窗口仍要跟，系统收走指针也会收尾。 */
      trackPointer: ({ refs, send }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(refs.get('getRootEl')()),
          onMove: ({ point }) => send({ type: 'RESIZE.MOVE', point }),
          onEnd: ({ reason }) => send({ type: reason === 'pointercancel' ? 'RESIZE.CANCEL' : 'RESIZE.END' }),
        })
        return () => session.dispose()
      },

      /** 调整期间按 Escape 放弃这一次。监听挂在文档上：指针拖出把手时焦点未必还在把手上。 */
      trackCancelKey: ({ refs, send }) => {
        const doc = resolveSessionDoc(refs.get('getRootEl')())
        // 找不到文档（元素未挂上）：不挂监听
        if (!doc)
          return undefined
        // Escape 放弃本次调整
        const onKeyDown = (event: KeyboardEvent): void => {
          // 只认 Escape
          if (event.key !== 'Escape')
            return
          event.preventDefault()
          send({ type: 'RESIZE.CANCEL' })
        }
        doc.addEventListener('keydown', onKeyDown)
        return () => doc.removeEventListener('keydown', onKeyDown)
      },
    },
  },
})

/**
 * 逻辑边翻成物理边。
 *
 * `e` 说的是**行尾侧**，从右往左排版时它落在屏幕左边，几何层认的却是屏幕方向。
 * 翻的是边而不是位移的正负：只翻位移会变成「手拖左边、右边在长」——
 * 宽度算对了，动的却是另一头。竖直那两条不随文字方向换向，原样透过去。
 */
function physicalEdge(edge: ResizeEdge, rtl: boolean): ResizeEdge {
  // 从左往右排版：逻辑边就是物理边
  if (!rtl)
    return edge
  const flipped: Partial<Record<ResizeEdge, ResizeEdge>> = { e: 'w', w: 'e', ne: 'nw', nw: 'ne', se: 'sw', sw: 'se' }
  return flipped[edge] ?? edge
}

/** 推一条边：几何交给 resize 层，这里只把结果拆成尺寸与位移。 */
function applyRect(
  context: {
    get: <K extends keyof ResizableSchema['context']>(k: K) => ResizableSchema['context'][K]
    set: <K extends keyof ResizableSchema['context']>(k: K, v: ResizableSchema['context'][K]) => void
  },
  prop: <K extends keyof ResizableSchema['props']>(k: K) => ResizableSchema['props'][K],
  session: NonNullable<ResizableSchema['refs']['session']>,
  delta: { x: number, y: number },
  rtl: boolean,
): void {
  const next = resizeRect({
    rect: session.rect,
    edge: physicalEdge(session.edge, rtl),
    delta,
    constraints: resizableConstraints(prop),
  })
  context.set('dimensions', { width: next.width, height: next.height })
  // 推西边与北边时矩形的起点在动，把这段差额写进位移，对边才钉得住
  context.set('offset', {
    x: session.offset.x + (next.x - session.rect.x),
    y: session.offset.y + (next.y - session.rect.y),
  })
}
