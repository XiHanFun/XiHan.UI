/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, VirtualAnchor } from '@xihan-ui/core'
import type { MenuAnchorPort } from '../shared/collection/menu-machine'
import type { ContextMenuFocusIntent, ContextMenuPoint, ContextMenuSchema } from './context-menu.types'
import { DIAGNOSTIC_CODES, reportDiagnostic, setTimeoutEffect, setup } from '@xihan-ui/core'
import { menuAnchorEl, menuItemPress, menuLayerRelease, menuMachineGuards, menuPopupActions, menuPopupContext, menuPopupRefs, pickMenuAnchor, repickMenuAnchor, revealMenuAnchor } from '../shared/collection/menu-machine'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened } from '../shared/disclosure/disclosure-mount'
import { retainPointerRest } from '../shared/dom/pointer-rest'
import { clearOpenedAtMount, openAtMount } from '../shared/overlay/opened-at-mount'
import { OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { overlayCloseOnDismiss, reclaimLostFocus, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { contextMenuAnatomy, contextMenuItemQuery } from './context-menu.anatomy'
import { watchInnerTabStop } from './context-menu.inner-tab-stop'

const { createMachine } = setup<ContextMenuSchema>()

const parts = contextMenuAnatomy.build()
/** 菜单自己的浮层：作者把它嵌在触发区里时，里面的条目不算触发区的 Tab 位。 */
const OWN_OVERLAY_SELECTOR = `${parts.positioner.selector}, ${parts.content.selector}`

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const CONTEXT_MENU_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST
/** 与共享的 OVERLAY_OFFSET 不同：上下文菜单的锚点就是指针位置本身，面板贴着光标长出来，不留间距。 */
export const CONTEXT_MENU_DEFAULT_OFFSET = 0
/** 触摸端长按多久算触发。 */
export const CONTEXT_MENU_LONG_PRESS_DELAY = 700
/** 长按期间允许的手指抖动像素；触摸屏上按住不动也有几像素漂移，零容差长按永远触发不了。 */
export const CONTEXT_MENU_MOVE_TOLERANCE = 10

/** 坐标按分量比；按引用比会把同一坐标的重复写入判成变了，定位白重挂一次。 */
function samePoint(a: ContextMenuPoint | null, b: ContextMenuPoint | null | undefined): boolean {
  // 同一个引用（含同为 null）视为相等
  if (a === b)
    return true
  // 只有一边为空：必然不等
  if (!a || !b)
    return false
  return a.x === b.x && a.y === b.y
}

/** 触发区的起始角。没有光标坐标时的锚点，与键盘入口（ContextMenu / Shift+F10）同一条规则。 */
function triggerOrigin(el: HTMLElement | null): ContextMenuPoint | null {
  // 没有触发区节点：取不到起始角
  if (!el)
    return null
  const rect = el.getBoundingClientRect()
  return { x: rect.x, y: rect.y }
}

/** 挑锚点要读写的那几样：锚点记在 focusedValue，落点意图取本次展开的 focusIntent。 */
function anchorPort({ refs, context, state, flush }: Pick<Parameters<ActionFn<ContextMenuSchema>>[0], 'refs' | 'context' | 'state' | 'flush'>): MenuAnchorPort {
  return {
    flush,
    open: () => state.get() === 'open',
    intent: () => context.get('focusIntent'),
    content: () => refs.get('getContentEl')(),
    itemQuery: contextMenuItemQuery,
    get: () => context.get('focusedValue'),
    set: value => context.set('focusedValue', value),
  }
}

// startItemPress / endItemPress / releaseItemPress：PRESS.* 归触发区的长按，条目按压走 ITEM.PRESS.*
const itemPress = menuItemPress<ContextMenuSchema>({ start: 'ITEM.PRESS.START', end: 'ITEM.PRESS.END' })

export const contextMenuMachine = createMachine({
  name: 'context-menu',
  context: ({ cell, prop }) => ({
    // 首帧标记、定位结果、焦点锚点、焦点归还、条目按压与勾选 / 单选两格见 menuPopupContext。
    // 其中 pressedValue 只记条目：触发区的长按是另一回事（pressing 状态），不共用这一格
    ...menuPopupContext({ cell, prop }),
    point: cell<ContextMenuPoint | null>(() => ({ defaultValue: null, isEqual: samePoint })),
    pressPoint: cell<ContextMenuPoint | null>(() => ({ defaultValue: null, isEqual: samePoint })),
    focusIntent: cell<ContextMenuFocusIntent>(() => ({ defaultValue: 'none' })),
    // 触发区里作者内容自带 Tab 位：由 trackInnerTabStop 盯着 DOM 回填
    innerTabStop: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    ...menuPopupRefs(),
    getTriggerEl: () => null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackInnerTabStop', 'trackPointerRest'],
  // 监听属性与坐标的变化，驱动受控同步、禁用收起与坐标重挂
  watch: ({ track, prop, context, action }) => {
    // 受控（open 给定）时用户事件只发意图、不自改状态，由这条 track 派发 CONTROLLED.* 回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 展开途中转为禁用：收起（受控时只发意图），按住的条目一并松开
    track([() => prop('disabled')], () => action(['closeWhenDisabled']))
    // 展开期间坐标还会变（在别处再右键）：定位跟着坐标重挂，而层与焦点域原地不动。
    track([context.dep('point')], () => action(['reanchor']))
  },
  // 条目按压通道：按 value 记按住的那条，与开合无关；禁用条目不进
  on: {
    'ITEM.PRESS.START': { guard: 'canPressItem', actions: ['startItemPress'] },
    'ITEM.PRESS.END': { actions: ['endItemPress'] },
    'CHECKBOX.VALUE.SET': { actions: ['setCheckboxValue'] },
    'RADIO.VALUE.SET': { actions: ['setRadioValue'] },
  },
  states: {
    // closed：菜单收起，等右键、菜单键、命令式展开或长按开始
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知。
        // 坐标、落焦端、焦点归还策略先记进 context：受控时转移那一拍走 CONTROLLED.OPEN，读不到原事件
        'CONTEXT.MENU': [
          { guard: 'isDisabled' },
          { guard: 'isOpenControlled', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 命令式展开（openAt / setOpen）：禁用则忽略；受控只发意图；非受控才转到 open，候选与 CONTEXT.MENU 一致
        'OPEN': [
          { guard: 'isDisabled' },
          { guard: 'isOpenControlled', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 长按只是"开始计时"，此刻还什么都没发生：不发回调、不动坐标；禁用时不计时
        'PRESS.START': [
          { guard: 'isDisabled' },
          { target: 'pressing', actions: ['setPressPoint'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // 触摸端的长按计时窗口。手指抬起、滑走或计时被打断都退回 closed，一个回调也不发。
    pressing: {
      effects: ['trackLongPress'],
      on: {
        // 长按计时走完：禁用则放弃回到 closed；受控只发意图；非受控以按下那一刻的坐标展开
        'after.longPressDelay': [
          { guard: 'isDisabled', target: 'closed' },
          { guard: 'isOpenControlled', actions: ['setPointFromPress', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setPointFromPress', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 容差之内的抖动不算滑走：不匹配守卫就没有转移，计时继续
        'PRESS.MOVE': { guard: 'movedBeyondTolerance', target: 'closed' },
        'PRESS.END': { target: 'closed' },
        // 带鼠标的触摸设备上右键仍可直达，不必等长按走完
        'CONTEXT.MENU': [
          { guard: 'isDisabled', target: 'closed' },
          { guard: 'isOpenControlled', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setPoint', 'setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
    open: {
      // 锚点在进入展开态时就位（条目常挂，收起时只是 hidden）；锚点定了才有条目认领 tabindex=0
      // lazyMount 下条目这一帧才挂上，挑锚点靠推迟一拍的补挑
      entry: ['markOpened', 'setInitialFocusedValue'],
      // 收起即松开：按住 Enter 选中条目后菜单收起，条目随内容一起藏起，不会再来 keyup 或 blur
      exit: ['clearFocusedValue', 'clearTypeahead', 'releaseItemPress'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition'],
      on: {
        // 已展开时在别处再右键：只挪锚点，不先关再开。
        // 定位由 watch 追着坐标重挂，层与焦点域全程不动
        'CONTEXT.MENU': { actions: ['setPoint'] },
        'OPEN': { actions: ['setPoint'] },
        // 关闭：受控只发意图，等宿主写回 open；非受控转到 closed。两条都先记下是否归还焦点
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 选中即关闭：先发选中详情，再走与 CLOSE 相同的收口
        'ITEM.SELECT': [
          { guard: 'keepsMenuOpen', actions: ['selectChoice', 'invokeOnItemSelect'] },
          { guard: 'isOpenControlled', actions: ['selectChoice', 'invokeOnItemSelect', 'setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['selectChoice', 'invokeOnItemSelect', 'setReturnFocus', 'invokeOnClose'] },
        ],
        'ITEM.FOCUS': { actions: ['setFocusedValue'] },
        'FOCUS.CLEAR': { actions: ['clearFocusedValue'] },
        // 焦点条目被移出 DOM：锚点悬空就没有条目认领 tabindex=0，重挑一个，并把掉到页面上的焦点取回来
        'ITEM.LOST': { actions: ['repickFocusedValue', 'reclaimLostFocus'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<ContextMenuSchema>(),
      isDisabled: ({ prop }) => !!prop('disabled'),
      // 条目自身的禁用由 connect 判定后随事件带入
      canPressItem: ({ event }) => {
        const e = event.current()
        return !(e.type === 'ITEM.PRESS.START' && e.disabled)
      },
      ...menuMachineGuards<ContextMenuSchema>(),
      // 长按期间手指滑出容差范围才算滑走；起点丢失也当作已滑走
      movedBeyondTolerance: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.MOVE')
          return false
        const from = context.get('pressPoint')
        // 起点丢了当作已经滑走
        if (!from)
          return true
        return Math.abs(e.x - from.x) > CONTEXT_MENU_MOVE_TOLERANCE
          || Math.abs(e.y - from.y) > CONTEXT_MENU_MOVE_TOLERANCE
      },
    },
    actions: {
      ...controlledOpenActions<ContextMenuSchema>({ reason: true }),
      // 选中写值、条目焦点锚点、连打缓冲与重挂定位见 menuPopupActions
      ...menuPopupActions<ContextMenuSchema>(),
      clearOpenedAtMount,
      markOpened,
      startItemPress: itemPress.start,
      endItemPress: itemPress.end,
      releaseItemPress: itemPress.release,
      // 展开途中被禁用：展开态发 CLOSE，长按计时态发 PRESS.END，让状态自己退回 closed
      closeWhenDisabled: ({ prop, context, state, send }) => {
        if (!prop('disabled'))
          return
        context.set('pressedValue', null)
        // 按当前所处状态选退出方式
        if (state.get() === 'open')
          send({ type: 'CLOSE' })
        else if (state.get() === 'pressing')
          send({ type: 'PRESS.END' })
      },
      // 展开期外坐标也照记：受控时状态要等宿主写回 open 才转移，届时读的就是这里存下的这一份
      setPoint: ({ context, event }) => {
        const e = event.current()
        // 右键必带坐标；OPEN 只有给了坐标才更新，命令式展开不带坐标时沿用旧锚点
        if (e.type === 'CONTEXT.MENU')
          context.set('point', { x: e.x, y: e.y })
        else if (e.type === 'OPEN' && e.x != null && e.y != null)
          context.set('point', { x: e.x, y: e.y })
      },
      // 长按走完时手指还停在起点上：锚点取按下那一刻的坐标，不取计时到点时的
      setPointFromPress: ({ context }) => {
        const from = context.get('pressPoint')
        // 按下时没记到起点：保持原坐标
        if (from)
          context.set('point', { x: from.x, y: from.y })
      },
      // 记下长按的起点，供判断滑走与到点时定位用
      setPressPoint: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressPoint', { x: e.x, y: e.y })
      },
      // 长按走完（else 分支）与右键同属指针入口，一律不预落锚点；
      // 要落点的键盘入口自带 first/last 意图
      setFocusIntent: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'CONTEXT.MENU' || e.type === 'OPEN')
          context.set('focusIntent', e.focus ?? 'none')
        else
          context.set('focusIntent', 'none')
      },
      // Tab 与层外交互关闭时不归还焦点（用户已经去了别处），其余出口一律归还触发区
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside')
        context.set('returnFocus', !handedOff)
      },
      // 展开后挑焦点锚点条目，由它认领 tabindex=0
      setInitialFocusedValue: params => pickMenuAnchor(anchorPort(params)),
      // 锚点条目离场后重挑一条
      repickFocusedValue: params => repickMenuAnchor(anchorPort(params)),
      // 持焦点的条目离场、焦点掉回 body：交给重挑出来的锚点条目，一条都停不了就交给 content
      reclaimLostFocus: params => reclaimLostFocus({
        scope: params.scope,
        flush: params.flush,
        open: () => params.state.get() === 'open',
        anchor: () => menuAnchorEl(anchorPort(params)),
        fallback: () => params.refs.get('getContentEl')(),
      }),
    },
    effects: {
      // 记鼠标停在哪、最近用的是不是键盘：连接层据此认出鼠标没动时浏览器补发的指针事件
      trackPointerRest: ({ scope }) => retainPointerRest(scope),

      // 长按计时。手指抬起/滑走会离开 pressing，效应随之撤掉，定时器一并清掉。
      trackLongPress: ({ send, prop }) =>
        setTimeoutEffect(
          () => send({ type: 'after.longPressDelay' }),
          prop('longPressDelay') ?? CONTEXT_MENU_LONG_PRESS_DELAY,
        ),
      // 触发区里有没有作者内容自带的 Tab 位：宿主提交 DOM 后开始盯，子树变了就重判
      trackInnerTabStop: ({ refs, context, flush }) => {
        let stop: (() => void) | null = null
        let disposed = false
        flush(() => {
          const trigger = refs.get('getTriggerEl')()
          // 宿主已卸载，或没有触发区节点：不盯
          if (disposed || !trigger)
            return
          stop = watchInnerTabStop(trigger, OWN_OVERLAY_SELECTOR, value => context.set('innerTabStop', value))
        })
        return () => {
          disposed = true
          stop?.()
          stop = null
        }
      },
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读。
      trackPosition: ({ refs, prop, context, state, flush }) => trackOverlayPosition({
        // 无引擎时不定位，其余照常
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        // 坐标变了由 watch 调这个钩子重挂一轮，层与焦点域原地不动
        onSchedule: schedule => refs.set('reanchor', schedule),
        // 返回菜单的虚拟锚点：光标坐标，缺省退回触发区起始角
        getAnchor: () => {
          // 受控 open、defaultOpen 直接进展开态、命令式 setOpen 未给坐标：三条路都没有光标坐标，
          // 锚点退回触发区的起始角
          const point = context.get('point') ?? triggerOrigin(refs.get('getTriggerEl')())
          // 光标坐标与触发区都拿不到：告警并放弃定位
          if (!point) {
            reportDiagnostic({
              code: DIAGNOSTIC_CODES.overlayMissingAnchor,
              level: 'warn',
              scope: contextMenuAnatomy.name,
              message: '菜单展开了却没有锚点：既没有光标坐标，也找不到 trigger 部件。'
                + '右键或 openAt(x, y) 交坐标进来，或者渲染一个 trigger 让菜单锚在它上面',
            })
            return null
          }
          // 虚拟锚点：菜单钉在这一点上，零尺寸矩形 + offset 0 即菜单角贴着它
          const anchor: VirtualAnchor = {
            getBoundingClientRect: () => ({ x: point.x, y: point.y, width: 0, height: 0 }),
          }
          return anchor
        },
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? CONTEXT_MENU_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? CONTEXT_MENU_DEFAULT_OFFSET,
          dir: prop('dir'),
          arrow: true,
          size: true,
        }),
        onResult: result => context.set('position', result),
        // 打开后露出落焦的那一条，没有就从头看起
        reveal: floating => revealMenuAnchor(anchorPort({ refs, context, state, flush }), floating),
      }),
      // Layer、DismissableLayer 与 FocusScope 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      trackLayer: ({ refs, context, send, flush, scope, state, track }) => {
        const release = menuLayerRelease(() => refs.get('config'), scope)
        return trackPresenceResources({
          presence: () => refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境不挂副作用，状态机照常转移
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.get() === 'open',
            onLayer: release.onLayer,
            onDismiss: overlayCloseOnDismiss(send),
            focusScope: {
              // 每次读最新 ref，容器晚一拍就位也能命中
              container: () => refs.get('getContentEl')(),
              // 显式指定落焦点，两种落点都不交给 Tab 序列探测。
              initialFocus: () => {
                const content = refs.get('getContentEl')()
                // 内容节点还没挂上：没有可落焦点的元素
                if (!content)
                  return null
                // 有锚点就落到该条目；条目还没挂上时返回 null，让焦点域稍后重试
                if (context.get('focusedValue') != null)
                  return menuAnchorEl(anchorPort({ refs, context, state, flush }))
                // 本轮该有锚点却还没挑出来时让焦点域重试；指针打开则焦点歇在菜单容器。
                return context.get('focusIntent') === 'none' ? content : null
              },
              restoreFocus: () => context.get('returnFocus'),
              // 触发区不占 Tab 位时它接不住焦点，归还给打开前的持有者（触发区里那个自带 Tab 位的元素）
              restoreTarget: () => context.get('innerTabStop') ? null : refs.get('getTriggerEl')(),
            },
          }),
          canRelease: release.canRelease,
          onReleaseReady: release.onReleaseReady,
          flush,
          scope,
        })
      },
    },
  },
})
