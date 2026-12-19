/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 四台浮层选择器（日期、日期范围、时间、时间范围）状态机共用的那一层：开合首帧标记、定位结果、焦点去处与按压通道的
// cell 与 refs 初值，按压与焦点去处的动作，按压守卫，以及浮层层登记的骨架。机器把它们逐片摊进自己的配置。
// 转移表、根级 on（表单重置门禁按字面读 'FORM.RESET'）、watch 与 trackPosition（浮层门禁要在机器文件里看到
// overlayPositionOptions( 与 size: true）仍写在各机器里；日期一对、时间一对各自的值模型也留在各自那一层。

import type { ActionFn, Bindable, Cleanup, ContextParams, EffectFn, EffectParams, GuardFn, Layer, MachineSchema, Params, PositionEnginePort, PositionResult, RuntimeConfig } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { ColumnScrollTarget } from '../time/column-scroll'
import { trackSelectionTagMotion } from '../collection/selection-tags'
import { markOpened, openedCell } from '../disclosure/disclosure-mount'
import { alignColumnsOnOpen, followColumnSelection } from '../time/column-scroll'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from './opened-at-mount'
import { overlayCloseOnDismiss, trackOverlayLayer, trackPresenceResources } from './overlay-shell'

/** 四台选择器共有的 context：首帧标记、展开过没有、定位结果、焦点去处与按压通道。 */
export interface PickerOverlayContext {
  openedAtMount: boolean
  opened: boolean
  position: PositionResult | null
  returnFocus: boolean
  moveFocusIn: boolean
  /** 被 Space / Enter 或触屏按住的那一个部件，按 key 记；各机器把 key 收窄成自己的部件名。 */
  pressed: string | null
}

/** 四台选择器共有的 refs（时间两台另有归还焦点用的 getTriggerEl）。 */
export interface PickerOverlayRefs {
  config: RuntimeConfig | null
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  presence: PresenceHandle | null
  position: PositionEnginePort | null
  getAnchorEl: () => HTMLElement | null
  getFloatingEl: () => HTMLElement | null
  getContentEl: () => HTMLElement | null
}

/**
 * 四台选择器的公共 schema 下界：只钉 props / context / refs 三片的最小形状，
 * 事件、动作与状态由各机器收窄（那几片是联合类型，收窄后不再是下界的子类型）。
 */
export interface PickerOverlaySchema extends MachineSchema {
  props: { open?: boolean, defaultOpen?: boolean, disabled?: boolean, readOnly?: boolean }
  context: PickerOverlayContext
  refs: PickerOverlayRefs
}

/** 公共动作读到的那几种事件。 */
type PickerOverlayEvent
  = | { type: 'OPEN' | 'TOGGLE', src?: string }
    | { type: 'CLOSE', src?: string }
    | { type: 'PRESS.START', key: string, disabled?: boolean }
    | { type: 'PRESS.END', key: string }

/** 公共 context 的六个 cell；机器在 context 里摊开，再接自己的值模型。Key 是这台机器按压通道的部件名。 */
export function pickerOverlayContext<S extends PickerOverlaySchema, Key extends string>(
  { prop, cell }: Pick<ContextParams<S>, 'prop' | 'cell'>,
): { [K in Exclude<keyof PickerOverlayContext, 'pressed'>]: Bindable<PickerOverlayContext[K]> } & { pressed: Bindable<Key | null> } {
  const open = openAtMount(key => prop(key))
  return {
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, open),
    // 首帧即展开也算展开过：lazyMount 下面板照常首屏就在
    opened: openedCell(cell, open),
    // 位置结果由 trackPosition 里的引擎回填；connect 只读这里，不碰 DOM
    position: cell<PositionResult | null>(() => ({ defaultValue: null })),
    returnFocus: cell<boolean>(() => ({ defaultValue: true })),
    // 缺省搬：触发钮、键盘与命令式入口都要把焦点送进浮层
    moveFocusIn: cell<boolean>(() => ({ defaultValue: true })),
    // 按压通道：被 Space / Enter 或触屏按住的那一个部件，按 key 记
    pressed: cell<Key | null>(() => ({ defaultValue: null })),
  }
}

/** 公共 refs 的初值。 */
export function pickerOverlayRefs(): PickerOverlayRefs {
  return {
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
  }
}

/** 四台逐字相同的动作：首帧标记、选中换格时滚列、按压通道与焦点去处。机器摊进 actions，排在 controlledOpenActions 之后。 */
export function pickerOverlayActions<S extends PickerOverlaySchema>(options: {
  /** 时间列的滚动定位：按当前值找出每一列该停的那一格。 */
  columnScrollTarget: (params: Params<S>) => ColumnScrollTarget
}): Record<'followColumnSelection' | 'clearOpenedAtMount' | 'markOpened' | 'startPress' | 'endPress' | 'releasePress' | 'setMoveFocusIn' | 'setReturnFocus', ActionFn<S>> {
  return {
    // 展开着时，选中换格后把各时间列滚到选中的那一格
    followColumnSelection: (params) => {
      if (params.state.matches('open'))
        followColumnSelection(options.columnScrollTarget(params))
    },
    clearOpenedAtMount,
    markOpened,
    // 记下按住的是哪个部件（PRESS.START）
    startPress: ({ context, event }) => {
      const e = event.current() as PickerOverlayEvent
      if (e.type === 'PRESS.START')
        context.set('pressed', e.key)
    },
    // 只收自己那一下：另一个部件的 keyup 不该把正按着的这个松开
    endPress: ({ context, event }) => {
      const e = event.current() as PickerOverlayEvent
      if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
        context.set('pressed', null)
    },
    releasePress: ({ context }) => context.set('pressed', null),
    /** 点输入行展开的那一路不搬焦点，其余（触发钮、键盘、命令式）照搬。 */
    setMoveFocusIn: ({ context, event }) => {
      const e = event.current() as PickerOverlayEvent
      const src = e.type === 'OPEN' || e.type === 'TOGGLE' ? e.src : undefined
      context.set('moveFocusIn', src !== 'control')
    },
    // Tab 关闭与层外交互不归还焦点：焦点已落在别处，抢回会把光标从新落点拽走；其余出口归还
    setReturnFocus: ({ context, event }) => {
      const e = event.current() as PickerOverlayEvent
      const handedOff = e.type === 'CLOSE' && (e.src === 'tab' || e.src === 'interact-outside')
      context.set('returnFocus', !handedOff)
    },
  }
}

/**
 * 按压守卫：整体禁用一律不进；只读时只放行只管开合的那几颗钮（照有回执），其余与它们各自的写值同一道门——
 * 只读改不动值。逐条禁用（越界、作者禁用、清不了）的事实由 connect 随事件带来。
 */
export function pickerCanPress<S extends PickerOverlaySchema>(readOnlyKeys: readonly string[]): GuardFn<S> {
  return ({ prop, event }) => {
    const e = event.current() as PickerOverlayEvent
    // 不是按下事件，或这个部件自己禁用，或整体禁用：不进按压态
    if (e.type !== 'PRESS.START' || e.disabled || prop('disabled'))
      return false
    // 只读时只放行只管开合的那几颗钮，其余与写值同一道门
    return !prop('readOnly') || readOnlyKeys.includes(e.key)
  }
}

/** 展开时把时间列停到选中的那一格（打开那一下直接到位，之后换格由 followColumnSelection 平滑滚过去）。 */
export function pickerColumnScroll<S extends PickerOverlaySchema>(
  columnScrollTarget: (params: Params<S>) => ColumnScrollTarget,
): EffectFn<S> {
  return params => alignColumnsOnOpen(columnScrollTarget(params))
}

/** 多选的标签行：首帧就在的标签直接呈现，之后新选的播进场、摘掉的在原处播完退场。selector 找锚点里的标签行。 */
export function pickerTagListMotion<S extends PickerOverlaySchema>(selector: string): EffectFn<S> {
  return ({ refs, send, flush }) => trackSelectionTagMotion({
    flush,
    list: () => refs.get('getAnchorEl')()?.querySelector<HTMLElement>(selector),
    onTracked: () => send({ type: 'TAG_LIST.TRACKED' } as S['event']),
  })
}

/**
 * 点输入行展开时焦点本来就在某个段位上：把它原样交回去。焦点域一拿到非空落点就认账，
 * 于是既不搬走焦点，也不会退回去聚焦浮层里的头一个可聚焦元素。不是这一路时返回 null。
 */
export function pickerHandOffFocus<S extends PickerOverlaySchema>({ refs, context }: EffectParams<S>): HTMLElement | null {
  // 要把焦点搬进浮层（不是点输入行展开的那一路）：不用交还
  if (context.get('moveFocusIn'))
    return null
  const anchor = refs.get('getAnchorEl')()
  const active = refs.get('config')?.scope.getActiveElement()
  return anchor && active instanceof HTMLElement && anchor.contains(active) ? active : null
}

/**
 * Layer、DismissableLayer 与 FocusScope 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
 * 落焦点与归还目标各机器不同，由参数给出；其余骨架四台一份。
 */
export function pickerTrackLayer<S extends PickerOverlaySchema>(options: {
  /**
   * 焦点域的落点，每次求值都现查：目标还没显形（Light DOM 宿主晚一拍才把浮层摘掉 hidden、搬进落点）时回 null——
   * 回非空会被当成焦点已安排好，随后节点一搬焦点就丢了；回 null 焦点域下一帧再来。
   */
  initialFocus: (params: EffectParams<S>) => HTMLElement | null
  /** 归还落点；不给时由焦点域退回展开前的焦点。 */
  restoreTarget?: (params: EffectParams<S>) => HTMLElement | null
}): EffectFn<S> {
  return (params) => {
    const { refs, context, send, flush, scope, state, track } = params
    const { restoreTarget } = options
    return trackPresenceResources({
      presence: () => refs.get('presence'),
      open: () => state.get() === 'open',
      track,
      acquire: () => trackOverlayLayer({
        // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
        config: refs.get('config'),
        registerLayer: refs.get('registerLayer'),
        flush,
        active: () => state.get() === 'open',
        onDismiss: overlayCloseOnDismiss(send as (event: { type: 'CLOSE', src: 'esc' | 'interact-outside' }) => void),
        focusScope: {
          // 每次读最新 ref，容器晚一拍就位也能命中
          container: () => refs.get('getContentEl')(),
          initialFocus: () => options.initialFocus(params),
          restoreFocus: () => context.get('returnFocus'),
          ...(restoreTarget ? { restoreTarget: () => restoreTarget(params) } : {}),
        },
      }),
      flush,
      scope,
    })
  }
}
