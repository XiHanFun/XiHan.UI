/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ScrollTrackerHandle } from '@xihan-ui/core'
import type { AffixPin, AffixSchema, AffixSide, AffixSize } from './affix.types'
import { createScrollTracker, readViewportRect, setup } from '@xihan-ui/core'

const { createMachine } = setup<AffixSchema>()

/** 两条边都没给时的缺省：贴上边、不留空隙。 */
export const AFFIX_DEFAULT_OFFSET = 0

/** 压线判定的容差（px）。布局尺寸带小数，严格比较会让判定在临界点上来回抖。 */
const EDGE_TOLERANCE = 0.5

/** 判定线的输入：占位盒相对可视区上边的两条边，与可视区自身的块轴尺寸。 */
export interface AffixGeometry {
  /** 贴哪条边。 */
  side: AffixSide
  /** 距那条边的距离（px）。 */
  offset: number
  /** 占位盒上边相对可视区上边的距离（px），可以为负。 */
  start: number
  /** 占位盒下边相对可视区上边的距离（px）。 */
  end: number
  /** 可视区的块轴尺寸（px）。 */
  viewport: number
}

/** 占位盒是不是已经越过判定线，该把 content 钉住了。 */
export function isAffixed(g: AffixGeometry): boolean {
  return g.side === 'top'
    ? g.start <= g.offset + EDGE_TOLERANCE
    : g.end >= g.viewport - g.offset - EDGE_TOLERANCE
}

/** 两次落位是否一样。作 cell 的 isEqual 用：每次结算都产出新对象。 */
function samePin(a: AffixPin | null, b: AffixPin | null | undefined): boolean {
  // 任一边为空：只有两边都为空才算一样
  if (a == null || b == null)
    return a === b
  return a.side === b.side && a.offset === b.offset && a.left === b.left && a.width === b.width
}

/** 两次占位尺寸是否一样。作 cell 的 isEqual 用。 */
function sameSize(a: AffixSize | null, b: AffixSize | null | undefined): boolean {
  // 任一边为空：只有两边都为空才算一样
  if (a == null || b == null)
    return a === b
  return a.width === b.width && a.height === b.height
}

/**
 * 吸附机器。
 *
 * 判定与量测全在效应里做：DOM 才知道占位盒此刻在哪、可视区有多大。
 * 效应把结算好的一帧（吸不吸、钉在哪、占位多大）整个送进来，机器只负责落状态与回调。
 */
export const affixMachine = createMachine({
  name: 'affix',
  context: ({ cell }) => ({
    // 量测结果不受控、不对外通知
    pin: cell<AffixPin | null>(() => ({ defaultValue: null, isEqual: samePin })),
    placeholder: cell<AffixSize | null>(() => ({ defaultValue: null, isEqual: sameSize })),
  }),
  refs: () => ({
    getRootEl: () => null,
    getTargetEl: () => null,
  }),
  initialState: () => 'released',
  effects: ['trackScroll'],
  states: {
    // 释放：内容仍在常规流里；每次结算若判定该吸住就转到 affixed
    released: {
      on: {
        // 滚动量测结算出一帧：命中吸住条件就转 affixed 并通知；否则只刷新量测结果
        'SCROLL.RESOLVE': [
          { guard: 'shouldAffix', target: 'affixed', actions: ['applyGeometry', 'invokeOnChange'] },
          { actions: ['applyGeometry'] },
        ],
      },
    },
    // 吸住：内容固定在可视区边缘，占位盒撑着它原来的高度
    affixed: {
      on: {
        // 结算判定不再吸住：转回 released 并通知；否则只刷新位置与占位尺寸
        'SCROLL.RESOLVE': [
          { guard: 'shouldRelease', target: 'released', actions: ['applyGeometry', 'invokeOnChange'] },
          { actions: ['applyGeometry'] },
        ],
      },
    },
  },
  implementations: {
    guards: {
      shouldAffix: ({ event }) => {
        const e = event.current()
        return e.type === 'SCROLL.RESOLVE' && e.affixed
      },
      shouldRelease: ({ event }) => {
        const e = event.current()
        return e.type === 'SCROLL.RESOLVE' && !e.affixed
      },
    },
    actions: {
      // 把这一帧量到的钉住位置与占位尺寸写进 context
      applyGeometry: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'SCROLL.RESOLVE')
          return
        context.set('pin', e.pin)
        context.set('placeholder', e.placeholder)
      },
      // 吸住 / 释放翻面时通知外部
      invokeOnChange: ({ prop, event }) => {
        const e = event.current()
        if (e.type !== 'SCROLL.RESOLVE')
          return
        prop('onAffixChange')?.({ affixed: e.affixed })
      },
    },
    effects: {
      /**
       * 滚动观察器：每次滚动重量占位盒与可视区，结算出这一帧该不该吸住。
       *
       * 推迟一拍再挂：挂载这一刻角色节点未必就位，量到的全是零。
       * 挂上之后立刻结算一次，不等第一次滚动——页面一进来就已经滚在半路的情形也要接住。
       */
      trackScroll: ({ refs, prop, scope, send, flush }) => {
        let disposed = false
        let tracker: ScrollTrackerHandle | undefined

        // 量一次：算出内容该不该吸住、钉在哪，把整帧结果送进机器
        const resolve = (): void => {
          // 效应已清理：迟到的回调作废
          if (disposed)
            return
          const root = refs.get('getRootEl')()
          // 占位根还没挂上：这一轮量不了
          if (!root)
            return
          const container = refs.get('getTargetEl')()
          const view = readViewportRect(container, scope)
          const rect = root.getBoundingClientRect()
          // 给了 offsetBottom 就改贴下边，两条都没给按贴上边 0 处理
          const bottom = prop('offsetBottom')
          const side: AffixSide = bottom == null ? 'top' : 'bottom'
          const offset = (side === 'top' ? prop('offsetTop') : bottom) ?? AFFIX_DEFAULT_OFFSET
          const affixed = isAffixed({
            side,
            offset,
            start: rect.top - view.top,
            end: rect.bottom - view.top,
            viewport: view.height,
          })
          // 钉住的距离按窗口视口算：content 用 fixed 定位，参照系是视口而不是滚动容器
          const page = readViewportRect(null, scope)
          send({
            type: 'SCROLL.RESOLVE',
            affixed,
            pin: affixed
              ? {
                  side,
                  offset: side === 'top'
                    ? view.top + offset
                    : page.height - (view.top + view.height) + offset,
                  left: rect.left,
                  width: rect.width,
                }
              : null,
            // 占位盒吸住时带着写死的高度，量到的仍是脱流前那一份，不会塌下去
            placeholder: { width: rect.width, height: rect.height },
          })
        }

        flush(() => {
          // React 的祖先 ref 要到整棵提交完成才就绪；延到微任务再解析 target，
          // 避免子组件的 layout effect 抢在祖先 ref 之前把监听器错误绑到 window。
          scope.getWin().queueMicrotask(() => {
            // 等到微任务执行时效应已清理：不再挂观察器
            if (disposed)
              return
            tracker = createScrollTracker({
              scope,
              container: () => refs.get('getTargetEl')(),
              onChange: resolve,
            })
            resolve()
          })
        })

        return () => {
          disposed = true
          tracker?.dispose()
        }
      },
    },
  },
})
