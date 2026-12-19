/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, HoverIntentTracker, Placement } from '@xihan-ui/core'
import type { MenuAnchorPort } from '../shared/collection/menu-machine'
import type { MenuFocusIntent, MenuSchema } from './menu.types'
import { DIAGNOSTIC_CODES, reportDiagnostic, setup, trackHoverIntent } from '@xihan-ui/core'
import { menuAnchorEl, menuItemPress, menuLayerRelease, menuMachineGuards, menuPopupActions, menuPopupContext, menuPopupRefs, pickMenuAnchor, repickMenuAnchor, revealMenuAnchor } from '../shared/collection/menu-machine'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened } from '../shared/disclosure/disclosure-mount'
import { pointerAtRest, retainPointerRest } from '../shared/dom/pointer-rest'
import { trackExternalAnchorAria } from '../shared/overlay/external-anchor'
import { clearOpenedAtMount, openAtMount } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { overlayCloseOnDismiss, reclaimLostFocus, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { menuAnatomy, menuItemQuery } from './menu.anatomy'

const { createMachine } = setup<MenuSchema>()

/** 未指定 placement 时的默认落位。 */
export const MENU_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 子菜单贴着触发条目的侧向展开，其余菜单从触发器下方展开。 */
export function menuFallbackPlacement(submenu: boolean | undefined, dir: string | undefined): Placement {
  // 不是子菜单：沿用默认落位
  if (!submenu)
    return MENU_DEFAULT_PLACEMENT
  return dir === 'rtl' ? 'left-start' : 'right-start'
}

/**
 * 这张菜单悬停就展开：写了 openOnHover 按它，没写时子菜单开启、普通菜单关闭。
 * 登记层时写进 opensOnHover：悬停就出现的菜单压在别的层上面不代表开在里面，只护着它开在其内容里的层。
 */
export function menuOpensOnHover(props: Pick<MenuSchema['props'], 'openOnHover' | 'submenu'>): boolean {
  return props.openOnHover ?? !!props.submenu
}

/** 挑锚点要读写的那几样：锚点记在 focusedValue，落点意图取本次展开的 focusIntent。 */
function anchorPort({ refs, context, state, flush }: Pick<Parameters<ActionFn<MenuSchema>>[0], 'refs' | 'context' | 'state' | 'flush'>): MenuAnchorPort {
  return {
    flush,
    open: () => state.get() === 'open',
    intent: () => context.get('focusIntent'),
    content: () => refs.get('getContentEl')(),
    itemQuery: menuItemQuery,
    get: () => context.get('focusedValue'),
    set: value => context.set('focusedValue', value),
  }
}

// startPress / endPress / releasePress：条目按压认 PRESS.*
const itemPress = menuItemPress<MenuSchema>({ start: 'PRESS.START', end: 'PRESS.END' })

export const menuMachine = createMachine({
  name: 'menu',
  context: ({ cell, prop }) => ({
    // 首帧标记、定位结果、焦点锚点、焦点归还、条目按压与勾选 / 单选两格见 menuPopupContext
    ...menuPopupContext({ cell, prop }),
    focusIntent: cell<MenuFocusIntent>(() => ({ defaultValue: 'first' })),
  }),
  refs: () => ({
    ...menuPopupRefs(),
    getAnchorEl: () => null,
    getHoverBranches: () => [],
    cancelHoverOpen: null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 悬停意图跟机器不跟状态位：关着要接得住进入、开着要接得住离开
  // 外部锚点上的读屏属性跟着展开态与 anchor 走，同样常驻
  effects: ['trackHover', 'trackLayer', 'trackAnchorAria', 'trackPointerRest'],
  // 受控时用户事件只发意图，宿主写回 open 后由 watch 派发 CONTROLLED.*
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 按住途中整张菜单被禁用：条目不再派 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenDisabled']))
    // 展开期间换了外部锚点：定位跟着重挂，层与焦点域原地不动
    track([() => prop('anchor')], () => action(['reanchor']))
  },
  // 按压通道：条目按 value 记按住的那条，两个状态都认 PRESS.*；禁用的菜单与条目不进
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'CHECKBOX.VALUE.SET': { actions: ['setCheckboxValue'] },
    'RADIO.VALUE.SET': { actions: ['setRadioValue'] },
  },
  states: {
    // closed：菜单收起；任何打开事件都转到 open
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控只发意图，非受控落 target；落焦端与焦点归还策略先记进 context
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 收起时 TOGGLE 等同 OPEN：open 受控时只发打开意图，等宿主写回；非受控才转入 open。两条都先记焦点落点与焦点归还
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // open：菜单展开；条目导航、选中与关闭都在这里
    open: {
      // 进入展开态时挑好锚点，由它认领 tabindex=0。lazyMount 下条目这一帧才挂上，挑锚点靠下面推迟一帧的补挑
      entry: ['markOpened', 'setInitialFocusedValue'],
      // 收起即松开：按住 Enter 选中条目后菜单收起，条目随内容一起藏起，不会再来 keyup 或 blur。
      // 在途的悬停展开一并作废：指针刚进触发器就点开又收起时，那次计时到点会把菜单又打开
      exit: ['clearFocusedValue', 'clearTypeahead', 'releasePress', 'cancelHoverOpen'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition'],
      on: {
        // 两条候选：open 受控时只发关闭意图，等宿主写回；非受控直接转入 closed。都先记焦点是否归还
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 展开时 TOGGLE 等同 CLOSE，两条候选的命中条件同上
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 选中即关闭：先发选中详情再收起
        'ITEM.SELECT': [
          { guard: 'keepsMenuOpen', actions: ['selectChoice', 'invokeOnItemSelect'] },
          { guard: 'isOpenControlled', actions: ['selectChoice', 'invokeOnItemSelect', 'setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['selectChoice', 'invokeOnItemSelect', 'setReturnFocus', 'invokeOnClose'] },
        ],
        'ITEM.FOCUS': { actions: ['setFocusedValue'] },
        'FOCUS.CLEAR': { actions: ['clearFocusedValue'] },
        // 焦点条目被移出 DOM：重挑锚点，并把掉到页面上的焦点取回来
        'ITEM.LOST': { actions: ['repickFocusedValue', 'reclaimLostFocus'] },
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<MenuSchema>(),
      // 整张菜单禁用一票否决，条目自身的禁用由 connect 判定后随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return !prop('disabled') && !(e.type === 'PRESS.START' && e.disabled)
      },
      ...menuMachineGuards<MenuSchema>(),
    },
    actions: {
      ...controlledOpenActions<MenuSchema>({ reason: true }),
      // 选中写值、条目焦点锚点、连打缓冲与重挂定位见 menuPopupActions
      ...menuPopupActions<MenuSchema>(),
      clearOpenedAtMount,
      markOpened,
      // 作废在途的悬停展开；不是悬停展开的菜单没有这个句柄
      cancelHoverOpen: ({ refs }) => refs.get('cancelHoverOpen')?.(),
      startPress: itemPress.start,
      endPress: itemPress.end,
      releasePress: itemPress.release,
      // 整张菜单被禁用时，松开正被按住的条目
      releaseWhenDisabled: ({ context, prop }) => {
        // 变成禁用才松开；恢复可用不处理
        if (prop('disabled'))
          context.set('pressedValue', null)
      },
      // 记下这次展开后焦点落在哪：首项、末项或不预选，缺省首项
      setFocusIntent: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'OPEN' || e.type === 'TOGGLE')
          context.set('focusIntent', e.focus ?? 'first')
      },
      // Tab 与层外交互时不归还焦点；Escape、选中条目、再点 trigger 一律归还
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside' || e.src === 'hover')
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

      // 悬停触发：进锚点延时开、经安全三角离开才收。挂载后推迟一拍再接线，
      // 机器启动那一刻锚点元素还没就位
      trackHover: ({ refs, prop, send, flush }) => {
        // 不是悬停展开的菜单：不接悬停意图，也就没有清理函数
        if (!menuOpensOnHover({ openOnHover: prop('openOnHover'), submenu: prop('submenu') }))
          return undefined
        let tracker: HoverIntentTracker | undefined
        let disposed = false
        flush(() => {
          // 效应已被清理：不再接线
          if (disposed)
            return
          const trigger = refs.get('getAnchorEl')()
          // 无渲染器或锚点未在场时没有可观察目标；下次状态效应建立时重新解析。
          if (!trigger)
            return
          tracker = trackHoverIntent({
            trigger,
            getContentEl: () => refs.get('getContentEl')(),
            getHoverBranches: () => refs.get('getHoverBranches')(),
            openDelay: prop('openDelay'),
            closeDelay: prop('closeDelay'),
            // 键盘把父层滚走、入口到了停着的鼠标下面：不算悬停，子菜单不自己弹开
            isAtRest: pointerAtRest,
            onOpenIntent: () => send({ type: 'OPEN', focus: 'none' }),
            // 悬停意图判定该关：发关闭事件（来源 hover，不归还焦点），并把残留的焦点让给父层
            onCloseIntent: () => {
              send({ type: 'CLOSE', src: 'hover' })
              // 悬停收口时焦点若还留在触发条目或本层 content 上，让渡给父层 content：
              // 父层 content 的 onFocus 会把父层锚点清掉，触发条目不残留高亮
              const trigger = refs.get('getAnchorEl')()
              const content = refs.get('getContentEl')()
              const active = trigger?.ownerDocument.activeElement
              // 焦点还停在触发条目或本层 content 上，才让给父层 content
              if (trigger && (active === trigger || (content != null && active === content)))
                trigger.closest<HTMLElement>('[data-part="content"]')?.focus()
            },
          })
          refs.set('cancelHoverOpen', tracker.cancelOpen)
        })
        return () => {
          disposed = true
          tracker?.()
          refs.set('cancelHoverOpen', null)
        }
      },
      // 挂载定位引擎，结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, state, flush }) => trackOverlayPosition({
        // 无引擎时不定位
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        // anchor 变了由 watch 调这个句柄重挂一轮
        onSchedule: schedule => refs.set('reanchor', schedule),
        // 锚点取外部 anchor，没给就取 trigger 部件
        getAnchor: () => {
          const anchor = prop('anchor') ?? refs.get('getAnchorEl')()
          // 两者都没有：无处可定位，报诊断
          if (!anchor) {
            reportDiagnostic({
              code: DIAGNOSTIC_CODES.overlayMissingAnchor,
              level: 'warn',
              scope: menuAnatomy.name,
              message: '菜单展开了却没有锚点：既没给 anchor，也找不到 trigger 部件。'
                + '渲染一个 trigger，或者把打开它的按钮交给 anchor',
            })
          }
          return anchor
        },
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? menuFallbackPlacement(prop('submenu'), prop('dir')),
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          arrow: true,
          size: true,
        }),
        onResult: result => context.set('position', result),
        // 打开后露出落焦的那一条，没有就从头看起
        reveal: floating => revealMenuAnchor(anchorPort({ refs, context, state, flush }), floating),
      }),
      // 外部锚点上的 aria-haspopup / aria-expanded / aria-controls：展开期间写上，收起或换锚点时还原
      trackAnchorAria: ({ prop, state, scope, track }) => trackExternalAnchorAria({
        anchor: () => prop('anchor'),
        open: () => state.get() === 'open',
        haspopup: 'menu',
        controls: () => scope.ids('menu', 'content').content,
        track,
      }),
      // Layer、DismissableLayer 与 FocusScope 共用本实例 Presence；父子菜单各自保留自己的 Layer。
      trackLayer: ({ refs, prop, context, send, flush, scope, state, track }) => {
        const release = menuLayerRelease(() => refs.get('config'), scope)
        return trackPresenceResources({
          presence: () => refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境时不挂副作用
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.get() === 'open',
            onLayer: release.onLayer,
            onDismiss: overlayCloseOnDismiss(send),
            focusScope: {
              // 每次读最新 ref，容器晚一拍就位也能命中
              container: () => refs.get('getContentEl')(),
              // 显式指定初始焦点为锚点条目，每次求值现查。
              // 没有 content 或还没有锚点条目时是 null：不指定初始焦点，交给焦点域兜底落到 content
              initialFocus: () => menuAnchorEl(anchorPort({ refs, context, state, flush })),
              restoreFocus: () => context.get('returnFocus'),
              // 给了外部锚点就还给它
              restoreTarget: () => prop('anchor') ?? refs.get('getAnchorEl')(),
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
