/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, PositionResult } from '@xihan-ui/core'
import type { MenuAnchorPort } from '../shared/collection/menu-machine'
import type { MenubarFocusIntent, MenubarSchema } from './menubar.types'
import {
  createTypeahead,
  focusItem,
  getActiveElementDeep,
  itemValue,
  queryItems,
  setup,
} from '@xihan-ui/core'
import { menuAnchorEl, menuChoiceContext, menuLayerRelease, menuMachineActions, menuMachineGuards, pickMenuAnchor, repickMenuAnchor, revealMenuAnchor } from '../shared/collection/menu-machine'
import { clearOpenedAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { overlayCloseOnDismiss, reclaimLostFocus, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { menubarItemQuery, menubarTriggerQuery } from './menubar.anatomy'
import { withinMenubar } from './menubar.logic'

const { createMachine } = setup<MenubarSchema>()

/** 未指定 placement 时的默认落位。 */
export const MENUBAR_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 展开一张菜单前清掉它名下的旧坐标：那是上一次展开留下的，页面滚过就不作数了。 */
function clearPlacement(context: { get: (k: 'placements') => Record<string, PositionResult>, set: (k: 'placements', v: Record<string, PositionResult>) => void }, value: string): void {
  const placements = context.get('placements')
  // 这张菜单名下没有旧坐标：无需清
  if (!(value in placements))
    return
  const { [value]: _dropped, ...rest } = placements
  context.set('placements', rest)
}

/** 挂载时展开的那一张：受控判据同 cell，显式给了 value 就以它为准，否则看 defaultValue。 */
function initialValue(prop: (key: 'value' | 'defaultValue') => string | null | undefined): string | null | undefined {
  return prop('value') !== undefined ? prop('value') : prop('defaultValue')
}

/** 挑条目锚点要读写的那几样：锚点记在 focusedItem，查询容器是当前展开的那张菜单。 */
function anchorPort({ refs, context, state, flush }: Pick<Parameters<ActionFn<MenubarSchema>>[0], 'refs' | 'context' | 'state' | 'flush'>): MenuAnchorPort {
  return {
    flush,
    open: () => state.get() === 'open',
    intent: () => context.get('focusIntent'),
    content: () => refs.get('getContentEl')(),
    itemQuery: menubarItemQuery,
    get: () => context.get('focusedItem'),
    set: value => context.set('focusedItem', value),
  }
}

/**
 * 菜单栏：一排 trigger，同时只展开一张浮层菜单。
 * 展开项存在 context.value，状态只表示有无菜单展开；value 变化后由 watch 派发 SYNC.* 转移状态。
 */
export const menubarMachine = createMachine({
  name: 'menubar',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, initialValue(prop) != null),
    value: cell<string | null>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? null,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 位置结果由 trackPosition 回填
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 逐菜单的最后一次定位：收起中的那张靠它留在原地播完退场
    placements: cell<Record<string, PositionResult>>(() => ({ defaultValue: {} })),
    // 换张进行中：两侧面板都不播进出场
    switching: cell<boolean>(() => ({ defaultValue: false })),
    // 交接中的那张：新菜单落位前它保持显示
    handoffValue: cell<string | null>(() => ({ defaultValue: null })),
    // 两个焦点锚点：focusedValue 服务 trigger 的 roving tabindex，focusedItem 服务菜单内条目导航
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    focusedItem: cell<string | null>(() => ({ defaultValue: null })),
    // 缺省 none：挂载即展开时不抢焦点
    focusIntent: cell<MenubarFocusIntent>(() => ({ defaultValue: 'none' })),
    // 最近一次由掠过/聚焦自动展开的项，供 shouldAbsorbToggle 判据用
    autoValue: cell<string | null>(() => ({ defaultValue: null })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    presenceVersion: cell<number>(() => ({ defaultValue: 0 })),
    // 按压通道：正被按住的那颗（trigger 或 item，按 value 记），与哪张菜单开着无关
    pressedPart: cell<'trigger' | 'item' | null>(() => ({ defaultValue: null })),
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    ...menuChoiceContext({ prop, cell }),
  }),
  refs: ({ prop }) => ({
    config: null,
    registerLayer: null,
    presences: new Map(),
    detachedValues: new Set(),
    layerValue: prop('value') !== undefined ? (prop('value') ?? null) : (prop('defaultValue') ?? null),
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    getRootEl: () => null,
    typeahead: createTypeahead(),
    reanchor: null,
  }),
  initialState: ({ prop }) => (initialValue(prop) != null ? 'open' : 'idle'),
  // 一排菜单共用一份行为层，但退出等待按当前 owner 的 Presence 精确配对。
  effects: ['trackLayer'],
  // 展开项变化后统一重算状态跳转、定位重挂与条目锚点
  watch: ({ track, context, prop, action }) => {
    track([context.dep('value')], () => action(['syncLayerOwner', 'syncOpenState']))
    // 按住途中整条菜单栏被禁用：部件不再派 keyup，按压面由机器自己收
    track([() => prop('disabled')], () => action(['releaseWhenDisabled']))
  },
  on: {
    // 按压通道：trigger 与 item 都按 value 记，两个状态都认；trigger 开合与按压互不影响
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    // 收起的公共出口；已收起时 clearValue 是空操作
    'CLOSE': { actions: ['setReturnFocus', 'clearValue'] },
    'MENUBAR.BLUR': { actions: ['setReturnFocus', 'clearFocusedValue', 'clearValue'] },
    // 条目失焦、焦点掉到页面上：等落定再分辨，真的离开了才补发 MENUBAR.BLUR
    'ITEM.BLUR': { actions: ['settleItemBlur'] },
    'VALUE.SET': { actions: ['setValueFromEvent'] },
    'PRESENCE.SET': { actions: ['setPresence'] },
    'CHECKBOX.VALUE.SET': { actions: ['setCheckboxValue'] },
    'RADIO.VALUE.SET': { actions: ['setRadioValue'] },
  },
  states: {
    // idle：没有菜单展开；展开项记在 context.value 里，它一有值就转入 open
    idle: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        'TRIGGER.TOGGLE': { actions: ['openFromEvent'] },
        'TRIGGER.OPEN': { actions: ['openFromEvent'] },
        // 一个菜单都没展开时掠过不展开
        'TRIGGER.POINTER': { guard: 'hasValue', actions: ['setFocusedValue', 'switchValue'] },
        'TRIGGER.FOCUS': { actions: ['setFocusedValue'] },
        'SYNC.OPEN': { target: 'open' },
      },
    },
    // open：有一张菜单展开；换张只改 context.value，不离开本状态
    open: {
      // 进入展开态时挑好条目锚点，由它认领 tabindex=0
      entry: ['setInitialFocusedItem'],
      // 先把焦点归还给 focusedValue 指向的 trigger，再清锚点。
      // 收起即松开条目：按住 Enter 选中后条目随菜单藏起，不会再来 keyup；trigger 的按压不受开合影响
      exit: ['restoreTriggerFocus', 'clearFocusedItem', 'clearTypeahead', 'releaseItemPress'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到当前 owner 真实退场释放。
      effects: ['trackPosition'],
      on: {
        // 一次点击是 focus + click 两拍：吸收紧跟聚焦的那一拍并清掉 autoValue，再点一次才走 isCurrent 收起
        'TRIGGER.TOGGLE': [
          { guard: 'shouldAbsorbToggle', actions: ['clearAutoValue'] },
          { guard: 'isCurrent', actions: ['setReturnFocus', 'clearValue'] },
          { actions: ['openFromEvent'] },
        ],
        'TRIGGER.OPEN': { actions: ['openFromEvent'] },
        // 已有菜单展开时，掠过别的 trigger 直接切换
        'TRIGGER.POINTER': { actions: ['setFocusedValue', 'switchValue'] },
        // 焦点落到相邻 trigger 时展开项跟着切换
        'TRIGGER.FOCUS': [
          { guard: 'shouldSwitch', actions: ['setFocusedValue', 'switchValue'] },
          { actions: ['setFocusedValue'] },
        ],
        // 选中即收起：先发选中详情再清 value
        'ITEM.SELECT': [
          { guard: 'keepsMenuOpen', actions: ['selectChoice', 'invokeOnItemSelect'] },
          { actions: ['selectChoice', 'invokeOnItemSelect', 'setReturnFocus', 'clearValue'] },
        ],
        'ITEM.FOCUS': { actions: ['setFocusedItem'] },
        // 焦点条目被移出 DOM：重挑锚点，并把掉到页面上的焦点取回来
        'ITEM.LOST': { actions: ['repickFocusedItem', 'reclaimLostFocus'] },
        'SYNC.CLOSE': { target: 'idle' },
      },
    },
  },
  implementations: {
    guards: {
      // 整条菜单栏禁用一票否决，部件自身的禁用由 connect 判定后随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return !prop('disabled') && !(e.type === 'PRESS.START' && e.disabled)
      },
      ...menuMachineGuards<MenubarSchema>(),
      // cell 初值可能是 undefined，先归一再判
      hasValue: ({ context }) => (context.get('value') ?? null) != null,
      // 只认 autoValue，受控下 value 在宿主写回前仍是旧值
      shouldAbsorbToggle: ({ context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.TOGGLE' && e.value === context.get('autoValue')
      },
      isCurrent: ({ context, event }) => {
        const e = event.current()
        return e.type === 'TRIGGER.TOGGLE' && e.value === (context.get('value') ?? null)
      },
      // 焦点落到别的非禁用 trigger 上才算换项
      shouldSwitch: ({ context, event }) => {
        const e = event.current()
        // 焦点落在禁用的入口上：只记锚点，不换菜单
        if (e.type !== 'TRIGGER.FOCUS' || e.disabled)
          return false
        const value = context.get('value') ?? null
        return value != null && e.value !== value
      },
    },
    actions: {
      // 选中写值、清连打缓冲、重挂定位三台菜单逐字相同，见 menuMachineActions；选中回调多带 menu，留在下面
      ...menuMachineActions<MenubarSchema>(),
      clearOpenedAtMount,
      /** 状态跟随展开项的唯一出口；换项时状态不重入，只重挂定位与条目锚点。 */
      syncOpenState: ({ context, state, send, action }) => {
        const value = context.get('value') ?? null
        const open = state.get() === 'open'
        // 没有展开项：状态应当是 idle
        if (value == null) {
          // 状态还停在 open：发 SYNC.CLOSE 转回 idle
          if (open)
            send({ type: 'SYNC.CLOSE' })
          return
        }
        // 有展开项而状态还是 idle：发 SYNC.OPEN 转入 open
        if (!open) {
          send({ type: 'SYNC.OPEN' })
          return
        }
        // 状态已是 open（换了一张菜单）：不重入状态，只重挂定位并重挑条目锚点
        action(['reanchor', 'clearFocusedItem', 'setInitialFocusedItem'])
      },

      /** value 非空时把共享行为层的 owner 推进到当前菜单；最终关闭保留最后一项供退场配对。 */
      syncLayerOwner: ({ refs, context }) => {
        const value = context.get('value') ?? null
        // 有展开项才更新
        if (value != null)
          refs.set('layerValue', value)
      },

      /** 按 value 精确维护 Presence；旧 content 的迟到 cleanup 不能删除同值的新句柄。 */
      setPresence: ({ refs, context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESENCE.SET')
          return
        const presences = refs.get('presences')
        const current = presences.get(e.value)
        // 呈现句柄挂上：登记到这张菜单名下
        if (e.connected) {
          // 同一份句柄已登记：不重复
          if (current === e.presence)
            return
          presences.set(e.value, e.presence)
          refs.get('detachedValues').delete(e.value)
          context.set('presenceVersion', context.get('presenceVersion') + 1)
          return
        }
        // 注销只认当前登记的那份：迟到的旧句柄不能删掉新的
        if (current !== e.presence)
          return
        presences.delete(e.value)
        refs.get('detachedValues').add(e.value)
        context.set('presenceVersion', context.get('presenceVersion') + 1)
      },

      // 点击或键盘显式展开某张菜单：记下焦点落点与锚点入口，换张时记交接，并清掉它名下的旧坐标
      openFromEvent: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'TRIGGER.OPEN' && e.type !== 'TRIGGER.TOGGLE')
          return
        // 点击与 Enter 用 none：焦点留在 trigger 上，不预先高亮条目
        context.set('focusIntent', e.type === 'TRIGGER.OPEN' ? (e.focus ?? 'first') : 'none')
        context.set('focusedValue', e.value)
        // 之前已有展开的才算换张；首次展开照常播进场
        context.set('switching', context.get('value') != null && context.get('value') !== e.value)
        {
          const prev = context.get('value')
          // 换了张菜单且上一张已有坐标：记为交接中的那张，新菜单落位前它保持显示
          if (prev != null && prev !== e.value && context.get('placements')[prev] != null)
            context.set('handoffValue', prev)
        }
        context.set('value', e.value)
        // 共享份交给新菜单，同时清掉它自己上一次的旧账（可能已过时）——
        // 新菜单藏到拿到新坐标为止；收起中的那张有自己名下的那份，不受影响
        context.set('position', null)
        clearPlacement(context, e.value)
        // 显式激活的展开不算自动
        context.set('autoValue', null)
      },
      // 掠过/聚焦换项：焦点归 trigger，不预先高亮任何条目
      switchValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'TRIGGER.POINTER' && e.type !== 'TRIGGER.FOCUS')
          return
        context.set('focusIntent', 'none')
        context.set('switching', context.get('value') != null && context.get('value') !== e.value)
        {
          const prev = context.get('value')
          // 换了张菜单且上一张已有坐标：记为交接中的那张，新菜单落位前它保持显示
          if (prev != null && prev !== e.value && context.get('placements')[prev] != null)
            context.set('handoffValue', prev)
        }
        context.set('value', e.value)
        context.set('position', null)
        clearPlacement(context, e.value)
        // 记下自动弹出的项，紧跟的 click 会被吸收
        context.set('autoValue', e.value)
      },
      // 程序化改写不动 roving 锚点
      setValueFromEvent: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('focusIntent', 'none')
        context.set('switching', e.value != null && context.get('value') != null && context.get('value') !== e.value)
        {
          const prev = context.get('value')
          // 换了张菜单且上一张已有坐标：记为交接中的那张，新菜单落位前它保持显示
          if (prev != null && prev !== e.value && context.get('placements')[prev] != null)
            context.set('handoffValue', prev)
        }
        context.set('value', e.value)
        context.set('position', null)
        // 程序化传 null 是全收起，没有新菜单要清账
        if (e.value != null)
          clearPlacement(context, e.value)
        context.set('autoValue', null)
      },
      // 收起：清掉展开项、交接与自动展开记录
      clearValue: ({ context }) => {
        // 末次收起照常播退场；交接一并终止
        context.set('switching', false)
        context.set('handoffValue', null)
        context.set('value', null)
        context.set('autoValue', null)
      },
      clearAutoValue: ({ context }) => context.set('autoValue', null),

      // 记下入口的 roving 锚点（掠过或聚焦的那个入口）
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'TRIGGER.POINTER' || e.type === 'TRIGGER.FOCUS')
          context.set('focusedValue', e.value)
      },
      // 焦点离场即清锚点，Tab 位交回 root
      clearFocusedValue: ({ context }) => context.set('focusedValue', null),

      // 记下菜单内条目的焦点锚点
      setFocusedItem: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.FOCUS')
          context.set('focusedItem', e.value)
      },
      clearFocusedItem: ({ context }) => context.set('focusedItem', null),
      // 按下入口或条目：记住按的是哪一类部件、哪一个 value
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PRESS.START')
          return
        context.set('pressedPart', e.part)
        context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一颗的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的不是正按着的那一个：忽略
        if (e.type !== 'PRESS.END' || context.get('pressedPart') !== e.part || context.get('pressedValue') !== e.value)
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 菜单收起时松开条目的按压；入口的按压不受开合影响
      releaseItemPress: ({ context }) => {
        // 按着的不是条目：不动
        if (context.get('pressedPart') !== 'item')
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 整条菜单栏被禁用时松开正按着的部件
      releaseWhenDisabled: ({ context, prop }) => {
        // 变成禁用才松开；恢复可用不处理
        if (!prop('disabled'))
          return
        context.set('pressedPart', null)
        context.set('pressedValue', null)
      },
      // 展开或换张后，挑菜单内的条目锚点，由它认领 tabindex=0
      setInitialFocusedItem: params => pickMenuAnchor(anchorPort(params)),
      // 锚点条目离场后重挑一条
      repickFocusedItem: params => repickMenuAnchor(anchorPort(params)),
      // 持焦点的条目离场、焦点掉回 body：交给重挑出来的锚点条目，一条都停不了就交给这张菜单的 content
      reclaimLostFocus: params => reclaimLostFocus({
        scope: params.scope,
        flush: params.flush,
        open: () => params.state.get() === 'open',
        anchor: () => menuAnchorEl(anchorPort(params)),
        fallback: () => params.refs.get('getContentEl')(),
      }),
      // 条目失焦后等 DOM 落定，分辨是条目被移走了，还是焦点真的离开了整条菜单栏
      settleItemBlur: ({ refs, scope, event, send, flush }) => {
        const e = event.current()
        if (e.type !== 'ITEM.BLUR')
          return
        flush(() => {
          // 条目不在了而菜单还在：焦点由条目离场（ITEM.LOST）那一路取回，不算离开
          if (!e.el.isConnected && refs.get('getContentEl')()?.isConnected)
            return
          // 这一拍里焦点又回到了菜单栏里：不算离开
          if (withinMenubar(refs.get('getRootEl')(), refs.get('getFloatingEl')(), getActiveElementDeep(scope.getDoc())))
            return
          send({ type: 'MENUBAR.BLUR' })
        })
      },

      // Tab 与层外交互时不归还焦点；Escape、选中条目、再点 trigger 一律归还
      setReturnFocus: ({ context, event }) => {
        const e = event.current()
        const handedOff = e.type === 'MENUBAR.BLUR'
          || (e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside'))
        context.set('returnFocus', !handedOff)
      },
      /** 收起时把焦点还给 roving 锚点指向的 trigger。 */
      restoreTriggerFocus: ({ refs, context }) => {
        // 焦点交给了别处（Tab、点到栏外、离开菜单栏）：不归还
        if (!context.get('returnFocus'))
          return
        const root = refs.get('getRootEl')()
        const value = context.get('focusedValue')
        // 没有根节点或没有锚点入口：无处可还
        if (!root || value == null)
          return
        focusItem(queryItems(root, menubarTriggerQuery).find(el => itemValue(el) === value) ?? null)
      },

      // 通知选中：附上当前展开的那张菜单
      invokeOnItemSelect: ({ prop, context, event }) => {
        const e = event.current()
        const menu = context.get('value') ?? null
        // 普通条目一律通知；勾选与单选只在这一下会收起菜单时才通知
        if (e.type === 'ITEM.SELECT' && menu != null && (e.kind === 'item' || e.close))
          prop('onItemSelect')?.({ menu, value: e.value })
      },
    },
    effects: {
      /** 挂载定位引擎，结果写进 context 供 connect 读；换项时由 reanchor 撤旧订阅后重挂。 */
      trackPosition: ({ refs, prop, context, state, flush }) => trackOverlayPosition({
        // 无引擎时不定位
        engine: refs.get('position'),
        flush,
        // 重挂入口交给 reanchor 记着：换菜单时 syncOpenState 调它一次，锚点跟着换到新的 trigger
        onSchedule: schedule => refs.set('reanchor', schedule),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? MENUBAR_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          arrow: true,
          size: true,
        }),
        // 定位结果出来：写进共享坐标
        onResult: (result) => {
          context.set('position', result)
          // 记到这张菜单名下：收起中的那张靠自己的这份留在原地播完退场
          const owner = context.get('value')
          // 有展开项才记账并结束交接
          if (owner != null) {
            context.set('placements', { ...context.get('placements'), [owner]: result })
            // 新菜单落位，交接完成——上一张同帧收起
            context.set('handoffValue', null)
          }
        },
        // 打开或换张后露出落焦的那一条，没有就从头看起
        reveal: floating => revealMenuAnchor(anchorPort({ refs, context, state, flush }), floating),
      }),
      // 一排菜单共用 Layer，但最终关闭只等待当前 owner 的 Presence；切换菜单不重建行为层。
      trackLayer: ({ refs, context, send, flush, scope, state, track }) => {
        const release = menuLayerRelease(() => refs.get('config'), scope)
        const resourceOpen = (): boolean => {
          const owner = context.get('value') ?? refs.get('layerValue')
          return state.get() === 'open'
            && owner != null
            && !refs.get('detachedValues').has(owner)
        }
        return trackPresenceResources({
          presence: () => {
            const owner = refs.get('layerValue')
            return owner == null ? null : (refs.get('presences').get(owner) ?? null)
          },
          open: resourceOpen,
          // value 切换与 Presence 注册表变化不一定改变 open 布尔值，仍须重读 owner/句柄。
          track: (deps, sync) => track([
            ...deps,
            context.dep('value'),
            context.dep('presenceVersion'),
          ], sync),
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境时不挂副作用
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: resourceOpen,
            onLayer: release.onLayer,
            onDismiss: overlayCloseOnDismiss(send),
            // 焦点域用于把焦点送进刚展开的菜单，仅键盘入口（focusIntent 非 none）才建
            focusScope: context.get('focusIntent') === 'none'
              ? null
              : {
                  // 每次读最新 ref，容器晚一拍就位或中途换菜单都能命中
                  container: () => refs.get('getContentEl')(),
                  // 显式指定初始焦点为锚点条目；没有 content 或还没有锚点条目时是 null，交给焦点域兜底落到 content
                  initialFocus: () => menuAnchorEl(anchorPort({ refs, context, state, flush })),
                  // 焦点归还由 restoreTriggerFocus 收口
                  restoreFocus: () => false,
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
