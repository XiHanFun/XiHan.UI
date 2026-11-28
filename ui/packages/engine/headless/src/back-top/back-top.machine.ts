/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 back top 相关实现。

import type { ScrollTrackerHandle } from '@xihan-ui/core'
import type { BackTopSchema } from './back-top.types'
import { createScrollTracker, scrollBlockTo, setup } from '@xihan-ui/core'
import { trackPartPresence } from '../shared/dom/part-presence'
import { trackLiquidPart } from '../shared/liquid'

const { createMachine } = setup<BackTopSchema>()

/** 滚过这么多像素按钮才露面的缺省值。 */
export const BACK_TOP_VISIBILITY_HEIGHT = 200

/** 露面阈值归一：夹到非负，非有限数退回缺省。 */
export function resolveBackTopVisibilityHeight(height: number | undefined): number {
  if (height == null || !Number.isFinite(height))
    return BACK_TOP_VISIBILITY_HEIGHT
  return Math.max(0, height)
}

/**
 * 回到顶部机器。
 *
 * 滚动量由效应里的观察器量，过没过线在那儿算好，机器只在两个状态间走动并对外通知。
 * 点按钮不改状态：滚回顶部后观察器自然会报"该收起来了"。
 */
export const backTopMachine = createMachine({
  name: 'back-top',
  // 按压通道（context.pressed）与显隐无关：两个状态都认 PRESS.*；组件没有禁用轴，按住即进入
  context: ({ cell }) => ({
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    // 与初态对上：起点收着
    triggerRendered: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    getTargetEl: () => null,
  }),
  // 起点一律收着：真实滚动量由观察器的第一次结算补上
  initialState: () => 'hidden',
  effects: ['trackScroll', 'trackLiquid', 'trackTriggerPresence'],
  on: {
    'TRIGGER.CLICK': { actions: ['scrollToTop'] },
    'TRIGGER.RENDERED': { actions: ['setTriggerRendered'] },
    'PRESS.START': { actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    hidden: {
      on: {
        'SCROLL.RESOLVE': [
          { guard: 'shouldShow', target: 'visible', actions: ['invokeOnChange'] },
        ],
      },
    },
    visible: {
      on: {
        'SCROLL.RESOLVE': [
          { guard: 'shouldHide', target: 'hidden', actions: ['invokeOnChange'] },
        ],
      },
    },
  },
  implementations: {
    guards: {
      shouldShow: ({ event }) => {
        const e = event.current()
        return e.type === 'SCROLL.RESOLVE' && e.visible
      },
      shouldHide: ({ event }) => {
        const e = event.current()
        return e.type === 'SCROLL.RESOLVE' && !e.visible
      },
    },
    actions: {
      startPress: ({ context }) => context.set('pressed', true),
      endPress: ({ context }) => context.set('pressed', false),
      setTriggerRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.RENDERED')
          context.set('triggerRendered', e.rendered)
      },
      invokeOnChange: ({ prop, event }) => {
        const e = event.current()
        if (e.type !== 'SCROLL.RESOLVE')
          return
        prop('onVisibilityChange')?.({ visible: e.visible })
      },
      // 容器滚动滚容器，整页滚动滚窗口，两条路由同一个助手分派
      scrollToTop: ({ refs, prop, scope }) => {
        scrollBlockTo(refs.get('getTargetEl')(), scope, 0, prop('behavior') ?? 'smooth')
      },
    },
    effects: {
      /** 触发器是浮在内容之上的导航层部件：材质轴为 liquid 时按下层换色调、亮边随指针 */
      trackLiquid: ({ scope, flush }) => trackLiquidPart(scope, flush, 'back-top', 'trigger'),
      /** 过线露面时按钮弹出，退回线内时先播完退场、根上才写 hidden 收起。 */
      trackTriggerPresence: ({ state, scope, send, track, flush }) => trackPartPresence({
        scope,
        id: scope.partId('back-top', 'trigger'),
        open: () => state.matches('visible'),
        track,
        flush,
        onRenderedChange: rendered => send({ type: 'TRIGGER.RENDERED', rendered }),
      }),
      /**
       * 滚动观察器：滚动量过线就报露面、退回线内就报收起。
       *
       * 推迟一拍再挂：挂载这一刻滚动容器的 ref 未必就位。挂上之后立刻结算一次，
       * 接住"页面一进来就已经滚在半路"的情形。
       */
      trackScroll: ({ refs, prop, scope, send, flush }) => {
        let disposed = false
        let tracker: ScrollTrackerHandle | undefined

        flush(() => {
          // React 的祖先 ref 在子组件 layout effect 之后才附着；延到提交后的微任务再解析。
          scope.getWin().queueMicrotask(() => {
            if (disposed)
              return
            const resolve = (): void => {
              if (disposed || !tracker)
                return
              const height = resolveBackTopVisibilityHeight(prop('visibilityHeight'))
              send({ type: 'SCROLL.RESOLVE', visible: tracker.metrics().top >= height })
            }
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
