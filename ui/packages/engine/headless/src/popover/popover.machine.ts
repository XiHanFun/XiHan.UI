/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PositionResult } from '@xihan-ui/core'
import type { OverlayRelease } from '../shared/overlay/overlay-shell'
import type { PopoverPressedPart, PopoverSchema } from './popover.types'
import { DIAGNOSTIC_CODES, reportDiagnostic, requireOverlayKit, setup, warn } from '@xihan-ui/core'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { trackExternalAnchorAria } from '../shared/overlay/external-anchor'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_ANCHORED, overlayAnchorElement, overlayPositioningOptions, overlayPositionOptions } from '../shared/overlay/overlay'
import { createModalLayerResources, overlayCloseOnDismiss, setupLayerTransaction, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { popoverAnatomy } from './popover.anatomy'

/** 没传 placement 时浮层交给定位引擎的落点。 */
export const POPOVER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_ANCHORED

const { createMachine } = setup<PopoverSchema>()

// 选择器写错时不让异常穿出焦点域的重试回调，回 null 走 Tab 序列
function queryInContent(content: HTMLElement | null, selector: string): HTMLElement | null {
  // content 还没挂上：没有可查的
  if (!content)
    return null
  // 按作者给的选择器在 content 里找；选择器写错会抛异常，报告警并当作没找到
  try {
    return content.querySelector<HTMLElement>(selector)
  }
  catch {
    warn(false, `popover: initialFocus 不是合法的选择器：${selector}`)
    return null
  }
}

/** 气泡机器：closed 与 open 两个状态；受控时用户操作只发意图回调，位置、层与焦点域由 effects 持有。 */
export const popoverMachine = createMachine({
  name: 'popover',
  context: ({ cell, prop }) => ({
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 关闭时是否把焦点归还触发器；Tab 与层外交互关闭时让出，其余出口归还
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    // 按压通道：正被按住的那颗按钮，与开合无关
    pressed: cell<PopoverPressedPart | null>(() => ({ defaultValue: null })),
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算打开过：lazyMount 下内容照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    syncModalResources: null,
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    getInitialFocusEl: () => null,
    reanchor: null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 层、焦点域和模态资源由机器持有；逻辑关闭后继续保留到 Presence 完成真实退场。
  // 外部锚点上的读屏属性跟着展开态与 anchor 走，同样常驻。
  effects: ['trackLayer', 'trackAnchorAria'],
  // 受控（open prop 给定）时，用户事件只发意图回调、不自改状态；宿主写回 open 后
  // 由此 watch 追踪 open 变化，派发影子事件 CONTROLLED.* 无条件回写状态。
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    track([() => prop('modal')], () => action(['syncModalResources']))
    // 展开途中转为禁用：收起（受控时只发意图）
    track([() => prop('disabled')], () => action(['closeWhenDisabled']))
    // 展开期间换了外部锚点：定位跟着重挂，层与焦点域原地不动
    track([() => prop('anchor')], () => action(['reanchor']))
  },
  // 按压通道：trigger 与 close-trigger 都不受开合状态影响，两个状态都认 PRESS.*
  on: {
    'PRESS.START': { actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // 收起态：OPEN 与 TOGGLE 的候选依次为「禁用则不动」「受控则只发意图」「否则转到 open 并通知」
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 禁用 → 不展开；受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isDisabled' },
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setReturnFocus', 'invokeOnOpen'] },
        ],
        // TOGGLE 与 OPEN 候选相同：禁用不动；受控只发打开意图；否则转到 open 并通知
        'TOGGLE': [
          { guard: 'isDisabled' },
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // 展开态：进入时记下已打开过，定位随之开始，退出时松开按压
    open: {
      entry: ['markOpened'],
      // 定位只服务于逻辑展开；行为层另由顶层效应保留到真实退场结束。
      effects: ['trackPosition'],
      // 收起即松开：按住 Enter 关掉浮层，里面那颗按钮随内容一起藏起，不会再来 keyup 或 blur
      exit: ['releasePress'],
      on: {
        // 收起请求：受控只发关闭意图，等宿主写回 open；非受控转到 closed 并通知
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 与 CLOSE 同样的两条候选：受控只发意图，否则转到 closed
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<PopoverSchema>(),
      isDisabled: ({ prop }) => !!prop('disabled'),
    },
    actions: {
      ...controlledOpenActions<PopoverSchema>({ reason: true }),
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
      releasePress: ({ context }) => context.set('pressed', null),
      clearOpenedAtMount,
      markOpened,
      // Tab 与层外交互是「焦点已经去别处了」，再抢回触发器会把用户拽回来；其余出口一律归还
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside')
        context.set('returnFocus', !handedOff)
      },
      syncModalResources: ({ refs }) => refs.get('syncModalResources')?.(),
      reanchor: ({ refs }) => refs.get('reanchor')?.(),
      // 展开途中被禁用：请求收起（受控时只发意图）
      closeWhenDisabled: ({ prop, state, send }) => {
        if (prop('disabled') && state.get() === 'open')
          send({ type: 'CLOSE' })
      },
    },
    effects: {
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读。
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 无引擎（纯逻辑测试 / 无布局环境 / SSR）：不定位，其余照常
        engine: refs.get('position'),
        // 必须等 DOM 落定再挂：进入展开态这一刻 content 仍带 hidden，量到的浮层尺寸为 0。
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        // anchor 变了由 watch 调这个句柄重挂一轮
        onSchedule: schedule => refs.set('reanchor', schedule),
        // 锚点优先取 anchor 属性，没有再取 trigger 部件；两者都没有时报警告并返回 null
        getAnchor: () => {
          const anchor = prop('anchor') ?? refs.get('getAnchorEl')()
          // 既没给 anchor 也找不到 trigger：浮层无处可锚，报一条警告
          if (!anchor) {
            reportDiagnostic({
              code: DIAGNOSTIC_CODES.overlayMissingAnchor,
              level: 'warn',
              scope: popoverAnatomy.name,
              message: '浮层展开了却没有锚点：既没给 anchor，也找不到 trigger 部件。'
                + '渲染一个 trigger，或者把打开它的按钮交给 anchor',
            })
          }
          return anchor
        },
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => ({
          ...overlayPositionOptions({
            placement: prop('placement') ?? POPOVER_DEFAULT_PLACEMENT,
            offset: prop('offset') ?? OVERLAY_OFFSET,
            dir: prop('dir'),
            arrow: true,
            size: true,
          }),
          // 作者写了的翻面开关与碰撞边界原样交给引擎
          ...overlayPositioningOptions({ crossOffset: prop('crossOffset'), flip: prop('flip'), boundary: prop('boundary') }),
        }),
        onResult: result => context.set('position', result),
      }),
      // 外部锚点上的 aria-haspopup / aria-expanded / aria-controls：展开期间写上，收起或换锚点时还原。
      // 虚拟锚点只给得出矩形，没有节点可写
      trackAnchorAria: ({ prop, state, scope, track }) => trackExternalAnchorAria({
        anchor: () => overlayAnchorElement(prop('anchor')),
        open: () => state.get() === 'open',
        haspopup: 'dialog',
        controls: () => scope.ids('popover', 'content').content,
        track,
      }),
      // 层、消解层、焦点域与模态资源共用一轮生命周期；关闭后等 Presence 真退场再逆序释放。
      trackLayer: ({ refs, prop, send, context, flush, state, track }) => {
        const config = refs.get('config')
        const registerLayer = refs.get('registerLayer')
        // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
        if (!config || !registerLayer)
          return undefined

        let reactivateFocus: (() => void) | undefined
        let returnFocusNow: (() => void) | undefined
        let revealBackgroundNow: ((then?: () => void) => void) | undefined
        const acquire = (): OverlayRelease => setupLayerTransaction(registerLayer, (layer, defer, run) => {
          const kit = requireOverlayKit()
          const dismiss = kit.createDismissLayer({
            config,
            layer,
            // 退场期间层仍在栈里充当屏障，但不再重复发关闭意图。
            onEscapeKeyDown: (event) => {
              // 已进入退场，或作者关了 Escape 收起：拦下这次消解
              if (state.get() !== 'open' || !(prop('closeOnEscape') ?? true))
                event.preventDefault()
            },
            // 层外交互：已进入退场，或作者关了层外收起时拦下，否则交给 onDismiss 请求收起
            onInteractOutside: (event) => {
              // 条件同上：退场中或作者关闭了层外收起就拦下
              if (state.get() !== 'open' || !(prop('closeOnInteractOutside') ?? true))
                event.preventDefault()
            },
            onDismiss: overlayCloseOnDismiss(send),
          })
          defer(() => dismiss.dispose())

          const focus = kit.createFocusScope({
            config,
            layer,
            flush,
            // 每次读最新 ref，容器晚一拍就位也能命中
            container: () => refs.get('getContentEl')(),
            // 非模态浮层不陷焦点也不回绕：Tab 能走出去，走出去即由消解层判定是否关闭
            trapped: () => (prop('modal') ?? false) && state.get() === 'open',
            loop: () => prop('modal') ?? false,
            // 作者给了选择器先按它在 content 里找；没给或没找到时交回 getInitialFocusEl：
            // 缺省返回 null，落点仍由焦点域的 Tab 序列探测决定；浮层里排着集合的组合件填这一条把落点收口。
            // 每次求值都现查，content 仍带 hidden 的那一帧返回 null，焦点域会自行重试到 DOM 就位
            initialFocus: () => {
              const selector = prop('initialFocus')
              const found = selector === undefined ? null : queryInContent(refs.get('getContentEl')(), selector)
              return found ?? refs.get('getInitialFocusEl')()
            },
            // 作者关掉归还就一律不还；开着时 Tab 与层外交互收起也不还（焦点已经去别处了）
            restoreFocus: () => (prop('restoreFocus') ?? true) && context.get('returnFocus'),
            // 归还落点显式给锚点：指针打开那一刻焦点未必真在它身上（Safari 点按不给按钮焦点），
            // 靠焦点域的创建前快照会把 Escape 之后的 Tab 起点丢到 body 上。给了元素锚点就还给它，
            // 虚拟锚点接不了焦点，还给 trigger；两者都没有时回落到快照
            restoreTarget: () => overlayAnchorElement(prop('anchor')) ?? refs.get('getAnchorEl')(),
          })
          reactivateFocus = focus.reactivate
          returnFocusNow = focus.returnFocus
          defer(() => {
            // 句柄仍是本轮登记的才清，免得误清新一轮登记的
            if (reactivateFocus === focus.reactivate)
              reactivateFocus = undefined
            // 同上，只清本轮登记的
            if (returnFocusNow === focus.returnFocus)
              returnFocusNow = undefined
            focus.dispose()
          })

          const getContentEl = refs.get('getContentEl')
          const modalResources = createModalLayerResources({
            config,
            layer,
            enabled: () => prop('modal') ?? false,
            // 内嵌浮层通常 portal 到 body；栈中位于本层之上的节点必须与当前 content 一起保留。
            targets: () => [
              getContentEl(),
              ...config.layerRegistry.elementsAbove(layer),
            ].filter(Boolean) as Element[],
            flush,
            run,
          })
          defer(modalResources.dispose)
          revealBackgroundNow = modalResources.reveal
          defer(() => {
            // 同上，只清本轮登记的
            if (revealBackgroundNow === modalResources.reveal)
              revealBackgroundNow = undefined
          })
          // 按当前 modal 属性同步模态资源（背景失活、滚动锁）；只在展开态执行
          const syncModalResources = (): void => {
            // 退场期间冻结关闭那一刻的模态策略；重开或展开中变更时再同步。
            if (state.get() === 'open')
              modalResources.sync()
          }
          refs.set('syncModalResources', syncModalResources)
          defer(() => {
            // 同上，只清本轮登记的
            if (refs.get('syncModalResources') === syncModalResources)
              refs.set('syncModalResources', null)
          })
          syncModalResources()
        }, { registry: config.layerRegistry, flush })

        // 层、消解层、焦点域与模态资源共用一份租约：展开时至多建一次，退场播完才释放，退场途中重开原样复用
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => {
            const release = acquire()
            return Object.assign(() => release(), {
              // 关闭时交接焦点：内容随即 inert，资源要留到退场播完，焦点不能跟着等。先撤下背景失活再归还，
              // 焦点不落进还对读屏藏着的背景（见 createModalLayerResources.reveal）
              returnFocus: () => {
                // 有模态背景要先撤下失活再归还焦点，没有就直接归还
                if (revealBackgroundNow)
                  revealBackgroundNow(returnFocusNow)
                else
                  returnFocusNow?.()
              },
              reactivate: () => reactivateFocus?.(),
              // 退场播完后等开在本层里的层（比如内容里一颗按钮的提示）先退栈再释放
              nested: release.nested,
            })
          },
          // 关闭时撤下的背景失活在重开时补回
          onReopen: () => refs.get('syncModalResources')?.(),
          // 退场播完、层与焦点域都释放之后再通知：作者在这里做的清理不会撞上还没撤的资源
          onReleased: () => prop('onExitComplete')?.(),
          flush,
          scope: config.scope,
        })
      },
    },
  },
})
