/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 菜单族（Menu / ContextMenu / Menubar）状态机的共同部分：勾选与单选两格受控值、浮层菜单的 context 与 refs 初值、选中与焦点锚点的 action、展开后挑锚点与条目离场后重挑、选中不收起的守卫和行为层的释放判据。

import type { ActionFn, Bindable, Cleanup, ContextParams, GuardFn, ItemQuery, Layer, PositionEnginePort, PositionResult, RuntimeConfig, Typeahead } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { MenuCheckboxValueChangeDetails, MenuChoiceKind, MenuRadioValue, MenuRadioValueChangeDetails } from './menu-choice'
import type { MenuFrameSchema } from './menu-frame'
import { createTypeahead, itemValue, navigateItems, queryItems } from '@xihan-ui/core'
import { openedCell } from '../disclosure/disclosure-mount'
import { openAtMount, openedAtMountCell } from '../overlay/opened-at-mount'
import { revealInOverlay } from '../overlay/reveal-item'
import { sameArray } from './array'
import { equalMenuRadioValue, setMenuRadioValue, toggleMenuCheckboxValue } from './menu-choice'

/**
 * 三台菜单机器的公共 schema 下界：在连接层骨架（MenuFrameSchema）之上补勾选与单选两格受控值的 props，
 * 以及定位重挂的句柄。事件、action 与状态由具体机器收窄——那几片是联合类型，收窄后反而不再是下界的子类型，
 * 所以这里只留 MachineSchema 的宽松默认，基座里读事件时按 MenuBaseEvent 断言。
 */
export interface MenuMachineSchema extends MenuFrameSchema {
  props: MenuFrameSchema['props'] & {
    checkboxValue?: string[]
    defaultCheckboxValue?: string[]
    radioValue?: MenuRadioValue
    defaultRadioValue?: MenuRadioValue
    onCheckboxValueChange?: (details: MenuCheckboxValueChangeDetails) => void
    onRadioValueChange?: (details: MenuRadioValueChangeDetails) => void
  }
  context: MenuFrameSchema['context']
  refs: MenuFrameSchema['refs'] & {
    reanchor: (() => void) | null
  }
}

/** 浮层菜单两台机器（Menu / ContextMenu）共有的 refs；适配器挂载前填入，缺省时相关副作用短路。 */
export interface MenuPopupRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 焦点域容器、消解层节点，同时是条目集合的查询容器。 */
  getContentEl: () => HTMLElement | null
  typeahead: Typeahead
  /** 重挂定位的句柄，由 trackPosition 装填。 */
  reanchor: (() => void) | null
}

/** Menu 与 ContextMenu 的 schema 下界：开合受控位、只带 value 的选中回调、首帧与定位几格 context、条目的按压通道。 */
export interface MenuPopupMachineSchema extends MenuMachineSchema {
  props: MenuMachineSchema['props'] & {
    open?: boolean
    defaultOpen?: boolean
    onItemSelect?: (details: { value: string }) => void
  }
  context: MenuMachineSchema['context'] & {
    openedAtMount: boolean
    opened: boolean
    position: PositionResult | null
    focusedValue: string | null
    returnFocus: boolean
    pressedValue: string | null
  }
  refs: MenuPopupRefs
}

/** 基座的 action 与守卫读到的那几种事件：三台机器的事件联合里都有，形状一致。 */
type MenuBaseEvent
  = | { type: 'ITEM.SELECT', value: string, kind: MenuChoiceKind, group?: string, close: boolean }
    | { type: 'ITEM.FOCUS', value: string }
    | { type: 'CHECKBOX.VALUE.SET', value: string[] }
    | { type: 'RADIO.VALUE.SET', value: MenuRadioValue }

type Cells<C> = { [K in keyof C]: Bindable<C[K]> }

/** 勾选与单选两格：prop 给定即受控，三台机器逐字相同。 */
export function menuChoiceContext<S extends MenuMachineSchema>(
  { prop, cell }: Pick<ContextParams<S>, 'prop' | 'cell'>,
): Cells<MenuMachineSchema['context']> {
  return {
    checkboxValue: cell<string[]>(() => ({
      value: prop('checkboxValue'),
      defaultValue: prop('defaultCheckboxValue') ?? [],
      isEqual: sameArray,
      onChange: value => prop('onCheckboxValueChange')?.({ value }),
    })),
    radioValue: cell<MenuRadioValue>(() => ({
      value: prop('radioValue'),
      defaultValue: prop('defaultRadioValue') ?? {},
      isEqual: equalMenuRadioValue,
      onChange: value => prop('onRadioValueChange')?.({ value }),
    })),
  }
}

/** 浮层菜单的 context：首帧标记、定位结果、焦点锚点、焦点归还、条目按压，再加勾选与单选两格。落焦端各机器缺省不同，自己补。 */
export function menuPopupContext<S extends MenuPopupMachineSchema>(
  { prop, cell }: Pick<ContextParams<S>, 'prop' | 'cell'>,
): Cells<MenuPopupMachineSchema['context']> {
  return {
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下条目照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    // 焦点锚点：不受控、不对外通知，只服务 roving tabindex 与方向键起点
    focusedValue: cell<string | null>(() => ({ defaultValue: null })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    // 条目的按压通道：正被按住的那条条目，与开合无关
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    ...menuChoiceContext<S>({ prop, cell }),
  }
}

/** 浮层菜单的 refs 初值。连打缓冲随服务新建：放在模块变量中会使同页两个菜单共用一个缓冲。 */
export function menuPopupRefs(): MenuPopupRefs {
  return {
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    typeahead: createTypeahead(),
    reanchor: null,
  }
}

/** 三台机器共用的守卫。 */
export function menuMachineGuards<S extends MenuMachineSchema>(): Record<'keepsMenuOpen', GuardFn<S>> {
  return {
    // 激活后收不收由 connect 按条目的 closeOnSelect 与语义判好，随事件带入
    keepsMenuOpen: ({ event }) => {
      const e = event.current() as MenuBaseEvent
      return e.type === 'ITEM.SELECT' && !e.close
    },
  }
}

/** 三台机器逐字相同的 action：选中写值、宿主命令式写值、清连打缓冲与重挂定位。 */
export function menuMachineActions<S extends MenuMachineSchema>(): Record<'selectChoice' | 'setCheckboxValue' | 'setRadioValue' | 'clearTypeahead' | 'reanchor', ActionFn<S>> {
  return {
    // 选中条目（ITEM.SELECT）：复选翻转，单选写入所在组的值，普通条目不改值
    selectChoice: ({ context, event }) => {
      const e = event.current() as MenuBaseEvent
      if (e.type !== 'ITEM.SELECT')
        return
      // 复选条目：翻转勾选
      if (e.kind === 'checkbox') {
        context.set('checkboxValue', toggleMenuCheckboxValue(context.get('checkboxValue'), e.value))
        return
      }
      // 单选条目：写入所在组的值
      if (e.kind === 'radio')
        context.set('radioValue', setMenuRadioValue(context.get('radioValue'), e.group ?? '', e.value))
    },
    // 宿主命令式写入复选值（CHECKBOX.VALUE.SET）
    setCheckboxValue: ({ context, event }) => {
      const e = event.current() as MenuBaseEvent
      if (e.type === 'CHECKBOX.VALUE.SET')
        context.set('checkboxValue', [...e.value])
    },
    // 宿主命令式写入单选值（RADIO.VALUE.SET）
    setRadioValue: ({ context, event }) => {
      const e = event.current() as MenuBaseEvent
      if (e.type === 'RADIO.VALUE.SET')
        context.set('radioValue', { ...e.value })
    },
    // 菜单收起也得丢缓冲：否则下次打开第一个字母会被拼进上一轮的查询串
    clearTypeahead: ({ refs }) => refs.get('typeahead').clear(),
    reanchor: ({ refs }) => refs.get('reanchor')?.(),
  }
}

/** 浮层菜单的 action：在三台共用的那几条之上，加只带 value 的选中回调与条目焦点锚点的写入与清空。 */
export function menuPopupActions<S extends MenuPopupMachineSchema>(): Record<
  'selectChoice' | 'setCheckboxValue' | 'setRadioValue' | 'clearTypeahead' | 'reanchor' | 'invokeOnItemSelect' | 'setFocusedValue' | 'clearFocusedValue',
  ActionFn<S>
> {
  return {
    ...menuMachineActions<S>(),
    // 普通条目一律发；勾选与单选条目只在这一下会收起菜单时发
    invokeOnItemSelect: ({ prop, event }) => {
      const e = event.current() as MenuBaseEvent
      // 普通条目一律回调；复选 / 单选条目只在这一下会收起菜单时才回调
      if (e.type === 'ITEM.SELECT' && (e.kind === 'item' || e.close))
        prop('onItemSelect')?.({ value: e.value })
    },
    // 记下条目焦点锚点（ITEM.FOCUS）
    setFocusedValue: ({ context, event }) => {
      const e = event.current() as MenuBaseEvent
      if (e.type === 'ITEM.FOCUS')
        context.set('focusedValue', e.value)
    },
    clearFocusedValue: ({ context }) => context.set('focusedValue', null),
  }
}

/**
 * 条目按压通道的三件：按下记住那一条、抬起只收自己那一条、菜单收起时整个松开。
 * 事件名由机器给：ContextMenu 的 PRESS.* 归触发区的长按，条目走 ITEM.PRESS.*。
 */
export function menuItemPress<S extends MenuPopupMachineSchema>(
  events: { start: S['event']['type'], end: S['event']['type'] },
): Record<'start' | 'end' | 'release', ActionFn<S>> {
  return {
    // 按下条目：记住是哪一条
    start: ({ context, event }) => {
      const e = event.current() as { type: string, value: string }
      // 只收对应的开始事件
      if (e.type === events.start)
        context.set('pressedValue', e.value)
    },
    // 只收自己那一下：另一条条目的 keyup 不该把正按着的这条松开
    end: ({ context, event }) => {
      const e = event.current() as { type: string, value: string }
      if (e.type === events.end && context.get('pressedValue') === e.value)
        context.set('pressedValue', null)
    },
    release: ({ context }) => context.set('pressedValue', null),
  }
}

/** 挑条目锚点要读写的那几样：三台机器的锚点分别记在 focusedValue 与 focusedItem，由调用方接上。 */
export interface MenuAnchorPort {
  flush: (fn: () => void) => void
  /** 菜单此刻是否仍展开；落定前收起的不再挑。 */
  open: () => boolean
  /** 本次展开把焦点落在哪一端；none 是指针与命令式入口，不预先落锚点。 */
  intent: () => 'first' | 'last' | 'none'
  /** 条目集合的查询容器；还没挂上时返回 null。 */
  content: () => HTMLElement | null
  itemQuery: ItemQuery
  /** 当前锚点条目的值；没有锚点时返回 null。 */
  get: () => string | null
  set: (value: string | null) => void
}

/** 锚点条目此刻在 DOM 里的节点；没有锚点或条目不在时返回 null。 */
export function menuAnchorEl(port: Pick<MenuAnchorPort, 'content' | 'itemQuery' | 'get'>): HTMLElement | null {
  const content = port.content()
  const anchor = port.get()
  // 内容还没挂上，或没有锚点
  if (!content || anchor == null)
    return null
  return queryItems(content, port.itemQuery).find(el => itemValue(el) === anchor) ?? null
}

/** 打开时把锚点条目露出来；没有锚点（指针打开的右键菜单）时露出第一条，也就是从头看起，不停在上次滚到的位置。 */
export function revealMenuAnchor(port: Pick<MenuAnchorPort, 'content' | 'itemQuery' | 'get'>, floating: HTMLElement): void {
  revealInOverlay(floating, menuAnchorEl(port) ?? queryItems(port.content(), port.itemQuery)[0])
}

/** 从指定一端找第一个可停留条目写成锚点，禁用项跳过；一条都停不了时锚点清空，内容还没挂上时不动。 */
function setEdgeAnchor(port: MenuAnchorPort, edge: 'first' | 'last'): void {
  const content = port.content()
  // 无 DOM 环境：锚点留空，状态转移不受影响
  if (!content)
    return
  port.set(itemValue(navigateItems(queryItems(content, port.itemQuery), null, edge)))
}

/** 展开（菜单栏还有换张）后挑条目锚点，由它认领 tabindex=0；指针与命令式入口不挑，焦点歇在内容面上。 */
export function pickMenuAnchor(port: MenuAnchorPort): void {
  const pick = (): void => {
    const intent = port.intent()
    // none：不预先落锚点
    if (intent !== 'none')
      setEdgeAnchor(port, intent)
  }
  pick()
  // 初始即展开时 Web Components 条目的身份标记要等首次铺属性才写上，这一刻查不到条目，推迟一拍补挑一次
  port.flush(() => {
    // 补挑时仍展开且还没有锚点，才再挑一次
    if (port.open() && port.get() == null)
      pick()
  })
}

/**
 * 锚点条目离场后重挑一个可停留条目，不因本次展开的意图是 none 而留空。
 * 只在此前真有过锚点时补：误报时凭空补一个，会点亮一个本轮不该高亮的条目，并把 Tab 位从容器上摘走。
 */
export function repickMenuAnchor(port: MenuAnchorPort): void {
  // 此前没有锚点：误报，不补
  if (port.get() == null)
    return
  const repick = (): void => {
    const intent = port.intent()
    port.set(null)
    setEdgeAnchor(port, intent === 'none' ? 'first' : intent)
  }
  // 已经不在 DOM 里：当场重挑。还查得到时先不动——可能是上报早于摘除，也可能是同值的新节点已经接上，等落定再看
  if (!menuAnchorEl(port))
    repick()
  port.flush(() => {
    // 落定后仍展开、锚点却指不到条目：重挑。同值的新节点还在就留着原来的锚点
    if (port.open() && !menuAnchorEl(port))
      repick()
  })
}

/** trackLayer 交给 trackOverlayLayer 与 trackPresenceResources 的三项。 */
export interface MenuLayerRelease {
  /** 记下本轮入栈的那一层，撤栈时回到 null。 */
  onLayer: (layer: Layer | null) => void
  /** 本层不在层栈栈顶时先不释放；没入过栈或没有 DOM 环境时直接放行。 */
  canRelease: () => boolean
  /** 等待期间层栈每变一次，在下一个微任务里重问一遍。 */
  onReleaseReady: (retry: () => void) => Cleanup
}

/** 行为层的释放判据：退场播完时等本层重新回到层栈栈顶再释放。config 每次现读。 */
export function menuLayerRelease(getConfig: () => RuntimeConfig | null, scope: { getWin: () => Window }): MenuLayerRelease {
  let behaviorLayer: Layer | null = null
  return {
    onLayer: (layer) => {
      behaviorLayer = layer
    },
    canRelease: () => {
      const config = getConfig()
      return behaviorLayer == null || config == null || config.layerRegistry.top() === behaviorLayer
    },
    onReleaseReady: retry => getConfig()?.layerRegistry.subscribe(() => scope.getWin().queueMicrotask(retry)) ?? (() => {}),
  }
}
