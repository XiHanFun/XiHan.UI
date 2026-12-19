/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Layer, PositionResult } from '@xihan-ui/core'
import type { SideNavNode, SideNavPressedPart, SideNavSchema } from './side-nav.types'
import { focusItem, HOVER_INTENT_OPEN_DELAY, isShadowRoot, navigateItems, setTimeoutEffect, setup, trackHoverIntent } from '@xihan-ui/core'
import { sameArray as sameValues, uniqueArray as unique } from '../shared/collection/array'
import { attachDisclosureMotion } from '../shared/disclosure/disclosure-motion'
import { OVERLAY_OFFSET, overlayPositionOptions } from '../shared/overlay/overlay'
import { createOverlayKitGate, dismissCloseSrc, trackOverlayLayer, trackOverlayPosition } from '../shared/overlay/overlay-shell'
import { indexTree } from '../tree'
import { isSideNavSearching, resolveSideNavSearch } from './side-nav.search'

const { createMachine } = setup<SideNavSchema>()

/**
 * 手风琴收口：展开某枝时收起同层其余分支，不同层与它的祖先不动。
 * 层级按父节点判：同父即同层。
 */
export function accordionSiblings(
  collection: readonly SideNavNode[],
  expanded: readonly string[],
  opening: string,
): string[] {
  const index = indexTree(collection)
  const parent = index.get(opening)?.parent ?? null
  return expanded.filter((value) => {
    // 就是正在展开的那一枝：保留
    if (value === opening)
      return true
    return (index.get(value)?.parent ?? null) !== parent
  })
}

/** 清掉某一枝名下的旧坐标：那是上一次弹出留下的，页面滚过就不作数了。 */
function clearPlacement(
  context: { get: (k: 'popoutPlacements') => Record<string, PositionResult>, set: (k: 'popoutPlacements', v: Record<string, PositionResult>) => void },
  value: string,
): void {
  const placements = context.get('popoutPlacements')
  // 这一枝没有旧坐标：不用清
  if (!(value in placements))
    return
  const { [value]: _dropped, ...rest } = placements
  context.set('popoutPlacements', rest)
}

/** 弹出面板里的行集合：分支按钮与链接按文档序混排。 */
function popoutRows(content: HTMLElement): HTMLElement[] {
  return [...content.querySelectorAll<HTMLElement>(
    '[data-scope="side-nav"][data-part="branch-trigger"], [data-scope="side-nav"][data-part="link"]',
  )]
}

/** 祖先上这几项在过渡，整栏的宽度就还在变：宽度交给容器时，收放靠的是容器自己的过渡 */
const CONTAINER_SIZE_PROPERTIES = new Set([
  'width',
  'min-width',
  'max-width',
  'inline-size',
  'min-inline-size',
  'max-inline-size',
  'flex-basis',
  'flex-grow',
  'flex-shrink',
  'grid-template-columns',
])

/** 判断动画是不是 CSS 过渡 */
function isTransition(animation: Animation): animation is CSSTransition {
  return 'transitionProperty' in animation
}

/** 穿过 ShadowRoot 回到 host；Light DOM 直接取 parentElement */
function composedParent(element: Element): Element | null {
  // 有父元素直接用；没有就可能在 ShadowRoot 里
  if (element.parentElement)
    return element.parentElement
  const root = element.getRootNode()
  return isShadowRoot(root) ? root.host : null
}

/**
 * 换排布之前要等走完的过渡：根自己的全部过渡，加上祖先链上改盒宽的过渡
 *
 * 宽度由容器驱动时（`--xh-side-nav-w` 取 `100%`、外层侧栏自己过渡宽度），根上一条过渡都没有，
 * 只看根会当场落成图标栏：侧栏还宽着，行文字就被裁掉；展开时文字也不等侧栏长开就淡入
 */
function collapseMoves(root: Element): Animation[] {
  // 浏览器不支持读取动画：没有过渡可等
  if (typeof root.getAnimations !== 'function')
    return []
  const moves = root.getAnimations().filter(isTransition)
  // 沿祖先链一路向上
  for (let el = composedParent(root); el; el = composedParent(el)) {
    // 逐个看祖先上的动画
    for (const animation of el.getAnimations()) {
      // 只收会改盒子宽高的过渡
      if (isTransition(animation) && CONTAINER_SIZE_PROPERTIES.has(animation.transitionProperty))
        moves.push(animation)
    }
  }
  return moves
}

// 选中、展开与焦点锚点都住在 context 的 cell 里，受控/非受控在 cell 收口。
// idle 是平铺展开；popout 是折叠态下弹出子级面板的浮层期，定位/消解/悬停三效应只在这期间在场。
export const sideNavMachine = createMachine({
  name: 'side-nav',
  context: ({ prop, cell }) => ({
    value: cell<string | null>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? null,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    expandedValue: cell<string[]>(() => {
      const controlled = prop('expandedValue')
      return {
        value: controlled ? [...controlled] : undefined,
        defaultValue: prop('defaultExpandedValue') ? unique(prop('defaultExpandedValue')!) : [],
        isEqual: sameValues,
        onChange: value => prop('onExpandedValueChange')?.({ value }),
      }
    }),
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    popoutValue: cell<string | null>(() => ({ defaultValue: null })),
    // 逐分支的最后一次定位：收起中的那枝靠它留在原地播完退场
    popoutPlacements: cell<Record<string, PositionResult>>(() => ({ defaultValue: {} })),
    popoutIntent: cell<'first' | 'none'>(() => ({ defaultValue: 'none' })),
    popoutReturnFocus: cell<boolean>(() => ({ defaultValue: false })),
    // 按压通道：正被按住的那一个（入口按 value 记、链接行与分支行分开认），与选中、展开、弹出无关
    pressedPart: cell<SideNavPressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    // 落定的排布：首帧就按折叠开关来，之后等整栏宽度的过渡播完才跟上
    railed: cell<boolean>(() => ({ defaultValue: !!prop('collapsed') })),
    // 搜索：检索词与搜索视图自己的展开集合，后者不写回作者的 expandedValue
    inputValue: cell<string>(() => ({ defaultValue: '' })),
    searchExpanded: cell<string[]>(() => ({ defaultValue: [], isEqual: sameValues })),
    // 图标栏里的名称提示：对着哪一行、开没开；延时、接替与定位归内嵌的提示机
    tooltipValue: cell<string | null>(() => ({ defaultValue: null })),
    tooltipOpen: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    position: null,
    getPopoutAnchorEl: () => null,
    getPopoutPositionerEl: () => null,
    getPopoutContentEl: () => null,
    presences: new Map(),
    openPopoutLayer: () => {},
    closePopoutLayer: () => {},
    syncPopoutPresence: () => {},
    popoutHoverCancel: null,
    collapseRound: 0,
    hintPressed: null,
  }),
  initialState: () => 'idle',
  // 多分支弹出层的资源会跨逻辑关闭保留，由根级会话管理器按 Presence 身份结清。
  effects: ['trackPopoutSessions', 'releasePopoutHover', 'trackBranchDisclosure'],
  // 折叠开关在弹出期间翻回平铺时收掉面板，机器自己保证「弹出只存在于折叠态」
  watch: ({ track, prop, action }) => {
    track(
      [() => prop('collapsed'), () => prop('collapsedPopout')],
      () => action(['syncCollapsed']),
    )
    // 按住途中整个侧栏转入禁用：不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
  },
  on: {
    'PRESENCE.SET': { actions: ['setPresence'] },
    'COLLAPSE.SETTLED': { actions: ['settleCollapse'] },
    // 检索词两个状态都认：弹出只在图标栏里，那时过滤暂停，词照记、展开回来接着用
    'INPUT.CHANGE': { actions: ['setInputValue'] },
    // 名称提示两个状态都认：弹出某一枝期间，指针照样可能停到别的叶子上
    'TOOLTIP.TARGET': { actions: ['setTooltipTarget'] },
    'TOOLTIP.OPEN_CHANGE': { actions: ['setTooltipOpen'] },
    // 按压通道：两个状态都认；侧栏禁用不进，入口自身禁用随事件带入
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    // 悬停弹出的等待两个状态都认：平铺时等着弹出第一枝，弹出期间等着换到另一枝
    'POPOUT.HOVER': { guard: 'canPopout', actions: ['schedulePopoutHover'] },
    'POPOUT.HOVER_END': { actions: ['cancelPopoutHover'] },
  },
  states: {
    // 平铺态：选中、展开与焦点事件在这里处理；允许弹出时 POPOUT.OPEN 转入 popout
    idle: {
      on: {
        'VALUE.SET': { guard: 'canChange', actions: ['setValue'] },
        'LINK.SELECT': { guard: 'canChange', actions: ['selectLink'] },
        'EXPANDED.SET': { guard: 'canChange', actions: ['setExpanded'] },
        'BRANCH.EXPAND': { guard: 'canChange', actions: ['expandBranch'] },
        'BRANCH.COLLAPSE': { guard: 'canChange', actions: ['collapseBranch'] },
        'BRANCH.TOGGLE': { guard: 'canChange', actions: ['toggleBranch'] },
        'NODE.FOCUS': { actions: ['setFocusedValue'] },
        'FOCUS.CLEAR': { actions: ['clearFocusedValue'] },
        'POPOUT.OPEN': { guard: 'canPopout', target: 'popout', actions: ['setPopout'] },
      },
    },
    // 弹出态：折叠成图标栏后某一枝的面板开着；定位、层与悬停三个效应只在这期间存在，选中叶子或 POPOUT.CLOSE 回到 idle
    popout: {
      effects: ['trackPopoutPosition', 'trackPopoutLayer', 'trackPopoutHover'],
      // 收起即松开：面板里按住 Enter 选中叶子后面板随之收起，不会再来 keyup
      exit: ['releasePress'],
      on: {
        'VALUE.SET': { guard: 'canChange', actions: ['setValue'] },
        // 面板里选中叶子：落值并收面板，焦点归还触发按钮
        'LINK.SELECT': { guard: 'canChange', target: 'idle', actions: ['selectLink', 'setPopoutReturnFocus'] },
        'EXPANDED.SET': { guard: 'canChange', actions: ['setExpanded'] },
        'NODE.FOCUS': { actions: ['setFocusedValue'] },
        'FOCUS.CLEAR': { actions: ['clearFocusedValue'] },
        // 同值重开只更新落焦端；换分支由连接层先发 CLOSE 再发 OPEN，效应随状态重挂换锚
        'POPOUT.OPEN': { guard: 'canPopout', actions: ['setPopout'] },
        'POPOUT.CLOSE': { target: 'idle', actions: ['setPopoutReturnFocus'] },
      },
    },
  },
  implementations: {
    guards: {
      canChange: ({ prop }) => !prop('disabled'),
      // 只在落成图标栏之后弹出：折叠或展开进行中（宽度还在过渡）不弹
      canPopout: ({ prop, context }) => !prop('disabled') && !!prop('collapsed') && context.get('railed') && (prop('collapsedPopout') ?? true),
      // 整个侧栏禁用一票否决；入口自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('disabled') && !e.disabled
      },
    },
    actions: {
      // 记下按住的是哪个部件、哪一个入口
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START')
          return
        context.set('pressedPart', e.part)
        context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一个部件或另一条入口的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.END' || context.get('pressedPart') !== e.part || context.get('pressedValue') !== e.value)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      releasePress: ({ context }) => {
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 侧栏被禁用时松开按住的入口
      releaseWhenInert: ({ context, prop }) => {
        // 没有按住任何入口，或侧栏仍可用：不用管
        if (context.get('pressedPart') == null || !prop('disabled'))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 悬停弹出：指针停在一枝上够悬停意图的开延时才弹出，扫过图标栏不连开一串。
      // 每台机器一个等待，停到另一枝就重新起算；到点时已是这一枝在弹出就不动
      schedulePopoutHover: ({ event, refs, state, context, send }) => {
        const e = event.current()
        if (e.type !== 'POPOUT.HOVER')
          return
        refs.get('popoutHoverCancel')?.()
        refs.set('popoutHoverCancel', null)
        const live = (): string | null => (state.get() === 'popout' ? context.get('popoutValue') : null)
        // 这一枝已经是弹出中的那一枝：不用等
        if (live() === e.value)
          return
        const value = e.value
        refs.set('popoutHoverCancel', setTimeoutEffect(() => {
          refs.set('popoutHoverCancel', null)
          const current = live()
          // 到点时已经是这一枝：不动
          if (current === value)
            return
          // 换分支先收再开：弹出期的效应随状态重挂、换到新锚点，与点按换枝同一条路
          if (current != null)
            send({ type: 'POPOUT.CLOSE' })
          send({ type: 'POPOUT.OPEN', value, focus: 'none' })
        }, HOVER_INTENT_OPEN_DELAY))
      },
      cancelPopoutHover: ({ refs }) => {
        refs.get('popoutHoverCancel')?.()
        refs.set('popoutHoverCancel', null)
      },
      // 写入选中值
      setValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.SET')
          context.set('value', e.value)
      },
      // 选中一个链接
      selectLink: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'LINK.SELECT')
          context.set('value', e.value)
      },
      // 整组替换展开集合（去重）
      setExpanded: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'EXPANDED.SET')
          context.set('expandedValue', unique(e.value))
      },
      // 搜索视图里的展开收起只改它自己的展开集合，不动作者的 expandedValue、也不发通知；
      // 手风琴只管作者的那份：搜索视图要把命中的几枝同时摊开
      expandBranch: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.EXPAND')
          return
        const searching = isSideNavSearching(context.get('inputValue'), context.get('railed'))
        const key = searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 已经是展开的：不用重复写
        if (current.includes(e.value))
          return
        const next = [...current, e.value]
        context.set(
          key,
          !searching && prop('accordion') ? accordionSiblings(prop('collection') ?? [], next, e.value) : next,
        )
      },
      // 收起一枝：搜索视图改搜索展开集合，否则改作者的展开集合
      collapseBranch: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.COLLAPSE')
          return
        const key = isSideNavSearching(context.get('inputValue'), context.get('railed')) ? 'searchExpanded' : 'expandedValue'
        context.set(key, context.get(key).filter(v => v !== e.value))
      },
      // 切换一枝：已展开则收起，否则展开（手风琴只管作者的那份）
      toggleBranch: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.TOGGLE')
          return
        const searching = isSideNavSearching(context.get('inputValue'), context.get('railed'))
        const key = searching ? 'searchExpanded' : 'expandedValue'
        const current = context.get(key)
        // 已展开：收起
        if (current.includes(e.value)) {
          context.set(key, current.filter(v => v !== e.value))
          return
        }
        const next = [...current, e.value]
        context.set(
          key,
          !searching && prop('accordion') ? accordionSiblings(prop('collection') ?? [], next, e.value) : next,
        )
      },
      /** 换检索词：搜索视图的展开集合重置为「因子孙命中而留下的分支」；词清空即回到作者的展开态。 */
      setInputValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'INPUT.CHANGE')
          return
        context.set('inputValue', e.value)
        const search = resolveSideNavSearch(prop('collection') ?? [], {
          inputValue: e.value,
          filter: prop('filter'),
          railed: false,
        })
        context.set('searchExpanded', search?.expanded ?? [])
      },
      // 切换名称提示对着的那一行
      setTooltipTarget: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TOOLTIP.TARGET')
          context.set('tooltipValue', e.value)
      },
      // 只有落成图标栏时才认「开」：等待途中折叠开关翻回平铺，到点的开合意图不留成下一次折叠时的残账
      setTooltipOpen: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'TOOLTIP.OPEN_CHANGE')
          return
        context.set('tooltipOpen', e.open && !!prop('collapsed') && context.get('railed'))
      },
      // 记下焦点锚点
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'NODE.FOCUS')
          context.set('focusedValue', e.value)
      },
      clearFocusedValue: ({ context }) => context.set('focusedValue', null),
      // 记下要弹出的那一枝与落焦意图
      setPopout: ({ context, event, state }) => {
        const e = event.current()
        if (e.type !== 'POPOUT.OPEN')
          return
        // 展开时只清这一枝名下的旧坐标：留着它面板会先在旧位置画一帧再跳走；
        // 别枝名下的那份不动，换枝时上一枝靠它留在原地播完退场。
        // 已开着的同值重开只更新落焦端，坐标照旧
        if (state.get() !== 'popout' || context.get('popoutValue') !== e.value)
          clearPlacement(context, e.value)
        context.set('popoutValue', e.value)
        context.set('popoutIntent', e.focus ?? 'none')
      },
      // Escape、面板内选中与键盘收回归还焦点；悬停离开与层外交互不归还
      setPopoutReturnFocus: ({ context, event }) => {
        const e = event.current()
        const restore = e.type === 'LINK.SELECT'
          || (e.type === 'POPOUT.CLOSE' && (e.src === 'esc' || e.src === 'keyboard' || e.src === 'select'))
        context.set('popoutReturnFocus', restore)
      },
      // 折叠开关翻回平铺（或弹出被关掉）时收掉开着的面板；
      // 开关翻了而排布还是旧的：宿主把这一帧提交出去之后，等整栏宽度的过渡播完再换排布（根自己的，或驱动宽度的容器的），没有过渡即刻换
      syncCollapsed: ({ prop, state, send, context, refs, scope, flush }) => {
        // 正弹出，但折叠开关翻回平铺或弹出被关掉：收掉面板
        if (state.get() === 'popout' && !(prop('collapsed') && (prop('collapsedPopout') ?? true)))
          send({ type: 'POPOUT.CLOSE' })
        // 名称提示只属于图标栏：开关一翻就收，行文字要么回来了，要么还没落成图标栏
        context.set('tooltipOpen', false)
        // 落定的排布已经与折叠开关一致：不用等
        if (context.get('railed') === !!prop('collapsed'))
          return
        const round = refs.get('collapseRound') + 1
        refs.set('collapseRound', round)
        flush(() => {
          const root = scope.getById(scope.partId('side-nav', 'root'))
          const moves = root ? collapseMoves(root) : []
          void Promise.allSettled(moves.map(animation => animation.finished)).then(() => {
            send({ type: 'COLLAPSE.SETTLED', round })
          })
        })
      },
      // 折叠过渡播完：把落定的排布换成当前开关
      settleCollapse: ({ prop, context, refs, event }) => {
        const e = event.current()
        // 只认最新一轮的结算；旧轮次已被后来的翻转作废
        if (e.type === 'COLLAPSE.SETTLED' && e.round === refs.get('collapseRound'))
          context.set('railed', !!prop('collapsed'))
      },
      // 登记或撤销某一枝面板的退场闸门，并同步到弹出会话
      setPresence: ({ refs, event }) => {
        const e = event.current()
        if (e.type !== 'PRESENCE.SET')
          return
        const current = refs.get('presences').get(e.value)
        // 闸门接入：登记并通知会话
        if (e.connected) {
          refs.get('presences').set(e.value, e.presence)
          refs.get('syncPopoutPresence')(e.value, e.presence, true)
          return
        }
        // 撤销的不是当前登记的那份闸门：忽略
        if (current !== e.presence)
          return
        refs.get('presences').delete(e.value)
        refs.get('syncPopoutPresence')(e.value, e.presence, false)
      },
    },
    effects: {
      // 卸载时撤掉还没到点的悬停等待，到点就不会往停掉的机器里送事件
      releasePopoutHover: ({ refs }) => () => {
        refs.get('popoutHoverCancel')?.()
        refs.set('popoutHoverCancel', null)
      },
      /**
       * 内联子层的展开与收起按实测高度补间，下面的行随之挪过去。弹出面板与它里面的子层不在此列。
       * 检索词一变、排布一落定（整栏折叠换装）就先 hold：搜索换枝与换装一次翻一片，当场落定
       */
      trackBranchDisclosure: ({ scope, context, track, flush }) => {
        const motion = attachDisclosureMotion(scope, flush, scope.partId('side-nav', 'root'), root => ({
          content: `[data-scope='side-nav'][data-part='branch-content']:not([data-popout])`,
          enabled: () => !root.matches('[data-collapsed], [data-animating]')
            && !isSideNavSearching(context.get('inputValue'), context.get('railed')),
        }))
        track([() => context.get('inputValue'), () => context.get('railed')], () => motion.hold())
        return motion.stop
      },
      // 管理各分支弹出面板的层与焦点会话：展开时开会话，逻辑关闭后等面板真实退场播完才结清
      trackPopoutSessions: ({ refs, context, state, send, flush }) => {
        interface Session {
          value: string
          generation: number
          release: Cleanup
          exitDispose: Cleanup | null
          releaseReadyDispose: Cleanup | null
          layer: Layer
          reactivate: (() => void) | null
          focusScoped: boolean
          closing: boolean
          restoreFocus: boolean
        }

        const sessions = new Map<string, Session>()
        let disposed = false

        const isCurrent = (value: string): boolean =>
          state.get() === 'popout' && context.get('popoutValue') === value

        // 消解层与焦点域在浮层按需块里：弹出时还没到就记下最近这一次，到了还是当前弹出项才开
        let pendingOpen: { value: string, intent: 'first' | 'none' } | null = null
        const gate = createOverlayKitGate()

        // 结清一个会话：释放层、焦点域，必要时把焦点还给触发按钮
        const releaseSession = (session: Session, force = false): void => {
          // 会话已被别的会话取代：忽略
          if (sessions.get(session.value) !== session)
            return
          const registry = refs.get('config')?.layerRegistry
          // 不是强制结清且这一层还没回到栈顶：等它成为栈顶再结清，免得压在别的层上面被抢先撤掉
          if (!force && registry && registry.top() !== session.layer) {
            session.releaseReadyDispose ??= registry.subscribe(() => {
              // 已回到栈顶：放到微任务里再结清
              if (registry.top() === session.layer) {
                refs.get('config')?.scope.getWin().queueMicrotask(() => releaseSession(session))
              }
            })
            return
          }
          sessions.delete(session.value)
          session.exitDispose?.()
          session.exitDispose = null
          session.releaseReadyDispose?.()
          session.releaseReadyDispose = null
          const anchor = refs.get('getPopoutAnchorEl')(session.value)
          const content = refs.get('getPopoutContentEl')(session.value)
          const active = content?.ownerDocument.activeElement
          session.release()
          // 指针会话没有 FocusScope；若关闭原因承诺归还，仍由 Headless 在资源释放后兑现。
          if (!session.focusScoped
            && session.restoreFocus
            && !isCurrent(context.get('popoutValue') ?? '')
            && anchor
            && content
            && active
            && (content.contains(active) || active === content.ownerDocument.body)) {
            content.ownerDocument.defaultView?.requestAnimationFrame(() => {
              // 下一帧：机器没停机且已不在弹出态，才把焦点还给触发按钮
              if (!disposed && state.get() !== 'popout')
                anchor.focus()
            })
          }
        }

        // 关闭后等面板的退场动画播完再结清
        const bindExit = (session: Session): void => {
          session.exitDispose?.()
          session.exitDispose = null
          const presence = refs.get('presences').get(session.value)
          // 面板没渲染出来或没有闸门：没有退场可等，立刻结清
          if (!presence || !presence.rendered) {
            releaseSession(session)
            return
          }
          const generation = session.generation
          session.exitDispose = presence.onExitComplete(() => {
            // 仍是同一轮关闭才结清；期间被重开则不动
            if (session.closing && session.generation === generation)
              releaseSession(session)
          })
        }

        // 把焦点落到面板第一行
        const focusFirstRow = (value: string): void => {
          flush(() => {
            // 仍是当前弹出枝才落焦
            if (!disposed && isCurrent(value)) {
              const content = refs.get('getPopoutContentEl')(value)
              // 面板节点在才落焦
              if (content)
                focusItem(navigateItems(popoutRows(content), null, 'first'))
            }
          })
        }

        // 开会话：取得层与焦点域资源
        const openSession = (value: string, intent: 'first' | 'none'): void => {
          let session = sessions.get(value)
          // 同一枝已有会话（关闭中又被重开）：作废进行中的关闭，让面板重新进场；要求落焦则重新激活
          if (session) {
            session.generation += 1
            session.closing = false
            session.restoreFocus = false
            session.exitDispose?.()
            session.exitDispose = null
            session.releaseReadyDispose?.()
            session.releaseReadyDispose = null
            refs.get('presences').get(value)?.update(true)
            // 要求落焦：重新激活焦点域并落到第一行
            if (intent === 'first') {
              session.reactivate?.()
              focusFirstRow(value)
            }
            return
          }

          const config = refs.get('config')
          const registerLayer = refs.get('registerLayer')
          // 运行时配置或层登记函数没就位：不开
          if (!config || !registerLayer)
            return
          pendingOpen = { value, intent }
          const ready = gate.ready(() => {
            const next = pendingOpen
            pendingOpen = null
            // 浮层按需块到了：仍是当前弹出枝才开
            if (next && !disposed && isCurrent(next.value))
              openSession(next.value, next.intent)
          })
          // 浮层按需块还没就绪：先记下这一次，就绪后再开
          if (!ready)
            return
          pendingOpen = null
          let reactivate: (() => void) | null = null
          let created: Session | null = null
          let ownedLayer: Layer | null = null
          const focusScoped = intent === 'first'
          const release = trackOverlayLayer({
            config,
            // 登记层，并记下登记得到的层，供会话持有
            registerLayer: () => {
              const registration = registerLayer(value)
              ownedLayer = registration.layer
              return registration
            },
            flush,
            active: () => isCurrent(value),
            onDismiss: reason => send({ type: 'POPOUT.CLOSE', src: dismissCloseSrc(reason) }),
            focusScope: focusScoped
              ? {
                  container: () => refs.get('getPopoutContentEl')(value),
                  initialFocus: () => {
                    const content = refs.get('getPopoutContentEl')(value)
                    return content ? navigateItems(popoutRows(content), null, 'first') : null
                  },
                  restoreFocus: () => !!created?.restoreFocus && !isCurrent(context.get('popoutValue') ?? ''),
                  restoreTarget: () => refs.get('getPopoutAnchorEl')(value),
                  // 焦点域建好后交来重新激活的函数：留着，面板收起途中又展开时用它把焦点收回来
                  onReactivate: (next) => {
                    reactivate = next
                    // 会话已建好就补上重新激活函数
                    if (created)
                      created.reactivate = next
                  },
                }
              : null,
          })
          // 层登记失败：不建会话
          if (!release || !ownedLayer)
            return
          session = {
            value,
            generation: 1,
            release,
            exitDispose: null,
            releaseReadyDispose: null,
            layer: ownedLayer,
            reactivate,
            focusScoped,
            closing: false,
            restoreFocus: false,
          }
          created = session
          sessions.set(value, session)
        }

        // 逻辑关闭：不立刻结清，等退场播完
        const closeSession = (value: string): void => {
          const session = sessions.get(value)
          // 没有这一枝的会话：不用处理
          if (!session)
            return
          const generation = session.generation
          queueMicrotask(() => {
            // 延到微任务再判：期间被重开、被替换或又成了当前弹出枝，就不关
            if (disposed || sessions.get(value) !== session || session.generation !== generation || isCurrent(value))
              return
            session.closing = true
            session.restoreFocus = context.get('popoutReturnFocus')
            bindExit(session)
          })
        }

        refs.set('openPopoutLayer', openSession)
        refs.set('closePopoutLayer', closeSession)
        refs.set('syncPopoutPresence', (value, _presence, connected) => {
          const session = sessions.get(value)
          // 没有会话：面板接入且正是当前弹出枝时才开会话
          if (!session) {
            // 面板接入且正是当前弹出枝：开会话
            if (connected && isCurrent(value))
              openSession(value, context.get('popoutIntent'))
            return
          }
          // 面板离场：结清会话
          if (!connected) {
            releaseSession(session)
            return
          }
          // 面板接入而会话处于关闭中：重新绑定退场结清
          if (session.closing)
            bindExit(session)
        })

        return () => {
          disposed = true
          gate.dispose()
          refs.set('openPopoutLayer', () => {})
          refs.set('closePopoutLayer', () => {})
          refs.set('syncPopoutPresence', () => {})
          // 效应清理：逆序结清所有会话，不归还焦点
          for (const session of [...sessions.values()].reverse()) {
            session.restoreFocus = false
            releaseSession(session, true)
          }
        }
      },
      // 挂载定位引擎：锚点是触发按钮，被定位的是定位层（已搬到浮层落点），结果写进 context 供 connect 读
      trackPopoutPosition: ({ refs, prop, context, flush }) => {
        // 锚点与浮层都按正弹出的那一枝取；没有弹出的枝即这一轮不挂
        const ofPopout = (pick: (value: string) => HTMLElement | null): HTMLElement | null => {
          const value = context.get('popoutValue')
          return value == null ? null : pick(value)
        }
        return trackOverlayPosition({
          engine: refs.get('position'),
          flush,
          getAnchor: () => ofPopout(refs.get('getPopoutAnchorEl')),
          getFloating: () => ofPopout(refs.get('getPopoutPositionerEl')),
          options: () => overlayPositionOptions({
            placement: prop('dir') === 'rtl' ? 'left-start' : 'right-start',
            offset: OVERLAY_OFFSET,
            dir: prop('dir'),
            size: true,
          }),
          // 记到正弹出的那一枝名下
          onResult: (result) => {
            const owner = context.get('popoutValue')
            // 有正在弹出的枝才记坐标
            if (owner != null)
              context.set('popoutPlacements', { ...context.get('popoutPlacements'), [owner]: result })
          },
        })
      },
      // popout 状态效应只报告会话进出；资源本体由根级按身份管理并等待对应 Presence。
      trackPopoutLayer: ({ refs, context }) => {
        const value = context.get('popoutValue')
        // 没有弹出的枝：这一轮不挂层
        if (value == null)
          return undefined
        refs.get('openPopoutLayer')(value, context.get('popoutIntent'))
        return () => refs.get('closePopoutLayer')(value)
      },
      // 关闭侧的悬停意图：离开触发按钮与面板（经安全三角赶路除外）即收。
      // 键盘打开的会话不挂；焦点已进面板时指针路过也不拆台
      trackPopoutHover: ({ refs, context, send, flush }) => {
        // 键盘打开的会话不挂悬停收起
        if (context.get('popoutIntent') === 'first')
          return undefined
        let cleanup: (() => void) | undefined
        let disposed = false
        flush(() => {
          // 效应已清理：不再解析
          if (disposed)
            return
          const value = context.get('popoutValue')
          // 弹出枝已经没了
          if (value == null)
            return
          const trigger = refs.get('getPopoutAnchorEl')(value)
          // 无渲染器或锚点未在场时没有可观察目标；下次状态效应建立时重新解析。
          // 触发按钮不在场：没有可观察目标
          if (!trigger)
            return
          cleanup = trackHoverIntent({
            trigger,
            getContentEl: () => refs.get('getPopoutContentEl')(value),
            onOpenIntent: () => {},
            // 指针离开触发按钮与面板并等满时长：收起这块面板
            onCloseIntent: () => {
              const content = refs.get('getPopoutContentEl')(value)
              // 焦点还在面板里：指针离开也不收
              if (content && content.contains(content.ownerDocument.activeElement))
                return
              send({ type: 'POPOUT.CLOSE', src: 'hover' })
            },
          })
        })
        return () => {
          disposed = true
          cleanup?.()
        }
      },
    },
  },
})
