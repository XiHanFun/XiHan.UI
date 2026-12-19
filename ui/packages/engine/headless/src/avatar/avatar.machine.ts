/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { AvatarSchema } from './avatar.types'
import { setTimeoutEffect, setup } from '@xihan-ui/core'
import { beginImageSwap, endImageSwap } from '../shared/dom/image-swap'
import { trackPartPresence } from '../shared/dom/part-presence'

const { createMachine } = setup<AvatarSchema>()

/** 回退内容露面前的等待（毫秒），属性 fallbackDelay 的缺省值。 */
export const AVATAR_FALLBACK_DELAY = 300

/** 回退内容该不该露面：载好了不露；失败或没有 src 立即露；载入中等过了 fallbackDelay 才露。 */
export function avatarFallbackVisible(status: AvatarSchema['state'], fallbackDue: boolean): boolean {
  // 图片已载好：回退内容撤下
  if (status === 'loaded')
    return false
  // 加载失败或没有来源：回退内容立即露面
  if (status === 'error')
    return true
  return fallbackDue
}

// 状态由 <img> 的 load / error 事件驱动
export const avatarMachine = createMachine({
  name: 'avatar',
  context: ({ cell }) => ({
    shownSrc: cell<string | null>(() => ({ defaultValue: null })),
    fallbackDue: cell<boolean>(() => ({ defaultValue: false })),
    fallbackRendered: cell<boolean>(() => ({ defaultValue: false })),
  }),
  // 首帧停在 idle，来源决议推迟到宿主提交一帧之后
  initialState: () => 'idle',
  effects: ['trackFallbackPresence', 'releaseSwap'],
  watch: ({ track, prop, action }) => track([() => prop('src')], () => action(['syncSrc'])),
  // 换图在任意状态都重走一轮
  on: {
    // 换图（或首次决议）：有 src 进 loading，没有 src 直接进 error；换图时先在节点后放旧图替身
    'SRC.CHANGE': [
      { guard: 'hasSrc', target: 'loading', actions: ['beginSwap'] },
      { target: 'error', actions: ['beginSwap'] },
    ],
    'FALLBACK.DUE': { actions: ['markFallbackDue'] },
    'FALLBACK.RENDERED': { actions: ['setFallbackRendered'] },
  },
  states: {
    // 初始：来源决议推迟一拍；此刻若图已就绪，load / error 事件照常处理
    idle: {
      effects: ['resolveSrc', 'waitFallbackDelay'],
      // 决议落地前图片已就绪（缓存命中）时不丢事件
      on: {
        'IMAGE.LOAD': { target: 'loaded' },
        'IMAGE.ERROR': { target: 'error' },
      },
    },
    loading: {
      // 通知写在 entry，重复回写同一 src 不重复通知
      entry: ['invokeLoading'],
      effects: ['waitFallbackDelay'],
      on: {
        'IMAGE.LOAD': { target: 'loaded' },
        'IMAGE.ERROR': { target: 'error' },
      },
    },
    // 图已载好：通知、记下这张图的来源，并撤掉旧图替身
    loaded: {
      entry: ['invokeLoaded', 'rememberSrc', 'endSwap'],
    },
    // 加载失败与没有 src 共用此落点
    error: {
      entry: ['invokeError', 'endSwap'],
    },
  },
  implementations: {
    guards: {
      hasSrc: ({ prop }) => !!prop('src'),
    },
    actions: {
      /**
       * 换图开始：上一回载好过、又换了一张时，在图片节点后面放一张旧图的替身盖着，新图载好或失败时再淡出。
       * 不靠 DOM 里此刻的 src：React 的宿主可能已经换上了新的
       */
      beginSwap: ({ context, prop, scope }) => {
        const previous = context.get('shownSrc')
        // 上一回载好过一张不同的图：放旧图替身盖着
        if (previous && previous !== prop('src'))
          beginImageSwap(scope, scope.getById<HTMLImageElement>(scope.partId('avatar', 'image')), previous)
      },
      rememberSrc: ({ context, prop }) => context.set('shownSrc', prop('src') ?? null),
      // 收尾换图：撤掉旧图替身
      endSwap: ({ context, scope, state }) => {
        // 落在 error：不再有「上一张载好的图」可换
        if (state.matches('error'))
          context.set('shownSrc', null)
        endImageSwap(scope)
      },
      invokeLoading: ({ prop }) => prop('onStatusChange')?.({ status: 'loading' }),
      invokeLoaded: ({ prop }) => prop('onStatusChange')?.({ status: 'loaded' }),
      invokeError: ({ prop }) => prop('onStatusChange')?.({ status: 'error' }),
      syncSrc: ({ send }) => send({ type: 'SRC.CHANGE' }),
      markFallbackDue: ({ context }) => context.set('fallbackDue', true),
      // 记下回退内容的退场是否播完
      setFallbackRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'FALLBACK.RENDERED')
          context.set('fallbackRendered', e.rendered)
      },
    },
    effects: {
      /** 卸载时撤掉还没播完的旧图替身。 */
      releaseSwap: ({ scope }) => () => endImageSwap(scope, true),
      /** 载入中的回退内容等过 fallbackDelay 才露面；等过一次就一直算过。 */
      waitFallbackDelay: ({ context, prop, send }) => {
        // 已经等过一次：不再重复等
        if (context.get('fallbackDue'))
          return
        const delay = prop('fallbackDelay') ?? AVATAR_FALLBACK_DELAY
        // 延迟为 0 或负数：立即算到期
        if (!(delay > 0)) {
          send({ type: 'FALLBACK.DUE' })
          return
        }
        return setTimeoutEffect(() => send({ type: 'FALLBACK.DUE' }), delay)
      },
      /** 回退内容露面即刻显出；图片载好后先淡出（与图片淡入交叉），播完才写 hidden。 */
      trackFallbackPresence: ({ state, context, scope, send, track, flush }) => trackPartPresence({
        scope,
        id: scope.partId('avatar', 'fallback'),
        open: () => avatarFallbackVisible(state.get(), context.get('fallbackDue')),
        track,
        flush,
        onRenderedChange: rendered => send({ type: 'FALLBACK.RENDERED', rendered }),
      }),
      // 推迟到宿主提交一帧之后再决议，离开 idle 后回调作废
      resolveSrc: ({ send, flush }) => {
        let disposed = false

        flush(() => {
          // 离开 idle 后回调作废
          if (!disposed)
            send({ type: 'SRC.CHANGE' })
        })

        return () => {
          disposed = true
        }
      },
    },
  },
})
