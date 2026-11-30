/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, Service } from '@xihan-ui/core'
import type { CalendarPickerSchema } from '../calendar-picker'
import type { DateFieldSchema, DateGranularity, DateSegmentSet } from '../date-field'
import type { CalendarGranularity, CalendarView } from '../shared/calendar'
import type { ColumnScrollTarget } from '../shared/time/column-scroll'
import type { DatePickerPressedKey, DatePickerSchema } from './date-picker.types'
import { canTakeFocus, itemValue, resetDeclaredValue, resolveLocale, setup } from '@xihan-ui/core'
import { getLocalTimeZone, today } from '@xihan-ui/core/date'
import { calendarPickerAnatomy } from '../calendar-picker'
import { sortIso } from '../shared/calendar'
import { sameArray as sameValues, toArray as toValues } from '../shared/collection/array'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { openAtMount } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { trackOverlayPosition } from '../shared/overlay/overlay-shell'
import { pickerCanPress, pickerColumnScroll, pickerHandOffFocus, pickerOverlayActions, pickerOverlayContext, pickerOverlayRefs, pickerTagListMotion, pickerTrackLayer } from '../shared/overlay/picker-machine'
import { columnScrollTargetOf } from '../shared/time/column-scroll'
import { resolveHourCycle } from '../time-field'
import { DATE_PICKER_TAG_LIST_SELECTOR, datePickerAnatomy } from './date-picker.anatomy'
import { datePickerDatePart, datePickerJoinDateTime, datePickerTimePart } from './date-picker.time'

const { createMachine, guards } = setup<DatePickerSchema>()
const { and } = guards

/** 未指定 placement 时的默认落位，定位引擎与 connect 共用。 */
export const DATE_PICKER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 内嵌分段输入的精度：天，值格式 YYYY-MM-DD。按天挑时走它，其余粒度改走段集。 */
export const DATE_PICKER_GRANULARITY: DateGranularity = 'day'

/**
 * 挑的粒度 → 输入行默认铺哪几块。
 *
 * 按天挑时不给段集：留空才走 granularity 那条路，年月日按 locale 排（en-US 是月日年）。
 * 周选出「年 + 周」——它挑的是整周，日号在输入行里没有意义。
 */
export function datePickerSegmentSet(
  granularity: CalendarGranularity | undefined,
): DateSegmentSet | undefined {
  if (granularity === 'week')
    return ['year', 'week']
  if (granularity === 'month')
    return ['year', 'month']
  if (granularity === 'quarter')
    return ['year', 'quarter']
  if (granularity === 'year')
    return ['year']
  return undefined
}

/** 日期格子的 CSS 选择器，取自日历解剖。 */
const CELL_TRIGGER_SELECTOR = calendarPickerAnatomy.build()['cell-trigger'].selector
/** 时间列的 CSS 选择器，取自本组件解剖。 */
const TIME_COLUMN_SELECTOR = datePickerAnatomy.build()['time-column'].selector

/** 收口选中集合：单选长度 ≤ 1，多选去重升序。 */
function normalizeSelection(next: readonly string[], multiple: boolean): string[] {
  return multiple ? sortIso(next) : next.slice(0, 1)
}

/** 首个选中值；没有选中时为 null。 */
function firstValue(values: readonly string[]): string | null {
  return values[0] ?? null
}

/** 首个选中值的日期段；没有选中时为 null。showTime 下选中值带时刻，聚焦日只要日期段：日历按日期比对格子。 */
function firstDate(values: readonly string[]): string | null {
  const first = firstValue(values)
  return first != null ? datePickerDatePart(first) : null
}

function timeZoneOf(service: Service<DatePickerSchema>): string {
  return service.prop('timeZone') ?? getLocalTimeZone()
}

/**
 * 生效聚焦日：context 未定过则退回首个选中值，再退回今天。
 *
 * 恒返回非空串：日历的 focusedValue 须始终受控，不得在受控与非受控之间切换。
 */
export function datePickerFocusedValue(service: Service<DatePickerSchema>): string {
  const fallback = firstValue(service.context.get('value'))
  return service.context.get('focusedValue')
    // showTime 下选中值带时间段，聚焦日只要日期段
    ?? (fallback != null ? datePickerDatePart(fallback) : null)
    ?? today(timeZoneOf(service)).toString()
}

/** 这台编排机此刻用的语言标记：作者给的优先，没给按宿主语言，宿主也没有时按 en-US。 */
export function datePickerLocale(service: Service<DatePickerSchema>): string {
  return resolveLocale(service.prop('locale'), service.scope)
}

/** showTime 生效（只支持单选，其余模式维持纯日期值）。 */
export function datePickerShowTime(service: Service<DatePickerSchema>): boolean {
  return !!service.prop('showTime')
    && service.prop('multiple') !== true
    && (service.prop('granularity') ?? 'day') === 'day'
}

/** showTime 的时间段精度，默认分钟。 */
export function datePickerTimeGranularity(service: Service<DatePickerSchema>): 'minute' | 'second' {
  return service.prop('timeGranularity') ?? 'minute'
}

/**
 * 交给日历的界只留日期段：showTime 下 min / max 可以带时间段，日历按天比较、认不出日期时间串。
 * 时间段由时间列在与它同一天时收。
 */
export function datePickerCalendarBound(bound: string | undefined): string | undefined {
  return bound == null ? undefined : datePickerDatePart(bound)
}

/** 喂给内嵌日历的那份 props：值与聚焦日受控，选中与聚焦经回调送回编排机。 */
export function datePickerCalendarProps(service: Service<DatePickerSchema>): CalendarPickerSchema['props'] {
  const { prop, context, send } = service
  const withTime = datePickerShowTime(service)
  return {
    // showTime 下值带时间段，日历只认日期段
    value: withTime ? context.get('value').map(datePickerDatePart) : context.get('value'),
    focusedValue: datePickerFocusedValue(service),
    multiple: prop('multiple'),
    maxSelected: prop('maxSelected'),
    granularity: prop('granularity'),
    // 钻到哪一层由编排机持有：日历是内嵌的，收起再展开要回到作者要的那一档
    activeView: context.get('activeView'),
    onActiveViewChange: ({ activeView }) => send({ type: 'VIEW.SET', activeView }),
    visibleCount: prop('visibleCount') ?? 1,
    // 恒六行：翻页时浮层的高度不跟着月份变
    fixedWeeks: prop('fixedWeeks') ?? true,
    min: datePickerCalendarBound(prop('min')),
    max: datePickerCalendarBound(prop('max')),
    locale: prop('locale'),
    firstDayOfWeek: prop('firstDayOfWeek'),
    timeZone: prop('timeZone'),
    isDateUnavailable: prop('isDateUnavailable'),
    disabled: prop('disabled'),
    readOnly: prop('readOnly'),
    // 日历那几句读屏文案从同一份文案桶里取
    translations: prop('translations'),
    onValueChange: ({ value }) => {
      if (!withTime) {
        send({ type: 'VALUE.SET', value, src: 'calendar' })
        return
      }
      // 选日保时：新挑的日子接上原来的时间段，还没有时间就落零点
      const time = datePickerTimePart(firstValue(context.get('value')) ?? '')
      const granularity = datePickerTimeGranularity(service)
      send({
        type: 'VALUE.SET',
        value: value.map(v => datePickerJoinDateTime(v, time, granularity)),
        src: 'calendar',
      })
    },
    onFocusedValueChange: ({ focusedValue }) => send({ type: 'FOCUSED.SET', value: focusedValue }),
  }
}

/** 喂给分段输入的那份 props：承载唯一的选中值，段位上的输入经 VALUE.SET 回到编排机。 */
export function datePickerFieldProps(service: Service<DatePickerSchema>): DateFieldSchema['props'] {
  const { prop, context, send } = service
  const withTime = datePickerShowTime(service)
  return {
    // showTime 下由同一台分段输入承载完整日期时间；日历仍只读取日期段。
    value: firstValue(context.get('value')),
    granularity: withTime ? datePickerTimeGranularity(service) : DATE_PICKER_GRANULARITY,
    // 时刻段跟时间列同一个小时制：12 时输入行里也多出上下午段
    hourCycle: withTime ? resolveHourCycle(prop('hourCycle'), prop('locale')) : undefined,
    // 段集在场时 granularity 让路；不给就走老路，年月日按 locale 排
    segments: prop('segments') ?? datePickerSegmentSet(prop('granularity')),
    min: prop('min'),
    max: prop('max'),
    locale: prop('locale'),
    timeZone: prop('timeZone'),
    disabled: prop('disabled'),
    readOnly: prop('readOnly'),
    invalid: prop('invalid'),
    required: prop('required'),
    name: prop('name'),
    placeholder: prop('placeholder'),
    onValueChange: ({ value }) => {
      // 段位只改首个选中值：多选下其余的原样留着
      const current = context.get('value')
      const next = value == null ? current.slice(1) : [value, ...current.slice(1)]
      send({ type: 'VALUE.SET', value: next, src: 'field' })
    },
  }
}

/**
 * 在浮层里按 ISO 串找到那一天的格子。
 *
 * 不能改用 queryItems：容器是本组件的 content、格子属于 calendar scope，归属过滤会把格子全滤掉。
 */
export function findDatePickerCellEl(container: HTMLElement | null, value: string | null): HTMLElement | null {
  if (!container || value == null)
    return null
  const cells = [...container.querySelectorAll<HTMLElement>(CELL_TRIGGER_SELECTOR)]
  return cells.find(el => itemValue(el) === value) ?? null
}

/** 时间列的滚动定位：打开时各列停到选中的那一格，选中换格时那一列平滑滚过去。 */
function columnScrollTarget(params: Params<DatePickerSchema>): ColumnScrollTarget {
  return columnScrollTargetOf(params, content => [...content.querySelectorAll<HTMLElement>(TIME_COLUMN_SELECTOR)])
}

// 这台机器只管开合、值同步与焦点去处；日期数学由日历算好后以 ISO 串送进来。
// 值的受控收口在 cell（给定 prop 即受控）；开合编进 FSM 状态，受控时走守卫对 + CONTROLLED.* 影子事件 + watch。
export const datePickerMachine = createMachine({
  name: 'date-picker',
  context: ({ prop, cell }) => ({
    // 首帧标记、展开过没有、定位结果、焦点去处与按压通道（清空 / 触发 / 确认钮、快捷选项、时间格）
    ...pickerOverlayContext<DatePickerSchema, DatePickerPressedKey>({ prop, cell }),
    value: cell<string[]>(() => ({
      value: toValues(prop('value')),
      defaultValue: toValues(prop('defaultValue')) ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 聚焦日不受控，onFocusedValueChange 只作对外重画通知
    focusedValue: cell<string | null>(() => ({
      defaultValue: prop('defaultFocusedValue') ?? null,
      onChange: (focusedValue) => {
        if (focusedValue != null)
          prop('onFocusedValueChange')?.({ focusedValue })
      },
    })),
    // 人钻到了哪一层。缺省即作者要挑的那一档，每次展开都拨回去
    activeView: cell<CalendarView>(() => ({
      value: prop('activeView'),
      defaultValue: prop('granularity') ?? 'day',
      onChange: activeView => prop('onActiveViewChange')?.({ activeView }),
    })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: pickerOverlayRefs,
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackTagListMotion'],
  // 开合受控（给定 open prop）时用户事件只发意图、不自改状态；宿主写回 open 后由 watch
  // 派发 CONTROLLED.* 回写状态
  watch: ({ track, prop, context, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    // 按住途中转入禁用 / 只读或值被清空：触发钮随即 disabled、清空钮藏起，不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('clearable'), context.dep('value')], () => action(['releaseWhenInert']))
    // 选中值变了：选中换了格的时间列平滑滚过去（打开时的那一下由展开态的 effect 直接到位）
    track([context.dep('value')], () => action(['followColumnSelection']))
  },
  // 两个状态都要认；展开态另行声明的 VALUE.SET 会盖过这里这一条
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { actions: ['setValue', 'syncFocusedValue'] },
    'VALUE.CLEAR': { actions: ['clearValue'] },
    'VALUE.REMOVE': { actions: ['removeValue'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'FOCUSED.SET': { actions: ['setFocusedValue'] },
    'VIEW.SET': { actions: ['setActiveView'] },
    // 按压通道：触发钮与清空钮在收起态按、快捷选项 / 时间格 / 确认钮在展开态按，两个状态都认
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 焦点域靠这个值去活 DOM 里找落点格子；钻到哪一层也一并拨回作者要的那一档
      entry: ['markOpened', 'focusSelectedDay', 'resetActiveView'],
      // 按住快捷选项 / 确认钮途中收起（Enter 在 keydown 即写值 / 确认收起）：浮层里的部件不会再来 keyup
      exit: ['releasePress'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition', 'trackColumnScroll'],
      on: {
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // closeOnSelect 时收起；受控的是 open 不是值，两条分支都照落值
        'VALUE.SET': [
          {
            guard: and('closesOnSelect', 'isOpenControlled'),
            actions: ['setValue', 'syncFocusedValue', 'setReturnFocus', 'invokeOnClose'],
          },
          {
            guard: 'closesOnSelect',
            target: 'closed',
            actions: ['setValue', 'syncFocusedValue', 'setReturnFocus', 'invokeOnClose'],
          },
          { actions: ['setValue', 'syncFocusedValue'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<DatePickerSchema>(),

      /**
       * 这一次写值该不该收起浮层：只认日历与快捷选项两路，多选不收起。
       * showTime 下选完日子还要挑时间，收口交给确认按钮。
       */
      closesOnSelect: ({ prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET' || (e.src !== 'calendar' && e.src !== 'preset'))
          return false
        if (prop('showTime') && prop('multiple') !== true)
          return false
        if ((prop('closeOnSelect') ?? true) === false)
          return false
        if (prop('multiple') === true)
          return false
        return e.value.length >= 1
      },

      /**
       * 按压守卫：整体禁用一律不进；触发钮与确认钮只管开合，只读仍可展开查看 / 收口，照有回执；其余（清空钮、
       * 快捷选项、时间格）与它们各自的写值同一道门——只读改不动值，逐条禁用的事实由 connect 随事件带来。
       */
      canPress: pickerCanPress<DatePickerSchema>(['trigger', 'confirm']),
    },
    actions: {
      ...controlledOpenActions<DatePickerSchema>({ reason: true }),
      ...pickerOverlayActions<DatePickerSchema>({ columnScrollTarget }),
      // 转入禁用一律松开；只读松开触发钮与确认钮以外的；清空钮在值清空时藏起，随之松开（与 connect 的 canClear 同口径）
      releaseWhenInert: ({ context, prop }) => {
        const pressed = context.get('pressed')
        if (pressed == null)
          return
        const readOnlyHit = prop('readOnly') && pressed !== 'trigger' && pressed !== 'confirm'
        if (prop('disabled') || readOnlyHit || (pressed === 'clear' && (context.get('value').length === 0 || prop('clearable') === false)))
          context.set('pressed', null)
      },

      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        params.context.reset('focusedValue')
      },

      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', normalizeSelection(e.value, prop('multiple') === true))
      },

      clearValue: ({ context }) => context.set('value', []),
      removeValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.REMOVE')
          context.set('value', context.get('value').filter(value => value !== e.value))
      },
      markTagListTracked: ({ context }) => context.set('tagListTracked', true),

      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'FOCUSED.SET')
          context.set('focusedValue', e.value)
      },

      /**
       * 值变了，日历跟着翻到首个选中值所在的月。
       *
       * 不认日历那一路：日历点选时已先发过 FOCUSED.SET，这里再改一遍是多余的。
       */
      syncFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET' || e.src === 'calendar')
          return
        const next = firstDate(context.get('value'))
        if (next != null)
          context.set('focusedValue', next)
      },

      setActiveView: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'VIEW.SET')
          context.set('activeView', e.activeView)
      },

      /** 展开那一刻回到作者要的那一档：上次钻上去看年份，这次展开不该还停在十年格上。 */
      resetActiveView: ({ context, prop }) => {
        context.set('activeView', prop('granularity') ?? 'day')
      },

      /** 展开那一刻把聚焦日拉回当前选中值；没有选中就落作者给的起始页，再没有才落到今天。 */
      focusSelectedDay: ({ context, prop }) => {
        context.set('focusedValue', firstDate(context.get('value')) ?? prop('defaultFocusedValue') ?? today(prop('timeZone') ?? getLocalTimeZone()).toString())
      },
    },
    effects: {
      trackTagListMotion: pickerTagListMotion<DatePickerSchema>(DATE_PICKER_TAG_LIST_SELECTOR),
      trackColumnScroll: pickerColumnScroll<DatePickerSchema>(columnScrollTarget),
      // 引擎订阅的返回值即 cleanup；位置结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 无引擎（纯逻辑测试 / 无布局环境 / SSR）：不定位，其余照常
        engine: refs.get('position'),
        flush,
        // 进入展开态先清上一次的坐标：引擎量完之前不算落位，皮肤据此藏着。
        // 不清的话重开会按上次的位置判「已落位」——页面滚过就在旧位置闪一帧
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? DATE_PICKER_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
      }),

      // 落点显式指定为聚焦日那一格，交给 Tab 序列探测会停在第一个可聚焦元素
      trackLayer: pickerTrackLayer<DatePickerSchema>({
        initialFocus: (params) => {
          const { refs, context, scope } = params
          const handedOff = pickerHandOffFocus(params)
          if (handedOff)
            return handedOff
          const cell = findDatePickerCellEl(refs.get('getContentEl')(), context.get('focusedValue'))
          return canTakeFocus(cell, scope) ? cell : null
        },
      }),
    },
  },
})
