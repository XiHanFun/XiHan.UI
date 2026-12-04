/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, HoverPoint, Params, PositionResult, Transition } from '@xihan-ui/core'
import type { IndicatorPresence } from '../shared/indicator'
import type { NavigationMenuIndicatorRect, NavigationMenuPressedPart, NavigationMenuSchema } from './navigation-menu.types'
import { contains, focusItem, HOVER_INTENT_CLOSE_DELAY, HOVER_INTENT_OPEN_DELAY, itemValue, overlayKit, pointInPolygon, prefetchOverlayKit, queryItems, requireOverlayKit, safeTriangle, setTimeoutEffect, setup, tweenBoxSize, whenOverlayKit } from '@xihan-ui/core'
import { sameArray } from '../shared/collection/array'
import { createIndicatorPresence, createLiquidIndicator, measureIndicatorBox, sameIndicatorBox, trackIndicatorLayout } from '../shared/indicator'
import { openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { setupLayerTransaction, trackOverlayPosition } from '../shared/overlay/overlay-shell'
import { navigationMenuPartId, navigationMenuTriggerQuery } from './navigation-menu.anatomy'
import { branchChainOf, branchHoldingFocus, branchPopoutOptions, closingHoldsFocus, currentBranchPathIn } from './navigation-menu.dom'

const { createMachine } = setup<NavigationMenuSchema>()

/** 悬停/聚焦到展开的默认等待毫秒。 */

/**
 * 指示条的出没：落点从有到无时先在原处淡出、播完才清（连接层这时才写 hidden）；之前落过位、又从无到有时原地淡入。
 * 第一次写落点时建好放进 refs，之后的落点都经它写
 */
function indicatorPresenceOf({ refs, context, flush }: Params<NavigationMenuSchema>): IndicatorPresence<NavigationMenuIndicatorRect> {
  let presence = refs.get('indicatorPresence')
  if (!presence) {
    presence = createIndicatorPresence<NavigationMenuIndicatorRect>({
      el: () => refs.get('getListEl')()?.querySelector<HTMLElement>(`[data-scope='navigation-menu'][data-part='indicator']`) ?? null,
      read: () => context.get('indicator'),
      write: box => context.set('indicator', box),
      flush,
    })
    refs.set('indicatorPresence', presence)
  }
  return presence
}

export const NAVIGATION_MENU_DELAY = 200

/** 指针离开整套导航后的默认收起等待毫秒，与菜单、悬停卡片同一档。 */
export const NAVIGATION_MENU_CLOSE_DELAY = HOVER_INTENT_CLOSE_DELAY

/** 收起之后的默认静默毫秒：窗口内再碰任意 trigger 直接展开。 */
export const NAVIGATION_MENU_SKIP_DELAY = 300

/** 悬停或聚焦某个 trigger：已有面板展开则当场换项，否则进等待态走延时。 */
const ENTER_FROM_IDLE: Array<Transition<NavigationMenuSchema>> = [
  { guard: 'hasValue', actions: ['setValue'] },
  { target: 'opening', actions: ['setPendingValue'] },
]

/**
 * 显式激活（点击 / Enter / Space）：
 * - 自动弹出的那一项 → 保持展开，只清掉自动记录；
 * - 已展开的那一项 → 收起并进静默窗口；
 * - 其余 → 立即展开。
 */
const TOGGLE_FROM_IDLE: Array<Transition<NavigationMenuSchema>> = [
  { guard: 'shouldKeepOpen', actions: ['clearAutoValue'] },
  { guard: 'isCurrent', target: 'skipping', actions: ['clearValue'] },
  { actions: ['setValue'] },
]

/** 挂载时展开的那一项：受控判据同 cell，显式给了 value 就以它为准，否则看 defaultValue。 */
function initialValue(prop: (key: 'value' | 'defaultValue') => string | null | undefined): string | null | undefined {
  return prop('value') !== undefined ? prop('value') : prop('defaultValue')
}

// 展开项存在 context.value，四个状态只管计时。
export const navigationMenuMachine = createMachine({
  name: 'navigation-menu',
  context: ({ prop, cell }) => ({
    value: cell<string | null>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? null,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 首帧标记：挂载时就有一项展开着、还没全部收起过
    openedAtMount: openedAtMountCell(cell, initialValue(prop) != null),
    // 换张进行中：在两张之间换，两侧面板都不播进退场
    switching: cell<boolean>(() => ({ defaultValue: false })),
    pendingValue: cell<string | null>(() => ({ defaultValue: null })),
    // 记录刚自动展开的那一项；受控下 value 在宿主写回前是旧值，认不出来
    autoValue: cell<string | null>(() => ({ defaultValue: null })),
    // 量测结果只服务指示条的内联样式
    indicator: cell<NavigationMenuIndicatorRect | null>(() => ({ defaultValue: null, isEqual: sameIndicatorBox })),
    indicatorStretch: cell<number>(() => ({ defaultValue: 0 })),
    // 指示器这一落点直接到位（首次落位与同一项的重量），还是交给皮肤滑过去（标准档换项）
    indicatorInstant: cell<boolean>(() => ({ defaultValue: true })),
    // 逻辑关闭后，最后一个面板完成视觉退场之前仍须保留 viewport 与行为资源
    exitPending: cell<boolean>(() => ({ defaultValue: false })),
    // 按压通道：正被按住的那一个（入口与链接各按 value 记、分开认），与开合无关
    pressedPart: cell<NavigationMenuPressedPart | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    // 展开着的子级，由外到内一层一枝；每次展开面板重新落定
    branchPath: cell<string[]>(() => ({ defaultValue: [], isEqual: (a, b) => sameArray(a, b) })),
    branchAuto: cell<string | null>(() => ({ defaultValue: null })),
    branchPlacements: cell<Record<string, PositionResult>>(() => ({ defaultValue: {} })),
  }),
  refs: ({ prop }) => ({
    shownValue: initialValue(prop) ?? null,
    getListEl: () => null,
    liquidIndicator: null,
    config: null,
    registerLayer: null,
    layerDispose: null,
    presences: new Map(),
    detachedValues: new Set(),
    layerValue: null,
    exitDispose: null,
    layerKitWait: null,
    layerReleaseWait: null,
    position: null,
    branchTrackers: new Map(),
    branchHoverCancel: null,
    branchExit: null,
  }),
  initialState: () => 'idle',
  // 挂载即量一次，让指示条首帧就在位；初始就展开着的那一项同时入栈，它的子级按当前页落定
  entry: ['measureIndicator', 'syncLayer', 'syncBranch'],
  // 停机时把还在场的层与子级的定位跟踪撤掉
  exit: ['dropLayer', 'dropBranchPopouts'],
  // 窗口尺寸变化时重量指示条
  effects: ['trackResize', 'trackIndicatorLayout', 'trackLiquidIndicator'],
  watch: ({ track, context, prop, action }) => {
    // 展开项一变就重量一次，层的进出栈也跟着这一条走；按住 Enter 激活链接后面板随之收起（或换到另一张），
    // 链接与子级开关藏进 inert 的面板里不会再来 keyup，按压面由机器收；入口仍在场，它的按压不动。
    // 新展开的那一张按当前页落定子级
    track([context.dep('value')], () => action(['syncSwitching', 'measureIndicator', 'syncLayer', 'releasePanelPress', 'syncBranch']))
    // 换展开方式即按新方式重新落定子级
    track([() => prop('branchPopout')], () => action(['syncBranch']))
    // 侧向弹出的子级各自跟着开关落位：展开的挂上定位，收起的撤下
    track([context.dep('branchPath'), context.dep('value'), () => prop('branchPopout')], () => action(['syncBranchPopouts']))
    // 按住途中整套导航转入禁用：不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenInert']))
  },
  // 程序化改写在三个状态里都认，并收掉计时器；按压通道与计时无关，三个状态都认
  on: {
    'VALUE.SET': { target: 'idle', actions: ['setValue', 'clearPendingValue'] },
    'PRESENCE.SET': { actions: ['setPresence', 'syncLayer'] },
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    // 子级只在展开着的面板里够得着，与计时无关，三个状态都认
    'BRANCH.TOGGLE': { guard: 'hasValue', actions: ['toggleBranch'] },
    'BRANCH.DISMISS': { actions: ['dismissBranch'] },
    'BRANCH.HOVER': { guard: 'hasValue', actions: ['scheduleBranchHover'] },
    'BRANCH.EXIT': { guard: 'hasValue', actions: ['recordBranchExit'] },
    'BRANCH.FOCUS': { guard: 'hasValue', actions: ['focusBranch'] },
  },
  states: {
    idle: {
      on: {
        'TRIGGER.POINTER': ENTER_FROM_IDLE,
        'TRIGGER.FOCUS': ENTER_FROM_IDLE,
        'TRIGGER.TOGGLE': TOGGLE_FROM_IDLE,
        // 指针从入口划向面板要先穿过两者之间的空隙，离开导航不当场收起，等满收起延时
        'POINTER.LEAVE': { guard: 'hasValue', target: 'closing' },
        // 一个都没展开时收起是空操作，不进静默窗口
        'DISMISS': { guard: 'hasValue', target: 'skipping', actions: ['clearValue'] },
      },
    },
    opening: {
      effects: ['waitForOpenDelay'],
      on: {
        // 内部转移：状态不重入，换项时计时器不重新计时
        'TRIGGER.POINTER': { actions: ['setPendingValue'] },
        'TRIGGER.FOCUS': { actions: ['setPendingValue'] },
        'after.openDelay': { target: 'idle', actions: ['commitPendingValue'] },
        // 等待期内点击立即展开
        'TRIGGER.TOGGLE': { target: 'idle', actions: ['setValue', 'clearPendingValue'] },
        // 等待期内离开：不通知也不进静默窗口
        'POINTER.LEAVE': { target: 'idle', actions: ['clearPendingValue'] },
        'DISMISS': { target: 'idle', actions: ['clearPendingValue'] },
      },
    },
    closing: {
      effects: ['waitForCloseDelay'],
      on: {
        // 指针回到入口、面板或外壳里：撤销收起，面板一直开着
        'POINTER.ENTER': { target: 'idle' },
        'after.closeDelay': { target: 'skipping', actions: ['clearValue'] },
        // 指针还在外面时焦点进了某个入口（键盘 Tab 回来）：与展开着时同一条，当场换到这一项
        'TRIGGER.FOCUS': { target: 'idle', actions: ['setValue'] },
        'TRIGGER.POINTER': { target: 'idle', actions: ['setValue'] },
        'TRIGGER.TOGGLE': [
          { guard: 'shouldKeepOpen', target: 'idle', actions: ['clearAutoValue'] },
          { guard: 'isCurrent', target: 'skipping', actions: ['clearValue'] },
          { target: 'idle', actions: ['setValue'] },
        ],
        'DISMISS': { target: 'skipping', actions: ['clearValue'] },
      },
    },
    skipping: {
      effects: ['waitForSkipDelay'],
      on: {
        // 静默窗口内这一下不再等延时
        'TRIGGER.POINTER': { target: 'idle', actions: ['setValue'] },
        'TRIGGER.TOGGLE': { target: 'idle', actions: ['setValue'] },
        // 静默窗口内不认聚焦，避免 Escape 归还焦点时重新弹出面板
        'after.skipDelay': { target: 'idle' },
      },
    },
  },
  implementations: {
    guards: {
      // cell 初值可能是 undefined，先归一再判
      hasValue: ({ context }) => (context.get('value') ?? null) != null,
      isCurrent: ({ context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.TOGGLE' && e.value === (context.get('value') ?? null)
      },
      // 只认 autoValue，受控下 value 在宿主写回前仍是旧值
      shouldKeepOpen: ({ context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.TOGGLE' && e.value === context.get('autoValue')
      },
      // 整套导航禁用一票否决；入口自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('disabled') && !e.disabled
      },
    },
    actions: {
      /**
       * 展开项变了：两张之间换是换张，两侧面板都不播进退场（与菜单栏同一条成规）；从全收起展开是首开、
       * 收到全收起是末收，照常进退场。全部收起即撤首帧标记，之后的每一次展开都是用户操作带来的。
       */
      syncSwitching: ({ context, refs, scope, flush }) => {
        const next = context.get('value') ?? null
        const previous = refs.get('shownValue')
        refs.set('shownValue', next)
        const switching = previous != null && next != null && previous !== next
        context.set('switching', switching)
        // 共享外壳换张：宿主提交之前量下外壳此刻的尺寸，提交之后补到新的一张的尺寸，不一下子跳过去
        if (switching) {
          const viewport = scope.getById(navigationMenuPartId(scope, 'content', previous))
            ?.closest<HTMLElement>(`[data-scope='navigation-menu'][data-part='viewport']`)
          if (viewport) {
            const start = tweenBoxSize(viewport)
            flush(() => start())
          }
        }
        if (next == null)
          context.set('openedAtMount', false)
      },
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
      // 子级开关与链接都住在面板里：面板收起或换张后它们藏进 inert，不会再来 keyup
      releasePanelPress: ({ context }) => {
        const part = context.get('pressedPart')
        if (part !== 'link' && part !== 'branch-trigger')
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      /**
       * 展开一张面板时落定子级：原地展开时当前页链接所在的那几层展开、其余收起，打开面板就看得到自己在哪；
       * 侧向弹出时全部收着，悬停或点按才弹出来。只认展开，面板收起时不动——退场途中的面板先把子级塌下去，
       * 会在淡出的同时矮一截。原地展开要读 DOM，同步与推迟各落一遍，后者补上 WC 侧首帧才写入的 id 与 aria-current
       */
      syncBranch: ({ context, prop, refs, scope, flush }) => {
        refs.get('branchHoverCancel')?.()
        refs.set('branchHoverCancel', null)
        refs.set('branchExit', null)
        if ((context.get('value') ?? null) == null)
          return
        context.set('branchAuto', null)
        if (prop('branchPopout')) {
          context.set('branchPath', [])
          return
        }
        const run = (): void => {
          const value = context.get('value') ?? null
          if (value != null)
            context.set('branchPath', currentBranchPathIn(scope, value))
        }
        run()
        flush(run)
      },
      /**
       * 每一层只展开一枝：点收着的那一枝展开它（同层另一枝连同里面的收起），点展开着的那一枝收起它与它里面的。
       * 侧向弹出时悬停刚弹出的那一枝被点到不收，只认下这一枝，与入口的自动展开同一条成规
       */
      toggleBranch: ({ context, event, prop, scope }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.TOGGLE')
          return
        const path = context.get('branchPath') ?? []
        const trigger = scope.getById(navigationMenuPartId(scope, 'branch-trigger', e.value))
        const open = path.includes(e.value)
        if (open && prop('branchPopout') && context.get('branchAuto') === e.value) {
          context.set('branchAuto', null)
          return
        }
        const next = open ? path.slice(0, path.indexOf(e.value)) : [...(trigger ? branchChainOf(trigger) : []), e.value]
        // 要收起的那几枝里若还留着焦点（Safari 与 macOS 上的 Firefox 点按钮不给焦点，焦点可能还停在子级链接上），
        // 先交给这次点到的开关：焦点跟着收起的子级掉出文档，根上的 focusout 会把整张面板一起收掉
        if (closingHoldsFocus(scope, path, next))
          focusItem(trigger)
        context.set('branchAuto', null)
        context.set('branchPath', next)
      },
      /** 只收焦点所在的那一枝，连同它里面的；外面几层仍展开着。 */
      dismissBranch: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.DISMISS')
          return
        const path = context.get('branchPath') ?? []
        if (path.includes(e.value))
          context.set('branchPath', path.slice(0, path.indexOf(e.value)))
      },
      /**
       * 侧向弹出的悬停意图：指针停在一处够悬停意图的延时，才把展开路径落成这一处要的那条，扫过几行不连开一串；
       * 换到同层另一枝、回到面板里别的行都只等这一下。例外是指针正斜着赶往刚离开的那块子级：落点在离开点与它
       * 围出的安全三角里时改等停滞上限，途中每动一下都续上，出了三角即回到悬停意图，进了那块子级即撤销。
       * 每台机器一个等待，换了落点重新起算。要收起的那几枝里装着焦点时不动：指针路过不拆键盘正在用的子级
       */
      scheduleBranchHover: ({ context, event, prop, refs, scope }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.HOVER' || !prop('branchPopout') || prop('disabled'))
          return
        refs.get('branchHoverCancel')?.()
        refs.set('branchHoverCancel', null)
        const target = e.path
        const current = context.get('branchPath') ?? []
        // 进了刚离开的那块子级或回到它的开关：这一程走完了
        if (target.includes(refs.get('branchExit')?.value ?? ''))
          refs.set('branchExit', null)
        if (sameArray(target, current))
          return
        const commit = (): void => {
          refs.get('branchHoverCancel')?.()
          refs.set('branchHoverCancel', null)
          const path = context.get('branchPath') ?? []
          if ((context.get('value') ?? null) == null || sameArray(target, path) || closingHoldsFocus(scope, path, target))
            return
          const opened = target.at(-1)
          const auto = context.get('branchAuto')
          context.set('branchAuto', opened != null && !path.includes(opened) ? opened : (auto != null && target.includes(auto) ? auto : null))
          context.set('branchPath', target)
          if (!target.includes(refs.get('branchExit')?.value ?? ''))
            refs.set('branchExit', null)
        }
        const exit = refs.get('branchExit')
        // 这一下要收起指针刚离开的那一枝：之后每动一下都判一次是不是正赶往它
        if (!exit || target.includes(exit.value) || !current.includes(exit.value)) {
          refs.set('branchHoverCancel', setTimeoutEffect(commit, HOVER_INTENT_OPEN_DELAY))
          return
        }
        /**
         * 这一点在不在离开点与那块子级围出的安全三角里。落点就是离开点时（同一下移动先离开那一行、再进这一行）
         * 还看不出方向，不算
         */
        const heading = (point: HoverPoint | undefined): boolean => {
          if (!point || Math.hypot(point.x - exit.point.x, point.y - exit.point.y) < 1)
            return false
          const box = scope.getById(navigationMenuPartId(scope, 'branch-content', exit.value))?.getBoundingClientRect()
          return !!box && pointInPolygon(point, safeTriangle(exit.point, { x: box.x, y: box.y, width: box.width, height: box.height }))
        }
        // 赶路时等停滞上限、每动一下续上；不朝那块子级去就按悬停意图等，已经在等的不因移动重新起算
        let stalling = heading(e.point)
        let wait = setTimeoutEffect(commit, stalling ? HOVER_INTENT_CLOSE_DELAY : HOVER_INTENT_OPEN_DELAY)
        const doc = scope.getDoc()
        const onMove = (move: PointerEvent): void => {
          if (heading({ x: move.clientX, y: move.clientY })) {
            wait()
            stalling = true
            wait = setTimeoutEffect(commit, HOVER_INTENT_CLOSE_DELAY)
          }
          else if (stalling) {
            wait()
            stalling = false
            wait = setTimeoutEffect(commit, HOVER_INTENT_OPEN_DELAY)
          }
        }
        doc.addEventListener('pointermove', onMove, { passive: true })
        refs.set('branchHoverCancel', () => {
          wait()
          doc.removeEventListener('pointermove', onMove)
        })
      },
      /** 指针离开一行弹出着的开关：记下离开点，随后落到别处时据它判断是不是正赶往这块子级 */
      recordBranchExit: ({ context, event, prop, refs }) => {
        const e = event.current()
        if (e.type === 'BRANCH.EXIT' && prop('branchPopout') && (context.get('branchPath') ?? []).includes(e.value))
          refs.set('branchExit', { value: e.value, point: e.point })
      },
      /** 侧向弹出时焦点落到一行：不在这一行路上的子级当场收起，键盘走出一枝子级它就合上。 */
      focusBranch: ({ context, event, prop }) => {
        const e = event.current()
        if (e.type !== 'BRANCH.FOCUS' || !prop('branchPopout'))
          return
        const path = context.get('branchPath') ?? []
        let kept = 0
        while (kept < path.length && path[kept] === e.path[kept])
          kept++
        if (kept < path.length) {
          context.set('branchPath', path.slice(0, kept))
          if (!path.slice(0, kept).includes(context.get('branchAuto') ?? ''))
            context.set('branchAuto', null)
        }
      },
      /**
       * 侧向弹出的子级各自跟着开关落位：展开路径上的每一枝挂一份定位跟踪，收起的撤下。新展开的先清掉上一次的落点
       * （页面滚过就不作数了），收起的留着落点原地淡出。面板收起时一并撤下，退场期间不再追位置
       */
      syncBranchPopouts: ({ context, prop, refs, scope, flush }) => {
        const trackers = refs.get('branchTrackers')
        const open = prop('branchPopout') && (context.get('value') ?? null) != null ? (context.get('branchPath') ?? []) : []
        for (const [value, stop] of trackers) {
          if (open.includes(value))
            continue
          stop()
          trackers.delete(value)
        }
        for (const value of open) {
          if (trackers.has(value))
            continue
          const stop = trackOverlayPosition({
            engine: refs.get('position'),
            flush,
            getAnchor: () => scope.getById(navigationMenuPartId(scope, 'branch-trigger', value)),
            getFloating: () => scope.getById(navigationMenuPartId(scope, 'branch-content', value)),
            options: () => branchPopoutOptions(scope, value, prop('dir')),
            clear: () => {
              const { [value]: _stale, ...rest } = context.get('branchPlacements') ?? {}
              context.set('branchPlacements', rest)
            },
            onResult: result => context.set('branchPlacements', { ...context.get('branchPlacements'), [value]: result }),
          })
          if (stop)
            trackers.set(value, stop)
        }
      },
      dropBranchPopouts: ({ refs }) => {
        refs.get('branchHoverCancel')?.()
        refs.set('branchHoverCancel', null)
        refs.set('branchExit', null)
        const trackers = refs.get('branchTrackers')
        for (const stop of trackers.values())
          stop()
        trackers.clear()
      },
      releaseWhenInert: ({ context, prop }) => {
        if (context.get('pressedPart') == null || !prop('disabled'))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      setValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'TRIGGER.POINTER' && e.type !== 'TRIGGER.FOCUS' && e.type !== 'TRIGGER.TOGGLE' && e.type !== 'VALUE.SET')
          return
        context.set('value', e.value)
        // 记下悬停/聚焦弹出的那一项；显式激活与程序化改写都不算自动
        const auto = e.type === 'TRIGGER.POINTER' || e.type === 'TRIGGER.FOCUS'
        context.set('autoValue', auto ? e.value : null)
      },
      clearValue: ({ context }) => {
        context.set('value', null)
        context.set('autoValue', null)
      },
      clearAutoValue: ({ context }) => context.set('autoValue', null),
      setPendingValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.POINTER' || e.type === 'TRIGGER.FOCUS')
          context.set('pendingValue', e.value)
      },
      commitPendingValue: ({ context }) => {
        const pending = context.get('pendingValue')
        if (pending == null)
          return
        context.set('value', pending)
        context.set('autoValue', pending)
        context.set('pendingValue', null)
      },
      clearPendingValue: ({ context }) => context.set('pendingValue', null),

      /**
       * 每个面板独立登记 Presence。注销必须与当前句柄身份一致，防止旧组件的迟到 cleanup
       * 误删同 value 的新句柄；若卸载的是正在退场的面板，则不再等待视觉回调，立即释放。
       */
      setPresence: ({ refs, context, event, action }) => {
        const e = event.current()
        if (e.type !== 'PRESENCE.SET')
          return
        const presences = refs.get('presences')
        const current = presences.get(e.value)
        if (e.connected) {
          presences.set(e.value, e.presence)
          refs.get('detachedValues').delete(e.value)
          if (current !== e.presence
            && context.get('exitPending')
            && refs.get('layerValue') === e.value) {
            const exitDispose = refs.get('exitDispose')
            refs.set('exitDispose', null)
            exitDispose?.()
          }
          return
        }
        if (current !== e.presence)
          return
        presences.delete(e.value)
        refs.get('detachedValues').add(e.value)
        if (refs.get('layerValue') === e.value)
          action([(context.get('value') ?? null) == null ? 'releaseLayer' : 'dropLayer'])
      },

      /**
       * 层的进出栈跟着展开项走：有面板展开就入栈，都收起就出栈。
       * 常驻栈会占死栈顶、堵掉下层浮层的 Escape，所以只在展开期间在场。
       */
      syncLayer: ({ refs, context, scope, send, action, flush }) => {
        const value = context.get('value') ?? null
        const open = value != null
        const live = refs.get('layerDispose') != null
        // 有 DOM 的宿主登记预取：文档上第一次有交互就在后台取浮层按需块
        if (refs.get('config'))
          prefetchOverlayKit(scope.getDoc())
        if (open) {
          // 重开或切项先废弃旧退场订阅，沿用原 Layer；旧 Presence 租约由适配器取消。
          const exitDispose = refs.get('exitDispose')
          if (exitDispose) {
            refs.set('exitDispose', null)
            exitDispose()
          }
          context.set('exitPending', false)
          // 还在等开在面板里的层退栈时重开：沿用原层，不再释放
          const releaseWait = refs.get('layerReleaseWait')
          if (releaseWait) {
            refs.set('layerReleaseWait', null)
            releaseWait()
          }
          // 首帧尚未登记 Presence 时维持既有入层行为；只有适配器明确报告卸载才不保留空 Layer。
          if (refs.get('detachedValues').has(value)) {
            if (live || refs.get('layerValue') != null)
              action(['dropLayer'])
            return
          }
          refs.set('layerValue', value)
          if (live)
            return
        }
        else {
          const layerValue = refs.get('layerValue')
          if (layerValue == null) {
            context.set('exitPending', false)
            if (live)
              action(['releaseLayer'])
            return
          }
          if (refs.get('exitDispose'))
            return
          const presence = refs.get('presences').get(layerValue)
          // 没有视觉闸门（SSR/纯逻辑宿主）或视觉早已卸载时不等退场，当场释放。
          if (!presence || !presence.rendered) {
            action(['releaseLayer'])
            return
          }
          context.set('exitPending', true)
          let exitDispose: Cleanup | null = null
          const finish = (): void => {
            if (refs.get('exitDispose') !== exitDispose)
              return
            refs.set('exitDispose', null)
            if ((context.get('value') ?? null) == null && refs.get('layerValue') === layerValue)
              action(['releaseLayer'])
          }
          exitDispose = presence.onExitComplete(finish)
          refs.set('exitDispose', exitDispose)
          return
        }
        const config = refs.get('config')
        const registerLayer = refs.get('registerLayer')
        // 无 DOM 环境（纯逻辑测试 / SSR）：状态照常转移，不入栈
        if (!config || !registerLayer)
          return
        // 消解层在浮层按需块里：还没到就等它，到了重走一遍本动作，以那一刻的展开项为准
        if (!overlayKit()) {
          if (!refs.get('layerKitWait')) {
            refs.set('layerKitWait', whenOverlayKit(() => {
              refs.set('layerKitWait', null)
              action(['syncLayer'])
            }))
          }
          return
        }

        /** 当前展开项对应的 trigger，集合现查不缓存。 */
        const openTrigger = (): HTMLElement | null => {
          const current = context.get('value') ?? null
          if (current == null)
            return null
          return queryItems(refs.get('getListEl')(), navigationMenuTriggerQuery)
            .find(el => itemValue(el) === current) ?? null
        }

        const cleanup = setupLayerTransaction(registerLayer, (layer, defer) => {
          const dismiss = requireOverlayKit().createDismissLayer({
            config,
            layer,
            onDismiss: (reason) => {
              // 焦点在展开的子级里按 Escape：只收焦点所在的那一枝、焦点还给它的开关，外面几层与面板仍开着，
              // 一层层按回去才收起面板
              const branch = reason === 'escape-key' ? branchHoldingFocus(scope, context.get('branchPath') ?? []) : null
              if (branch) {
                send({ type: 'BRANCH.DISMISS', value: branch.value })
                focusItem(branch.trigger)
                return
              }
              // Escape 把焦点归还给刚被收起的那个 trigger，焦点本就在导航外时不去抢。
              // 落点要在收起之前查，收起之后 value 就没了
              const holdsFocus = contains(layer.node(), scope.getActiveElement())
              const trigger = reason === 'escape-key' && holdsFocus ? openTrigger() : null
              send({ type: 'DISMISS' })
              focusItem(trigger)
            },
          })
          defer(() => dismiss.dispose())
        }, { registry: config.layerRegistry, flush })
        refs.set('layerDispose', cleanup)
      },
      /**
       * 面板收起、退场播完之后释放层。开在面板里的层（比如面板里一个链接的提示）还压在上面时视觉先收尾，
       * 层留到它们退栈再释放：一次层外按下可以把提示和面板一并收起，面板的层先走即乱序。
       * 等的期间重开沿用原层；机器停止走 dropLayer，不等。
       */
      releaseLayer: ({ refs, context, action }) => {
        const nested = refs.get('layerDispose')?.nested
        if (!nested?.pending()) {
          action(['dropLayer'])
          return
        }
        const exitDispose = refs.get('exitDispose')
        refs.set('exitDispose', null)
        exitDispose?.()
        refs.set('layerValue', null)
        context.set('exitPending', false)
        if (refs.get('layerReleaseWait'))
          return
        let stop: Cleanup | null = null
        stop = nested.subscribe(() => {
          // 订阅撤掉之前已经排上的那一次不算
          if (refs.get('layerReleaseWait') === stop && !nested.pending())
            action(['dropLayer'])
        })
        refs.set('layerReleaseWait', stop)
      },
      dropLayer: ({ refs, context }) => {
        const kitWait = refs.get('layerKitWait')
        refs.set('layerKitWait', null)
        kitWait?.()
        const releaseWait = refs.get('layerReleaseWait')
        refs.set('layerReleaseWait', null)
        releaseWait?.()
        const exitDispose = refs.get('exitDispose')
        refs.set('exitDispose', null)
        exitDispose?.()
        refs.set('layerValue', null)
        context.set('exitPending', false)
        const cleanup = refs.get('layerDispose')
        refs.set('layerDispose', null)
        cleanup?.()
      },

      /** 量指示条；同步与推迟各量一遍，后者补上 WC 侧首帧才写入的身份标记。 */
      measureIndicator: (params) => {
        const { refs, prop, context, flush } = params
        const run = (): void => {
          const list = refs.get('getListEl')()
          const value = context.get('value') ?? null
          // 量到的落点交给液态指示器：液态档下选中项一变，两沿走弹簧过去；其余直接落定
          const place = (box: NavigationMenuIndicatorRect | null): void => {
            const liquid = refs.get('liquidIndicator')
            if (liquid) {
              liquid.place(box, value)
            }
            else {
              // 指示器的落位器建起之前（挂载即量的那一次）：首次落位，直接到位
              indicatorPresenceOf(params).set(box)
              context.set('indicatorInstant', true)
            }
          }
          if (!list || value == null) {
            place(null)
            return
          }
          const trigger = queryItems(list, navigationMenuTriggerQuery).find(el => itemValue(el) === value)
          if (!trigger) {
            place(null)
            return
          }
          // 量排布位而不是 rect：导航栏放在正在缩放进场的浮层里时 rect 量到的是缩小后的值。
          // 方向缺省从列表现读，与皮肤按 :dir(rtl) 翻转位移同一个来源
          place(measureIndicatorBox(list, trigger, prop('dir')))
        }
        run()
        flush(run)
      },
    },
    effects: {
      /** 液态档的双沿指示器：建好放进 refs，先把眼下的落点交给它，之后的落位都经它走。 */
      trackLiquidIndicator: (params) => {
        const { refs, prop, context } = params
        const liquid = createLiquidIndicator({
          axis: () => (prop('orientation') === 'vertical' ? 'block' : 'inline'),
          host: () => refs.get('getListEl')(),
          onFrame: (box, stretch, instant) => {
            indicatorPresenceOf(params).set(box)
            context.set('indicatorStretch', stretch)
            context.set('indicatorInstant', instant)
          },
        })
        liquid.place(context.get('indicator'), context.get('value'))
        refs.set('liquidIndicator', liquid)
        return () => {
          liquid.dispose()
          refs.get('indicatorPresence')?.dispose()
          refs.set('indicatorPresence', null)
          refs.set('liquidIndicator', null)
        }
      },
      /** 列表或入口变尺寸、入口增减、字体加载完成都会让指示条错位：合并到一帧重量。 */
      trackIndicatorLayout: ({ refs, scope, action, flush }) => {
        let disposed = false
        let stop: (() => void) | undefined
        const win = scope.getWin()
        // React 的祖先 ref 在子组件 layout effect 之后才附着，延到提交后的微任务再取
        flush(() => {
          win.queueMicrotask(() => {
            if (disposed)
              return
            const list = refs.get('getListEl')()
            if (!list)
              return
            stop = trackIndicatorLayout(win, {
              container: list,
              items: () => queryItems(list, navigationMenuTriggerQuery),
              onChange: () => action(['measureIndicator']),
            })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
      // 挂 resize 监听器重量指示条；disposed 标记挡掉 cleanup 后仍被触发的那一次
      trackResize: ({ scope, action }) => {
        let disposed = false
        const win = scope.getWin()
        const onResize = (): void => {
          if (!disposed)
            action(['measureIndicator'])
        }
        win.addEventListener('resize', onResize)
        return () => {
          disposed = true
          win.removeEventListener('resize', onResize)
        }
      },
      waitForOpenDelay: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: 'after.openDelay' }), prop('openDelay') ?? NAVIGATION_MENU_DELAY),
      waitForCloseDelay: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: 'after.closeDelay' }), prop('closeDelay') ?? NAVIGATION_MENU_CLOSE_DELAY),
      waitForSkipDelay: ({ prop, send }) =>
        setTimeoutEffect(() => send({ type: 'after.skipDelay' }), prop('skipDelay') ?? NAVIGATION_MENU_SKIP_DELAY),
    },
  },
})
