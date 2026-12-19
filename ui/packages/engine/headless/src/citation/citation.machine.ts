/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { OverlayCloseReason, Params, PositionResult, Scope } from '@xihan-ui/core'
import type { CloseEventLike, CloseReasonExtra } from '../shared/overlay/close-reason'
import type { CitationSchema, CitationTriggerTarget } from './citation.types'
import { setTimeoutEffect, setup } from '@xihan-ui/core'
import { positiveOr } from '../shared/number'
import { closeReasonOf } from '../shared/overlay/close-reason'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_ANCHORED, overlayPositionOptions } from '../shared/overlay/overlay'
import { dismissCloseSrc, trackOverlayLayer, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { citationAnatomy } from './citation.anatomy'

const { createMachine } = setup<CitationSchema>()

/** hover 档没传 placement 时卡片交给定位引擎的落点。 */
export const CITATION_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_ANCHORED

/** hover 档：指针停在引用上到卡片出现的缺省等待毫秒，与悬停卡片、文字提示一致。 */
const OPEN_DELAY = 700
/** hover 档：指针离开到收起的缺省等待毫秒。 */
const CLOSE_DELAY = 300
/** hover 档：卡片刚收起的这么久里，指向另一处引用直接接替。 */
const SKIP_DELAY = 300

/** 某份预览的 id：连接层按它发 id，机器按它找节点量高度、等退场。 */
export function citationPreviewId(scope: Scope, sourceId: string): string {
  return scope.partId(citationAnatomy.name, `preview:${sourceId}`)
}

/** 来源条目按钮的 id：从来源列表打开的预览以它为锚点。 */
export function citationSourceLinkId(scope: Scope, sourceId: string): string {
  return scope.partId(citationAnatomy.name, `source-link:${sourceId}`)
}

/**
 * 预览内容区的高度：滚动高度扣掉此刻的上下内缩。展开动画的首帧内缩是 0、滚动高度就是内容高度；
 * 静止时两边都带着内缩——两种情形算出来都是内容区本身的高度。没排版（收起、不在文档里）时量不到。
 */
function contentBlockSize(scope: Scope, node: HTMLElement): number | null {
  // 没排版（收起或不在文档里）：量不到
  if (!node.getClientRects().length)
    return null
  const style = scope.getComputedStyle(node)
  return node.scrollHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom)
}

/** hover 档的专有出口：指针离开等到点算 hover，焦点离开引用与卡片与消解层的层外聚焦同属层外交互。 */
const hoverCloseReason: CloseReasonExtra = event =>
  event.type === 'after.closeDelay' ? 'hover' : event.type === 'HOVER.BLUR' ? 'interact-outside' : undefined

/**
 * 开合落值并通知宿主：与受控 cell 的 onChange 同一判据——值真变了才发，受控时只发意图、状态等宿主写回。
 * 通知挪到这里而不挂在 cell 上，是因为收起要带上原因，而原因只在发起这一次开合的事件上。
 */
function commitOpen({ context, prop }: Pick<Params<CitationSchema>, 'context' | 'prop'>, open: boolean, reason?: OverlayCloseReason): void {
  // 值没变：不通知也不写
  if (context.get('open') === open)
    return
  context.set('open', open)
  prop('onOpenChange')?.(open ? { open } : { open, reason: reason ?? 'programmatic' })
}

/** 接替窗口归一：没给取缺省，非有限数与负数按不接替处理。 */
function resolveSkipDelay(ms: number | undefined): number {
  return positiveOr(ms ?? SKIP_DELAY, 0)
}

export const citationMachine = createMachine({
  name: 'citation',
  context: ({ prop, cell }) => ({
    activeSourceId: cell<string | null>(() => ({
      value: prop('activeSourceId'),
      defaultValue: prop('defaultActiveSourceId') ?? prop('sources')?.[0]?.sourceId ?? null,
      onChange: sourceId => prop('onActiveSourceChange')?.({ sourceId }),
    })),
    // 开合通知不挂在 cell 上，由 commitOpen 发：收起要带原因
    open: cell<boolean>(() => ({
      value: prop('open'),
      defaultValue: prop('defaultOpen') ?? false,
    })),
    focusedSourceId: cell<string | null>(() => ({ defaultValue: null })),
    activeAnchorIndex: cell<number | null>(() => ({ defaultValue: null })),
    activeTriggerId: cell<string | null>(() => ({ defaultValue: null })),
    // 首帧就露面的那一份：开着且是当前来源
    shownSourceId: cell<string | null>(() => ({
      defaultValue: (prop('open') ?? prop('defaultOpen') ?? false)
        ? prop('activeSourceId') ?? prop('defaultActiveSourceId') ?? prop('sources')?.[0]?.sourceId ?? null
        : null,
    })),
    leavingSourceId: cell<string | null>(() => ({ defaultValue: null })),
    moved: cell<boolean>(() => ({ defaultValue: false })),
    previewBlockSizes: cell<Readonly<Record<string, number>>>(() => ({ defaultValue: {} })),
    activeGroup: cell<readonly string[] | null>(() => ({ defaultValue: null })),
    pendingTarget: cell<CitationTriggerTarget | null>(() => ({ defaultValue: null })),
    focusHeld: cell<boolean>(() => ({ defaultValue: false })),
    closedAt: cell<number>(() => ({ defaultValue: Number.NEGATIVE_INFINITY })),
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    swapped: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    position: null,
    getFloatingEl: () => null,
  }),
  initialState: () => 'idle',
  // 悬停卡片的定位与消解层只在 hover 档、卡片开着时挂；inline 档两路都短路
  effects: ['trackPosition', 'trackLayer'],
  watch: ({ track, prop, action, context }) => {
    track([() => prop('disabled')], () => {
      // 禁用了：清掉来源列表里的焦点记录
      if (prop('disabled'))
        action(['clearFocus'])
    })
    // 露面的预览换了（开、关、换来源，含宿主受控写回）：旧的一份退场，新的一份展开
    track([context.dep('open'), context.dep('activeSourceId')], () => action(['syncPreview']))
  },
  on: {
    'CITATION.ACTIVATE': { target: 'idle', actions: ['clearPending', 'activateCitation'] },
    'SOURCE.ACTIVATE': { target: 'idle', actions: ['clearPending', 'activateSource'] },
    'SOURCE.OPEN': { actions: ['invokeSourceOpen'] },
    'SOURCE.FOCUS': { actions: ['setFocusedSource'] },
    'LIST.BLUR': { actions: ['clearFocus'] },
    'OPEN.SET': { target: 'idle', actions: ['clearPending', 'setOpen'] },
    'PREVIEW.MEASURED': { actions: ['setPreviewBlockSize'] },
    'PREVIEW.LEFT': { actions: ['clearLeaving'] },
    'GROUP.STEP': { actions: ['stepGroup'] },
    'DISMISS': { target: 'idle', actions: ['clearPending', 'clearFocusHeld', 'closeHover'] },
    // 焦点落到某处引用上：不走延时，当场打开并记下焦点在卡片这一侧
    'TRIGGER.FOCUS': { guard: 'isHoverMode', target: 'idle', actions: ['markFocusHeld', 'openTarget'] },
    'FLOATING.FOCUS': { guard: 'isHoverMode', target: 'idle', actions: ['markFocusHeld'] },
    'HOVER.BLUR': { guard: 'isHoverMode', target: 'idle', actions: ['clearFocusHeld', 'closeHover'] },
  },
  states: {
    // 空闲：卡片开着或收着，没有等待中的延时
    idle: {
      on: {
        // 指针进入某处引用：已在这一处就不动，卡片开着或刚收起不久就直接切过去，否则进入 opening 等延时
        'TRIGGER.ENTER': [
          // 卡片已开在这一处：什么也不做
          { guard: 'isSameTarget' },
          // 卡片开着或刚收起不久：直接切过去，不再等
          { guard: 'isWarm', actions: ['openTarget'] },
          // 冷启动：记下待开的目标，进入 opening 等 openDelay
          { target: 'opening', actions: ['setPending'] },
        ],
        // 指针离开
        'POINTER.LEAVE': [
          // 焦点还在卡片这一侧：卡片不收
          { guard: 'isFocusHeld' },
          // 卡片开着：进入 closing，等 closeDelay 后收起；没开着则忽略
          { guard: 'isVisible', target: 'closing' },
        ],
      },
    },
    // 等开卡片的延时中：到点开启待开目标
    opening: {
      // effect：进入时起一个 openDelay 的定时器，离开这个状态即清掉
      effects: ['waitForOpenDelay'],
      on: {
        'after.openDelay': { target: 'idle', actions: ['openPending'] },
        // 指针又移到另一处引用：只换待开目标，计时不重来
        'TRIGGER.ENTER': { actions: ['setPending'] },
        // 延时内指针就离开了：放弃，回到空闲
        'POINTER.LEAVE': { target: 'idle', actions: ['clearPending'] },
      },
    },
    // 等收卡片的延时中：到点收起
    closing: {
      // effect：进入时起一个 closeDelay 的定时器，离开这个状态即清掉
      effects: ['waitForCloseDelay'],
      on: {
        'after.closeDelay': { target: 'idle', actions: ['closeHover'] },
        // 指针回到卡片或当前那处引用：撤销收起；指向另一处引用：直接切过去
        'FLOATING.ENTER': { target: 'idle' },
        // 指针又进入某处引用：回到同一处就撤销收起；换到另一处就直接切过去
        'TRIGGER.ENTER': [
          // 回到当前这一处：撤销收起，回到空闲
          { guard: 'isSameTarget', target: 'idle' },
          // 另一处引用：当场切过去
          { target: 'idle', actions: ['openTarget'] },
        ],
      },
    },
  },
  implementations: {
    guards: {
      isHoverMode: ({ prop }) => prop('previewMode') === 'hover',
      isVisible: ({ context }) => context.get('open'),
      isFocusHeld: ({ context }) => context.get('focusHeld'),
      // 卡片开着，或最近一次收起离现在不到接替窗口
      isWarm: ({ context, prop }) => {
        // 卡片开着：算热
        if (context.get('open'))
          return true
        const skip = resolveSkipDelay(prop('skipDelay'))
        // 刚收起不久（在接替窗口内）：也算热，新卡片不再等延时
        return skip > 0 && Date.now() - context.get('closedAt') < skip
      },
      isSameTarget: ({ context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.ENTER' && context.get('open') && context.get('activeTriggerId') === e.target.triggerId
      },
    },
    actions: {
      /**
       * 露面的预览换了：旧的一份进退场、新的一份展开。
       * 宿主把这一帧提交出去之后，量下新露面那一份的内容区高度（展开从 0 长到它）；
       * 收起的那一份等它身上在播的退场动画播完才报「可以藏起」，没有可等的动画即刻报。
       */
      syncPreview: ({ context, prop, scope, send, flush }) => {
        const next = context.get('open') ? context.get('activeSourceId') : null
        const prev = context.get('shownSourceId')
        // 露面的预览没变：不用动
        if (prev === next)
          return
        // 标记已经发生过开合：之后的开合才播动画，首帧直接呈现
        context.set('moved', true)
        // hover 档卡片开着时换来源：卡片里就地换内容，旧的一份不播退场
        const swap = prop('previewMode') === 'hover' && prev != null && next != null
        context.set('swapped', swap)
        if (prev != null && !swap) {
          // 收起前量下内容区高度：此刻节点还是露面时的样子；宿主已先一步藏起时沿用展开时量下的那一版
          const node = scope.getById(citationPreviewId(scope, prev))
          const blockSize = node ? contentBlockSize(scope, node) : null
          if (blockSize != null)
            context.set('previewBlockSizes', { ...context.get('previewBlockSizes'), [prev]: blockSize })
          context.set('leavingSourceId', prev)
        }
        // 退场途中又露面：当场展开，不再等那一段退场
        if (next != null && context.get('leavingSourceId') === next)
          context.set('leavingSourceId', null)
        context.set('shownSourceId', next)

        const leaving = context.get('leavingSourceId')
        // 宿主提交这一帧之后再量：节点这时才在文档里
        flush(() => {
          // 露面的仍是这一份（这一帧里没又换掉）：量它的内容高度
          if (next != null && context.get('shownSourceId') === next) {
            const node = scope.getById(citationPreviewId(scope, next))
            const blockSize = node ? contentBlockSize(scope, node) : null
            // 量到了才报
            if (blockSize != null)
              send({ type: 'PREVIEW.MEASURED', sourceId: next, blockSize })
          }
          // 没有退场中的预览，或退场的已换成别的：不用等动画
          if (leaving == null || context.get('leavingSourceId') !== leaving)
            return
          const node = scope.getById(citationPreviewId(scope, leaving))
          const animations = node && typeof node.getAnimations === 'function'
            ? node.getAnimations().filter((animation) => {
                const end = animation.effect?.getComputedTiming().endTime
                return Number.isFinite(Number(end)) && Number(end) > 0 && animation.playState !== 'finished'
              })
            : []
          void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
            send({ type: 'PREVIEW.LEFT', sourceId: leaving })
          })
        })
      },
      // 记下量到的预览内容高度，展开动画从 0 长到它
      setPreviewBlockSize: ({ context, event }) => {
        const current = event.current()
        if (current.type === 'PREVIEW.MEASURED')
          context.set('previewBlockSizes', { ...context.get('previewBlockSizes'), [current.sourceId]: current.blockSize })
      },
      // 退场播完：清掉退场标记，预览才真正藏起
      clearLeaving: ({ context, event }) => {
        const current = event.current()
        // 播完的正是当前退场的那一份才清，防止误清后来的
        if (current.type === 'PREVIEW.LEFT' && context.get('leavingSourceId') === current.sourceId)
          context.set('leavingSourceId', null)
      },
      // 点某处引用（或再点同一处）：切到它引的来源，按需切换开合
      activateCitation: ({ context, prop, event }) => {
        const current = event.current()
        if (current.type !== 'CITATION.ACTIVATE')
          return
        const { sourceIds, anchorIndex, triggerId } = current.target
        // 同一处引用、同一锚点，当前来源就在它引的来源里：算再点同一处
        const same = context.get('activeTriggerId') === triggerId
          && context.get('activeAnchorIndex') === anchorIndex
          && context.get('activeSourceId') != null
          && sourceIds.includes(context.get('activeSourceId')!)
        context.set('activeGroup', sourceIds.length > 1 ? sourceIds : null)
        // 再点同一处：保留当前来源（可能已轮换到一处多源里的别的来源）；否则回到它引的第一个来源
        if (!same)
          context.set('activeSourceId', sourceIds[0]!)
        context.set('activeAnchorIndex', anchorIndex)
        context.set('activeTriggerId', triggerId)
        // 再点同一处就切换开合，点另一处则是打开
        const open = current.toggle && same ? !context.get('open') : true
        commitOpen({ context, prop }, open, 'close-trigger')
        // 收起时记下时刻，供「接替窗口」判断
        if (!open)
          context.set('closedAt', Date.now())
      },
      /** 当场打开某处引用：hover 档的聚焦、接替与等到点都走这里。 */
      openTarget: ({ context, prop, event }) => {
        const current = event.current()
        // 只处理指针进入与聚焦两种打开事件
        if (current.type !== 'TRIGGER.ENTER' && current.type !== 'TRIGGER.FOCUS')
          return
        const { sourceIds, anchorIndex, triggerId } = current.target
        // 换了一处引用或卡片没开：回到它引的第一个来源；同一处且开着时保留当前来源
        if (context.get('activeTriggerId') !== triggerId || !context.get('open'))
          context.set('activeSourceId', sourceIds[0]!)
        context.set('activeGroup', sourceIds.length > 1 ? sourceIds : null)
        context.set('activeAnchorIndex', anchorIndex)
        context.set('activeTriggerId', triggerId)
        commitOpen({ context, prop }, true)
      },
      // 记下待开的目标，等 openDelay 到点再开
      setPending: ({ context, event }) => {
        const current = event.current()
        if (current.type === 'TRIGGER.ENTER')
          context.set('pendingTarget', current.target)
      },
      clearPending: ({ context }) => context.set('pendingTarget', null),
      // 延时到点：打开之前记下的目标
      openPending: ({ context, prop }) => {
        const target = context.get('pendingTarget')
        context.set('pendingTarget', null)
        // 待开目标已被清掉（延时内指针离开）：不开
        if (target == null)
          return
        context.set('activeSourceId', target.sourceIds[0]!)
        context.set('activeGroup', target.sourceIds.length > 1 ? target.sourceIds : null)
        context.set('activeAnchorIndex', target.anchorIndex)
        context.set('activeTriggerId', target.triggerId)
        commitOpen({ context, prop }, true)
      },
      // 收起悬停卡片，原因取自触发它的事件
      closeHover: ({ context, prop, event }) => {
        // 已经收着：不重复通知
        if (!context.get('open'))
          return
        commitOpen({ context, prop }, false, closeReasonOf(event.current() as CloseEventLike, hoverCloseReason))
        context.set('closedAt', Date.now())
      },
      markFocusHeld: ({ context }) => context.set('focusHeld', true),
      clearFocusHeld: ({ context }) => context.set('focusHeld', false),
      /** 一处多源：在这几个来源之间换，尽头按 loop 回绕。 */
      stepGroup: ({ context, event, prop }) => {
        const current = event.current()
        const group = context.get('activeGroup')
        const active = context.get('activeSourceId')
        // 事件不对，或不在一处多源里：忽略
        if (current.type !== 'GROUP.STEP' || group == null || active == null)
          return
        const at = group.indexOf(active)
        let next = at + current.delta
        // 循环：翻到尽头从另一头接上；不循环：停在首尾
        if (prop('loop') ?? true)
          next = (next + group.length) % group.length
        else
          next = Math.min(Math.max(next, 0), group.length - 1)
        // 已经在尽头没动：不改
        if (next === at)
          return
        context.set('activeSourceId', group[next]!)
        context.set('activeAnchorIndex', null)
      },
      // 从来源列表点开一个来源：不属于任何一处引用，清掉一处多源与触发处记录，然后展开
      activateSource: ({ context, prop, event }) => {
        const current = event.current()
        if (current.type !== 'SOURCE.ACTIVATE')
          return
        context.set('activeSourceId', current.sourceId)
        context.set('activeGroup', null)
        context.set('activeAnchorIndex', null)
        context.set('activeTriggerId', null)
        commitOpen({ context, prop }, true)
      },
      // 预览里点打开链接：把来源与锚点通知宿主
      invokeSourceOpen: ({ prop, event }) => {
        const current = event.current()
        if (current.type !== 'SOURCE.OPEN')
          return
        // 来源已不在 sources 里：不通知
        const source = prop('sources')?.find(item => item.sourceId === current.sourceId)
        if (!source)
          return
        prop('onSourceOpen')?.({
          sourceId: current.sourceId,
          source,
          anchor: source.anchors?.[current.anchorIndex ?? 0] ?? null,
        })
      },
      // 记下焦点所在的来源
      setFocusedSource: ({ context, event }) => {
        const current = event.current()
        if (current.type === 'SOURCE.FOCUS')
          context.set('focusedSourceId', current.sourceId)
      },
      clearFocus: ({ context }) => context.set('focusedSourceId', null),
      // 设定开合；收起时记下收起时刻
      setOpen: ({ context, prop, event }) => {
        const current = event.current()
        if (current.type !== 'OPEN.SET')
          return
        // 由开变关：记下收起时刻
        if (!current.open && context.get('open'))
          context.set('closedAt', Date.now())
        commitOpen({ context, prop }, current.open, closeReasonOf(current))
      },
    },
    effects: {
      waitForOpenDelay: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: 'after.openDelay' }), prop('openDelay') ?? OPEN_DELAY),
      waitForCloseDelay: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: 'after.closeDelay' }), prop('closeDelay') ?? CLOSE_DELAY),

      /**
       * hover 档卡片开着时把定位壳挂到锚点上：当前那处引用编号，从来源列表打开时是那一条来源。
       * 锚点换了（切到另一处引用）重新挂一次；收起即撤，坐标清空，下次打开量完之前卡片藏着。
       */
      trackPosition: ({ refs, prop, context, scope, track, flush }) => {
        let stop: (() => void) | undefined
        let disposed = false
        const detach = (): void => {
          stop?.()
          stop = undefined
        }
        // 给定位壳挂上锚点：先撤掉旧的并清空坐标，再按条件决定要不要重新挂
        const attach = (): void => {
          detach()
          context.set('position', null)
          const engine = refs.get('position')
          // 已卸载、没有定位引擎、不是 hover 档或卡片没开：不挂
          if (disposed || !engine || prop('previewMode') !== 'hover' || !context.get('open'))
            return
          const triggerId = context.get('activeTriggerId')
          const sourceId = context.get('activeSourceId')
          flush(() => {
            // 等宿主提交这一帧再查节点；这一帧里卡片又收了就不挂
            if (disposed || !context.get('open'))
              return
            // 锚点：优先当前那处引用，从来源列表打开时是列表里那一条来源
            const anchor = triggerId != null
              ? scope.getById(triggerId)
              : sourceId != null ? scope.getById(citationSourceLinkId(scope, sourceId)) : null
            const floating = refs.get('getFloatingEl')()
            // 锚点或定位壳还没挂上：不定位
            if (!anchor || !floating)
              return
            stop = engine.attach(
              anchor,
              floating,
              overlayPositionOptions({
                placement: prop('placement') ?? CITATION_DEFAULT_PLACEMENT,
                offset: prop('offset') ?? OVERLAY_OFFSET,
                dir: prop('dir'),
                size: true,
              }),
              result => context.set('position', result),
            )
          })
        }
        // 开合、锚点或预览档变了就重新挂一次
        track([context.dep('open'), context.dep('activeTriggerId'), context.dep('activeSourceId'), () => prop('previewMode')], attach)
        attach()
        return () => {
          disposed = true
          detach()
        }
      },

      /** hover 档卡片开着时入层栈：Escape 与层外按下经消解层收起它；inline 档不入栈，Escape 由根上的处理器接。 */
      trackLayer: ({ refs, prop, context, send, flush, track }) => trackPresenceResources({
        presence: null,
        open: () => prop('previewMode') === 'hover' && context.get('open'),
        track,
        acquire: () => trackOverlayLayer({
          config: refs.get('config'),
          registerLayer: refs.get('registerLayer'),
          flush,
          active: () => prop('previewMode') === 'hover' && context.get('open'),
          onDismiss: reason => send({ type: 'DISMISS', src: dismissCloseSrc(reason) }),
        }),
      }),
    },
  },
})
