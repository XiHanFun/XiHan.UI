/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PositionResult, Transition, VirtualAnchor } from '@xihan-ui/core'
import type { TooltipGroup } from './tooltip.group'
import type { TooltipAnchor, TooltipRefs, TooltipSchema } from './tooltip.types'
import { requireOverlayKit, setTimeoutEffect, setup } from '@xihan-ui/core'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { positiveOr } from '../shared/number'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_ANCHORED, overlayPositioningOptions, overlayPositionOptions } from '../shared/overlay/overlay'
import { setupLayerTransaction, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { linkDescription, unlinkDescription } from './tooltip.delegate'
import { pageTooltipGroup } from './tooltip.group'

/** 没传 placement 时浮层交给定位引擎的落点。 */
export const TOOLTIP_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_ANCHORED

const { createMachine } = setup<TooltipSchema>()

/** 悬停进入到展开的默认等待毫秒。 */
const OPEN_DELAY = 150
/** 悬停移出到收起的默认等待毫秒。 */
const CLOSE_DELAY = 100
/** 跳过等待的默认窗口毫秒：另一个提示开着或刚收起不到这么久时，下一个直接接替。 */
const SKIP_DELAY = 300

/** 跳过等待的窗口归一：没给取缺省，非有限数与负数按不参与接替处理。 */
function resolveSkipDelay(ms: number | undefined): number {
  return positiveOr(ms ?? SKIP_DELAY, 0)
}

/** 所在的提示组：Provider 注入的那一组，没有 Provider 时归页面级的那一组。 */
function groupOf(refs: { get: <K extends keyof TooltipRefs>(key: K) => TooltipRefs[K] }): TooltipGroup {
  return refs.get('group') ?? pageTooltipGroup
}

/** 两项延时的取值顺序：提示自己写的 > 所在组给的缺省 > 内建缺省。 */
function delayOf(own: number | undefined, group: TooltipGroup, key: 'openDelay' | 'closeDelay'): number {
  return own ?? group.defaults()[key] ?? (key === 'openDelay' ? OPEN_DELAY : CLOSE_DELAY)
}

/** 接替窗口同样先看提示自己，再看所在组，最后取内建缺省。 */
function skipDelayOf(own: number | undefined, group: TooltipGroup): number {
  return resolveSkipDelay(own ?? group.defaults().skipDelay)
}

// 展开态收起：受控只发意图、停在原地等宿主写回；非受控直接落到 closed 并一并通知。
const CLOSE_FROM_OPEN: Array<Transition<TooltipSchema>> = [
  { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
  { target: 'closed', actions: ['invokeOnClose'] },
]

// 收起等待态被立即打断：受控退回 visible.open（浮层保持可见）等宿主写回，非受控直接落到 closed。
const CLOSE_FROM_CLOSING: Array<Transition<TooltipSchema>> = [
  { guard: 'isOpenControlled', target: 'visible.open', actions: ['invokeOnClose'] },
  { target: 'closed', actions: ['invokeOnClose'] },
]

// 立即展开：disabled 落回 closed（顺带撤销正在跑的展开等待）；受控只发意图并落回 closed，
// 等宿主写回 open；非受控直接落到 open 并一并通知。
// 展开来源要记进 context：聚焦打开的提示不被一次纯鼠标移出收走。
function openNow(mark: 'markFocusOpened' | 'clearFocusOpened'): Array<Transition<TooltipSchema>> {
  return [
    { guard: 'isDisabled', target: 'closed' },
    { guard: 'isOpenControlled', target: 'closed', actions: [mark, 'assignAnchor', 'syncInstant', 'invokeOnOpen'] },
    { target: 'visible.open', actions: [mark, 'assignAnchor', 'syncInstant', 'invokeOnOpen'] },
  ]
}

const OPEN_FROM_FOCUS = openNow('markFocusOpened')
const OPEN_FROM_POINTER = openNow('clearFocusOpened')

// 受控时用户事件只发意图、不自改状态；宿主写回 open 后由 watch 派发 CONTROLLED.* 无条件回写。
// 延时与定位是本机器独有的副作用。
export const tooltipMachine = createMachine({
  name: 'tooltip',
  context: ({ cell, prop }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 记住这次是被聚焦打开的：聚焦态的提示不该被一次纯鼠标移出收走
    focusOpened: cell<boolean>(() => ({ defaultValue: false })),
    instant: cell<boolean>(() => ({ defaultValue: false })),
    anchor: cell<TooltipAnchor | null>(() => ({ defaultValue: null })),
    // 首帧即展开也算展开过：lazyMount 下内容照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    group: null,
    cursor: null,
    reanchor: null,
    hovered: null,
    pressed: null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'visible' : 'closed'),
  // Layer 与消解资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer'],
  watch: ({ track, prop, action }) => track([() => prop('open')], () => action(['syncOpen'])),
  // 跟随鼠标：指针在 trigger 上移动时记下落点，展开态下按新落点重算一轮；其余状态只记不算
  on: {
    'POINTER.MOVE': { actions: ['trackCursor'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 悬停先进等待态，到点才展开，避免指针路过就闪一堆提示
        'POINTER.ENTER': [
          { guard: 'isDisabled' },
          { target: 'opening', actions: ['trackCursor', 'assignAnchor'] },
        ],
        // 聚焦与命令式展开都不走延时
        'FOCUS': OPEN_FROM_FOCUS,
        'OPEN': OPEN_FROM_POINTER,
        'CONTROLLED.OPEN': { target: 'visible.open' },
      },
    },
    // 等待展开：悬停后到点（openDelay，热窗口内几乎立刻）才展开；期间离开、按下、Escape 都只是撤销等待
    opening: {
      effects: ['waitForOpenDelay'],
      on: {
        'after.openDelay': OPEN_FROM_POINTER,
        // 委托模式下等待期内指针挪到另一个锚点：换锚点，等待照旧
        'POINTER.ENTER': { actions: ['assignAnchor'] },
        'FOCUS': OPEN_FROM_FOCUS,
        // 等待期内的命令式展开与 closed 态一致，立即展开
        'OPEN': OPEN_FROM_POINTER,
        // 等待期内离开/按下/Escape/命令关闭只是撤销等待：对外从未展开过，不发通知
        'POINTER.LEAVE': { target: 'closed' },
        'POINTER.DOWN': { target: 'closed' },
        'ESCAPE': { target: 'closed' },
        'CLOSE': { target: 'closed' },
        'CONTROLLED.OPEN': { target: 'visible.open' },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
    // 复合态：两个子态下浮层都可见，定位挂在这一层，指针在两态间来回不重挂
    visible: {
      initial: 'open',
      entry: ['markOpened'],
      effects: ['trackPosition', 'trackGroup', 'trackDescription'],
      exit: ['clearInstant'],
      on: {
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
      states: {
        // 展开中：指针移出进入 closing 等待收起；失焦、Escape、按下、命令关闭则直接收起
        open: {
          on: {
            // 委托模式下指针或焦点挪到另一个锚点：提示直接换过去，不等延时、不重播进场
            'POINTER.ENTER': { guard: 'hasAnchor', actions: ['clearFocusOpened', 'assignAnchor'] },
            'FOCUS': { guard: 'hasAnchor', actions: ['markFocusOpened', 'assignAnchor'] },
            // 移出先进等待态，指针在 trigger 与浮层之间穿行时不闪断。
            // 聚焦打开的提示例外，由 BLUR 负责收起（无 target 即消费掉事件、原地不动）
            'POINTER.LEAVE': [
              { guard: 'isFocusOpened' },
              { target: 'visible.closing' },
            ],
            'BLUR': CLOSE_FROM_OPEN,
            'ESCAPE': CLOSE_FROM_OPEN,
            'POINTER.DOWN': CLOSE_FROM_OPEN,
            'CLOSE': CLOSE_FROM_OPEN,
          },
        },
        // 收起等待：到点收起；期间回到锚点或重新聚焦就撤销收起
        closing: {
          effects: ['waitForCloseDelay'],
          on: {
            'after.closeDelay': CLOSE_FROM_CLOSING,
            // 等待期内回到锚点即撤销收起
            'POINTER.ENTER': { target: 'visible.open', actions: ['trackCursor', 'assignAnchor'] },
            'FOCUS': { target: 'visible.open', actions: ['assignAnchor'] },
            'BLUR': CLOSE_FROM_CLOSING,
            'ESCAPE': CLOSE_FROM_CLOSING,
            'POINTER.DOWN': CLOSE_FROM_CLOSING,
            'CLOSE': CLOSE_FROM_CLOSING,
            'CONTROLLED.OPEN': { target: 'visible.open' },
          },
        },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<TooltipSchema>(),
      isDisabled: ({ prop }) => !!prop('disabled'),
      isFocusOpened: ({ context }) => context.get('focusOpened'),
      hasAnchor: ({ event }) => {
        const e = event.current()
        return (e.type === 'POINTER.ENTER' || e.type === 'FOCUS') && e.anchor !== undefined
      },
    },
    actions: {
      // 悬停型浮层的专有出口：指针移开等到点算 hover，失焦与消解层的层外聚焦同属层外交互，按下触发器是用户亲手收的
      ...controlledOpenActions<TooltipSchema>({
        reason: true,
        // 补充关闭来源：计时到点记为 hover，失焦记为层外交互，按下触发器记为 close-trigger
        extra: (event) => {
          if (event.type === 'after.closeDelay')
            return 'hover'
          if (event.type === 'BLUR')
            return 'interact-outside'
          if (event.type === 'POINTER.DOWN')
            return 'close-trigger'
          return undefined
        },
      }),
      clearOpenedAtMount,
      markOpened,
      markFocusOpened: ({ context }) => context.set('focusOpened', true),
      clearFocusOpened: ({ context }) => context.set('focusOpened', false),
      // 热窗口内打开即接替：不播进场。打开那一刻判，收起即清
      syncInstant: ({ context, prop, scope, refs }) => {
        const group = groupOf(refs)
        context.set('instant', group.isWarm(scope.id, skipDelayOf(prop('skipDelay'), group)))
      },
      clearInstant: ({ context }) => context.set('instant', false),
      // 委托模式：事件带着锚点来时记下它，换了元素就按新锚点重挂一轮定位
      assignAnchor: ({ context, event, refs }) => {
        const e = event.current()
        if ((e.type !== 'POINTER.ENTER' && e.type !== 'FOCUS') || !e.anchor)
          return
        const previous = context.get('anchor')
        context.set('anchor', e.anchor)
        // 换了锚点元素：按新锚点重挂一轮定位
        if (previous?.el !== e.anchor.el)
          refs.get('reanchor')?.()
      },
      // 只记指针的落点：触屏没有悬停落点，锚回 trigger；没带落点的进入（指针移进浮层）不动已记的那一点
      trackCursor: ({ refs, prop, event }) => {
        const e = event.current()
        // 只有开了跟随鼠标才记指针落点
        if ((e.type !== 'POINTER.ENTER' && e.type !== 'POINTER.MOVE') || !prop('followCursor'))
          return
        // 触屏没有悬停落点：清掉，锚回 trigger；有坐标就记下；都没有就不动
        if (e.pointerType === 'touch')
          refs.set('cursor', null)
        else if (e.point)
          refs.set('cursor', { x: e.point.x, y: e.point.y })
        else
          return
        refs.get('reanchor')?.()
      },
    },
    effects: {
      // 热窗口内（另一个提示开着或刚收起）不等：下一拍即展开
      waitForOpenDelay: ({ prop, send, scope, refs }) => {
        const group = groupOf(refs)
        return setTimeoutEffect(
          () => send({ type: 'after.openDelay' }),
          group.isWarm(scope.id, skipDelayOf(prop('skipDelay'), group)) ? 0 : delayOf(prop('openDelay'), group, 'openDelay'),
        )
      },
      waitForCloseDelay: ({ prop, send, refs }) =>
        setTimeoutEffect(() => send({ type: 'after.closeDelay' }), delayOf(prop('closeDelay'), groupOf(refs), 'closeDelay')),
      // 引擎经 refs 注入；缺引擎或缺元素时静默跳过，状态转移不受影响。
      // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着；
      // 必须等 DOM 落定再挂：进入展开态这一刻 content 还带 hidden、高度为 0，算出的坐标会错位
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        engine: refs.get('position'),
        flush,
        clear: () => context.set('position', null),
        // 跟随鼠标时指针每挪一下就按新落点重挂一轮
        onSchedule: schedule => refs.set('reanchor', schedule),
        // 解析定位锚点：跟随鼠标（指针打开）时是钉在指针上的虚拟点，委托模式是当前锚点，否则是 trigger
        getAnchor: () => {
          // 跟随鼠标只跟指针打开的那一次：聚焦打开没有指针落点、触屏落点已清空，这两种锚回 trigger
          if (prop('followCursor') && !context.get('focusOpened') && refs.get('cursor')) {
            const anchor: VirtualAnchor = {
              // 零尺寸矩形钉在指针上：每次量都读最新的落点
              getBoundingClientRect: () => {
                const point = refs.get('cursor') ?? { x: 0, y: 0 }
                return { x: point.x, y: point.y, width: 0, height: 0 }
              },
            }
            return anchor
          }
          // 委托模式锚在当前锚点上；还没有锚点（命令式打开）时锚回容器
          const anchor = prop('delegate') ? context.get('anchor') : null
          return anchor?.el ?? refs.get('getAnchorEl')()
        },
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => ({
          ...overlayPositionOptions({
            placement: prop('placement') ?? TOOLTIP_DEFAULT_PLACEMENT,
            offset: prop('offset') ?? OVERLAY_OFFSET,
            dir: prop('dir'),
            arrow: true,
          }),
          // 作者写了的翻面开关与碰撞边界原样交给引擎
          ...overlayPositioningOptions({ crossOffset: prop('crossOffset'), flip: prop('flip'), boundary: prop('boundary') }),
        }),
        onResult: result => context.set('position', result),
      }),
      /**
       * 委托模式下提示文字与锚点的名字不同时，锚点的 aria-describedby 引用 text 部件；换锚点时挪过去，收起时撤掉。
       * 文字与名字相同就不引用，读屏不念两遍；shortcut 部件从不进描述，快捷键由锚点自己的 aria-keyshortcuts 报。
       */
      trackDescription: ({ context, prop, scope, track }) => {
        const { text: id } = scope.ids('tooltip', 'text')
        let linked: Element | null = null
        // 对齐 aria-describedby：只有文字与名字不同的锚点才引用 text，换了锚点就挪过去
        const sync = (): void => {
          const anchor = prop('delegate') ? context.get('anchor') : null
          const next = anchor?.described ? anchor.el : null
          // 引用对象没变就不动；变了先撤旧的、再挂新的
          if (next === linked)
            return
          if (linked)
            unlinkDescription(linked, id)
          if (next)
            linkDescription(next, id)
          linked = next
        }
        sync()
        track([context.dep('anchor')], sync)
        return () => {
          // 清理：撤掉当前引用
          if (linked)
            unlinkDescription(linked, id)
        }
      },
      /** 露面即登记进所在组的热窗口：组里别的开着的提示随之收起；收起时撤下并记下收起时刻。 */
      trackGroup: ({ scope, send, refs }) => groupOf(refs).join(scope.id, () => send({ type: 'CLOSE', src: 'hover' })),
      /** 浮层退场完成前保留原栈位；关闭后不再响应消解，不建焦点域、不锁滚动。 */
      trackLayer: ({ refs, send, flush, state, track }) => trackPresenceResources({
        presence: () => refs.get('presence'),
        open: () => state.matches('visible'),
        track,
        // 展开时建层与消解层，释放时一并撤掉
        acquire: () => {
          const config = refs.get('config')
          const registerLayer = refs.get('registerLayer')
          // 无 DOM 环境（纯逻辑测试 / SSR）：状态机照常转移，不挂副作用
          if (!config || !registerLayer)
            return undefined

          return setupLayerTransaction(registerLayer, (layer, defer) => {
            // trackPresenceResources 的闸门放行之后才走到这里，按需块已经到了
            const dismiss = requireOverlayKit().createDismissLayer({
              config,
              layer,
              // 已进入退场（不在 visible）：不再响应 Escape
              onEscapeKeyDown: (event) => {
                if (!state.matches('visible'))
                  event.preventDefault()
              },
              // 已进入退场：不再响应层外交互
              onInteractOutside: (event) => {
                if (!state.matches('visible'))
                  event.preventDefault()
              },
              // 消解请求：仍在展开才转成 ESCAPE 或层外交互的 CLOSE
              onDismiss: (reason) => {
                if (state.matches('visible'))
                  send(reason === 'escape-key' ? { type: 'ESCAPE' } : { type: 'CLOSE', src: 'interact-outside' })
              },
            })
            defer(() => dismiss.dispose())
          }, { registry: config.layerRegistry, flush })
        },
      }),
    },
  },
})
