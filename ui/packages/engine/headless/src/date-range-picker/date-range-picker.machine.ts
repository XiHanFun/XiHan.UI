/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, Service } from '@xihan-ui/core'
import type { CalendarRangePickerSchema } from '../calendar-range-picker'
import type { DateFieldSchema } from '../date-field'
import type { DatePickerTimeGranularity } from '../date-picker'
import type { ColumnScrollTarget } from '../shared/time/column-scroll'
import type { DateRangePickerEndIndex, DateRangePickerPressedKey, DateRangePickerSchema, DateRangePickerValueSource } from './date-range-picker.types'
import { canTakeFocus, itemValue, resolveLocale, setup } from '@xihan-ui/core'
import { getLocalTimeZone, PlainDateTime, today } from '@xihan-ui/core/date'
import { calendarRangePickerAnatomy } from '../calendar-range-picker'
import {
  DATE_PICKER_GRANULARITY,
  datePickerCalendarBound,
  datePickerDatePart,
  datePickerJoinDateTime,
  datePickerNormalizeTime,
  datePickerSegmentSet,
  datePickerTimePart,
} from '../date-picker'
import { sortIso } from '../shared/calendar'
import { datePickerBaseActions, datePickerBaseContext } from '../shared/calendar/picker-machine'
import { sameArray } from '../shared/collection/array'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { forwardFieldsetDisabled } from '../shared/dom/fieldset-disabled'
import { openAtMount } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { trackOverlayPosition } from '../shared/overlay/overlay-shell'
import { pickerCanPress, pickerColumnScroll, pickerHandOffFocus, pickerOverlayActions, pickerOverlayContext, pickerOverlayRefs, pickerTrackLayer } from '../shared/overlay/picker-machine'
import { columnScrollTargetOf } from '../shared/time/column-scroll'
import { resolveHourCycle } from '../time-field'
import { dateRangePickerAnatomy } from './date-range-picker.anatomy'

const { createMachine, guards } = setup<DateRangePickerSchema>()
const { and } = guards

/** 未指定 placement 时的默认落位，定位引擎与 connect 共用。 */
export const DATE_RANGE_PICKER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 日期格子的 CSS 选择器，取自日历解剖。 */
const CELL_TRIGGER_SELECTOR = calendarRangePickerAnatomy.build()['cell-trigger'].selector
/** 时间列的 CSS 选择器，取自本组件解剖。 */
const TIME_COLUMN_SELECTOR = dateRangePickerAnatomy.build()['time-column'].selector

/**
 * 对外的值：裁掉尾部的空位，前面的空缺原样留着。
 * 只填了终点时是 ['', 终点]——受控回写读的是同一份下标，抹掉这个空位会让终点
 * 落回起点那一格。只填起点时尾部无空位，仍是长度 1。
 */
function trimTrailingHoles(value: readonly string[]): string[] {
  const out = [...value]
  // 尾部的空串一律裁掉，前面的空缺留着
  while (out.length > 0 && out[out.length - 1] === '')
    out.pop()
  return out
}

/** 日历把同一天的起止收成一个值，这里拆回两端。 */
function bothEnds(dates: readonly string[]): string[] {
  return dates.length === 1 ? [dates[0]!, dates[0]!] : dates.slice(0, 2)
}

/**
 * 收口整份写入的区间：空串是占位先丢掉，去重升序后最多两端。
 * 给了两端却只剩一天时两端都是它：起止同一天也是一段合法的区间。
 */
function normalizeRange(next: readonly string[]): string[] {
  const filled = next.filter(v => v !== '')
  const dates = sortIso(filled)
  return filled.length > 1 ? bothEnds(dates) : dates
}

/** 解析日期（时间）串；写坏的给 null。 */
function parseDateTime(value: string): PlainDateTime | null {
  // 日期串写坏了不抛错，按解析不了处理
  try {
    return PlainDateTime.from(value)
  }
  catch {
    return null
  }
}

/** 两端按日期时间比先后：a 早于 b 为负。解析不了的排在后面，写坏的值不挡住另一端。 */
export function compareDateRangeEnds(a: string, b: string): number {
  const pa = parseDateTime(a)
  const pb = parseDateTime(b)
  // 有一端解析不了：解析得了的排前面，两端都不行视为相等
  if (!pa || !pb)
    return pa ? -1 : pb ? 1 : 0
  return PlainDateTime.compare(pa, pb)
}

/**
 * showTime 下整份写入的区间：空串占位丢掉、按日期时间升序、最多两端。
 * 不去重：起止同一刻（一天之内的同一时刻）也是一段合法的区间。
 */
function normalizeDateTimeRange(next: readonly string[]): string[] {
  return next.filter(v => v !== '').sort(compareDateRangeEnds).slice(0, 2)
}

// 数组按位比：受控时每次读都归一成新数组，用默认的 Object.is 会把每次读写都判成变更。
// 空串是占位，与该位缺席算同一件事：对外通知过滤掉空串，回写的那一份短一截
function sameValues(a: string[], b: string[] | undefined): boolean {
  // 对方没有值：算不相等
  if (!b)
    return false
  const len = Math.max(a.length, b.length)
  // 按位比较，缺的一位当作空串
  for (let i = 0; i < len; i += 1) {
    if ((a[i] ?? '') !== (b[i] ?? ''))
      return false
  }
  return true
}

/**
 * 交给日历的那份值：空串占位剔掉，showTime 下只留日期段（日历只认日期）。按底层数组缓存，同一份值每次读到的
 * 都是同一个数组——日历盯着它的引用判「值被宿主整份改写」，每读一次就出一个新数组会让刚落的起点当场作废。
 * 时间列只改时刻、不动日子：那一下交回上一次的数组，挑到一半的起点照旧留着。
 */
const filledByValue = new WeakMap<readonly string[], string[]>()
const filledByOwner = new WeakMap<object, string[]>()
/** 先看缓存；没有就把空串剔掉、取日期段重算，keepSameDates 为真且日期与上一份相同时沿用上一份的引用 */
function filledOf(owner: object, value: readonly string[], keepSameDates: boolean): string[] {
  const cached = filledByValue.get(value)
  // 同一份底层值已算过：直接用缓存，保证引用不变
  if (cached)
    return cached
  const dates = value.filter(v => v !== '').map(datePickerDatePart)
  const last = filledByOwner.get(owner)
  const next = keepSameDates && last && sameArray(last, dates) ? last : dates
  filledByValue.set(value, next)
  filledByOwner.set(owner, next)
  return next
}

/** 首个真实存在的选中值的日期段；空串是占位不算数。 */
function firstValue(values: readonly string[]): string | null {
  const first = values.find(v => v !== '')
  return first == null ? null : datePickerDatePart(first)
}

/** 取区间某一端；空串占位视同没有值。 */
function valueAt(values: readonly string[], index: 0 | 1): string | null {
  return values[index] || null
}

/**
 * 按位写入区间的一端：另一端原样留着，空缺处填空串占位，位置不因缺值而错位。
 * 两端都空即空集合。
 */
function writeRangeAt(current: readonly string[], index: 0 | 1, value: string | null): string[] {
  const next: [string, string] = [current[0] ?? '', current[1] ?? '']
  next[index] = value ?? ''
  return next[0] === '' && next[1] === '' ? [] : next
}

/** 取作者指定的时区，没指定用本机时区。 */
function timeZoneOf(service: Service<DateRangePickerSchema>): string {
  return service.prop('timeZone') ?? getLocalTimeZone()
}

/**
 * 生效聚焦日：context 未定过则退回首个选中值，再退回今天。
 *
 * 恒返回非空串：日历的 focusedValue 须始终受控，不得在受控与非受控之间切换。
 */
export function dateRangePickerFocusedValue(service: Service<DateRangePickerSchema>): string {
  return service.context.get('focusedValue')
    ?? firstValue(service.context.get('value'))
    ?? today(timeZoneOf(service)).toString()
}

/** showTime 生效：只在按天挑时有时刻可言。 */
export function dateRangePickerShowTime(service: Pick<Service<DateRangePickerSchema>, 'prop'>): boolean {
  return !!service.prop('showTime') && (service.prop('granularity') ?? 'day') === 'day'
}

/** showTime 的时间段精度，默认分钟。 */
export function dateRangePickerTimeGranularity(service: Pick<Service<DateRangePickerSchema>, 'prop'>): DatePickerTimeGranularity {
  return service.prop('timeGranularity') ?? 'minute'
}

/** defaultTime 里某一端的时刻，按精度归一；没给或写坏时为 null（按零点补）。 */
export function dateRangePickerDefaultTime(
  service: Pick<Service<DateRangePickerSchema>, 'prop'>,
  index: DateRangePickerEndIndex,
): string | null {
  return datePickerNormalizeTime(service.prop('defaultTime')?.[index], dateRangePickerTimeGranularity(service))
}

/**
 * 日历挑出来的日期拼上时刻：每一端先认它原来的时刻，没有再用 defaultTime 那一端，再没有补零点。
 */
export function dateRangePickerJoinTimes(
  service: Pick<Service<DateRangePickerSchema>, 'prop' | 'context'>,
  dates: readonly string[],
): string[] {
  const current = service.context.get('value')
  const granularity = dateRangePickerTimeGranularity(service)
  return bothEnds(dates).map((date, i) => {
    const index = i as DateRangePickerEndIndex
    const time = datePickerTimePart(current[index] ?? '') ?? dateRangePickerDefaultTime(service, index)
    return datePickerJoinDateTime(date, time, granularity)
  })
}

/** 这台编排机此刻用的语言标记：作者给的优先，没给按宿主语言，宿主也没有时按 en-US。 */
export function dateRangePickerLocale(service: Service<DateRangePickerSchema>): string {
  return resolveLocale(service.prop('locale'), service.scope)
}

/** 喂给内嵌日历的那份 props：两端与聚焦日受控，选中与聚焦经回调送回编排机。 */
export function dateRangePickerCalendarProps(service: Service<DateRangePickerSchema>): CalendarRangePickerSchema['props'] {
  const { prop, context, send } = service
  const withTime = dateRangePickerShowTime(service)
  const hasStart = !!context.get('value')[0]
  return {
    // 空串占位不交给日历：它只认真实存在的两端
    value: filledOf(service, context.get('value'), context.get('writeSource') === 'time'),
    focusedValue: dateRangePickerFocusedValue(service),
    granularity: prop('granularity'),
    // 钻到哪一层由编排机持有：日历是内嵌的，收起再展开要回到作者要的那一档
    activeView: context.get('activeView'),
    onActiveViewChange: ({ activeView }) => send({ type: 'VIEW.SET', activeView }),
    visibleCount: prop('visibleCount') ?? 1,
    // 恒六行：翻页时浮层的高度不跟着月份变
    fixedWeeks: prop('fixedWeeks') ?? true,
    // 日历按天比较，认不出带时间段的界：只交日期段，时间段由时间列在同一天时收
    min: datePickerCalendarBound(prop('min')),
    max: datePickerCalendarBound(prop('max')),
    locale: prop('locale'),
    firstDayOfWeek: prop('firstDayOfWeek'),
    timeZone: prop('timeZone'),
    isDateUnavailable: prop('isDateUnavailable'),
    allowNonContiguousRanges: prop('allowNonContiguousRanges'),
    // 正在编辑终点且已有起点：日历只改终点
    activeIndex: context.get('activeIndex') === 1 && hasStart ? 1 : 0,
    disabled: prop('disabled'),
    readOnly: prop('readOnly'),
    // 日历那几句读屏文案从同一份文案桶里取
    translations: prop('translations'),
    onValueChange: ({ value }) => send({
      type: 'VALUE.SET',
      // showTime 下日期拼上时刻：原来有的留着，没有的按 defaultTime 那一端补
      value: withTime ? dateRangePickerJoinTimes(service, value) : bothEnds(value),
      src: 'calendar',
    }),
    onFocusedValueChange: ({ focusedValue }) => send({ type: 'FOCUSED.SET', value: focusedValue }),
  }
}

/** 喂给某一组段位的那份 props：index 即它承载的那一端。 */
function dateRangePickerFieldPropsAt(
  service: Service<DateRangePickerSchema>,
  index: 0 | 1,
): DateFieldSchema['props'] {
  const { prop, context, send } = service
  const src: DateRangePickerValueSource = index === 0 ? 'field' : 'field-end'
  const withTime = dateRangePickerShowTime(service)
  return {
    value: valueAt(context.get('value'), index),
    // showTime 下一组段位承载完整的日期时间；日历仍只读日期段
    granularity: withTime ? dateRangePickerTimeGranularity(service) : DATE_PICKER_GRANULARITY,
    hourCycle: withTime ? resolveHourCycle(prop('hourCycle'), prop('locale')) : undefined,
    // 段集在场时 granularity 让路；不给就走老路，年月日按 locale 排
    segments: prop('segments') ?? datePickerSegmentSet(prop('granularity')),
    min: prop('min'),
    max: prop('max'),
    locale: prop('locale'),
    timeZone: prop('timeZone'),
    disabled: prop('disabled'),
    // 分段输入铺在触发框里，与外层同在原生 fieldset 里
    ...forwardFieldsetDisabled(prop),
    readOnly: prop('readOnly'),
    invalid: prop('invalid'),
    required: prop('required'),
    name: index === 0 ? prop('name') : prop('endName'),
    // 这一端给了整条占位就用它，没给就用两端共用的逐段占位
    placeholder: (index === 0 ? prop('startPlaceholder') : prop('endPlaceholder')) ?? prop('placeholder'),
    onValueChange: ({ value }) => {
      send({ type: 'VALUE.SET', value: writeRangeAt(context.get('value'), index, value), src })
    },
  }
}

/** 喂给起点那组段位的 props：承载 value[0]，表单名走 name。 */
export function dateRangePickerFieldProps(service: Service<DateRangePickerSchema>): DateFieldSchema['props'] {
  return dateRangePickerFieldPropsAt(service, 0)
}

/** 喂给终点那组段位的 props：承载 value[1]，表单名走 endName。 */
export function dateRangePickerFieldEndProps(service: Service<DateRangePickerSchema>): DateFieldSchema['props'] {
  return dateRangePickerFieldPropsAt(service, 1)
}

/**
 * 在浮层里按 ISO 串找到那一天的格子。
 *
 * 不能改用 queryItems：容器是本组件的 content、格子属于 calendar scope，归属过滤会把格子全滤掉。
 */
export function findDateRangePickerCellEl(container: HTMLElement | null, value: string | null): HTMLElement | null {
  // 容器还没挂上，或没有要找的日期：没有格子
  if (!container || value == null)
    return null
  const cells = [...container.querySelectorAll<HTMLElement>(CELL_TRIGGER_SELECTOR)]
  return cells.find(el => itemValue(el) === value) ?? null
}

/** 时间列的滚动定位：打开时各列停到选中的那一格，选中换格时那一列平滑滚过去。 */
function columnScrollTarget(params: Params<DateRangePickerSchema>): ColumnScrollTarget {
  return columnScrollTargetOf(params, content => [...content.querySelectorAll<HTMLElement>(TIME_COLUMN_SELECTOR)])
}

// 这台机器只管开合、值同步与焦点去处；日期数学由日历算好后以 ISO 串送进来。
// 值的受控收口在 cell（给定 prop 即受控）；开合编进 FSM 状态，受控时走守卫对 + CONTROLLED.* 影子事件 + watch。
export const dateRangePickerMachine = createMachine({
  name: 'date-range-picker',
  context: ({ prop, cell }) => ({
    // 首帧标记、展开过没有、定位结果、焦点去处与按压通道
    ...pickerOverlayContext<DateRangePickerSchema, DateRangePickerPressedKey>({ prop, cell }),
    value: cell<string[]>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value: trimTrailingHoles(value) }),
    })),
    // 聚焦日（不受控）与钻层
    ...datePickerBaseContext<DateRangePickerSchema>({ prop, cell }),
    // 最近一次写值的来源：时间列那一路只改时刻，交给日历的日期数组照旧
    writeSource: cell<DateRangePickerValueSource | null>(() => ({ defaultValue: null })),
    // 当前编辑哪一端：缺省起点，每次展开按入口重定
    activeIndex: cell<DateRangePickerEndIndex>(() => ({
      value: prop('activeIndex'),
      defaultValue: 0,
      onChange: activeIndex => prop('onActiveIndexChange')?.({ activeIndex }),
    })),
  }),
  refs: pickerOverlayRefs,
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer'],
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
    'FOCUSED.SET': { actions: ['setFocusedValue'] },
    'VIEW.SET': { actions: ['setActiveView'] },
    'ACTIVE_INDEX.SET': { actions: ['setActiveIndex'] },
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
        // 先编辑哪一端按入口定：从终点那组段位展开是终点，其余是起点
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setMoveFocusIn', 'setReturnFocus', 'setEntryIndex', 'invokeOnOpen'] },
          { target: 'open', actions: ['setMoveFocusIn', 'setReturnFocus', 'setEntryIndex', 'invokeOnOpen'] },
        ],
        // 收起态的 TOGGLE 与 OPEN 同路：受控时只通知宿主，非受控转到 open；展开前定先编辑哪一端并安排落焦与归还焦点
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setMoveFocusIn', 'setReturnFocus', 'setEntryIndex', 'invokeOnOpen'] },
          { target: 'open', actions: ['setMoveFocusIn', 'setReturnFocus', 'setEntryIndex', 'invokeOnOpen'] },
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
        // 展开态收起：受控时只通知宿主，非受控转到 closed；一并安排把焦点还回去
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 展开态的 TOGGLE 与 CLOSE 同路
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
      ...controlledOpenGuards<DateRangePickerSchema>(),

      /**
       * 这一次写值该不该收起浮层：只认日历与快捷选项两路，且要两端都落定。
       * showTime 下挑完日子还要挑时刻，收口交给确认按钮。
       */
      closesOnSelect: ({ prop, event }) => {
        const e = event.current()
        // 只认日历与快捷选项两路写值
        if (e.type !== 'VALUE.SET' || (e.src !== 'calendar' && e.src !== 'preset'))
          return false
        // showTime 按天挑：挑完日子还要挑时刻，收口交给确认按钮
        if (prop('showTime') && (prop('granularity') ?? 'day') === 'day')
          return false
        // 作者关了 closeOnSelect：不自动收起
        if ((prop('closeOnSelect') ?? true) === false)
          return false
        return e.value.filter(v => v !== '').length >= 2
      },

      /**
       * 按压守卫：整体禁用一律不进；触发钮与确认钮只管开合，只读仍可展开查看 / 收口，照有回执；其余（清空钮、
       * 快捷选项、时间格）与它们各自的写值同一道门——只读改不动值，逐条禁用的事实由 connect 随事件带来。
       */
      canPress: pickerCanPress<DateRangePickerSchema>(['trigger', 'confirm']),
    },
    actions: {
      ...controlledOpenActions<DateRangePickerSchema>({ reason: true }),
      ...pickerOverlayActions<DateRangePickerSchema>({ columnScrollTarget }),
      ...datePickerBaseActions<DateRangePickerSchema>({ firstDate: firstValue }),
      // 转入禁用一律松开；只读松开触发钮与确认钮以外的；清空钮在两端都清空时藏起，随之松开（与 connect 的 canClear 同口径）
      releaseWhenInert: ({ context, prop }) => {
        const pressed = context.get('pressed')
        // 没有按住任何部件：不用管
        if (pressed == null)
          return
        const empty = context.get('value').every(v => v === '')
        const readOnlyHit = prop('readOnly') && pressed !== 'trigger' && pressed !== 'confirm'
        // 按着的途中控件变得不可操作：整体禁用、只读时按的不是触发钮与确认钮、清空钮已没有值可清或被关掉，都替它松开
        if (prop('disabled') || readOnlyHit || (pressed === 'clear' && (empty || prop('clearable') === false)))
          context.set('pressed', null)
      },

      // 段位与时间列来的值按位落：不排序也不去重，两端各自对应一组输入框 / 一组时间列；其余来源整份归一，
      // showTime 下按日期时间排、不去重（同一刻的起止也是一段区间）
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('writeSource', e.src ?? null)
        const positional = e.src === 'field' || e.src === 'field-end' || e.src === 'time'
        // 段位与时间列来的值按位落：只留前两端，不排序不去重
        if (positional) {
          context.set('value', e.value.slice(0, 2))
          return
        }
        const withTime = !!prop('showTime') && (prop('granularity') ?? 'day') === 'day'
        context.set('value', withTime ? normalizeDateTimeRange(e.value) : normalizeRange(e.value))
      },

      clearValue: ({ context }) => context.set('value', []),

      /**
       * 值变了，日历跟着翻到那一天所在的月：终点那组段位跟终点，其余跟首个选中值。
       *
       * 不认日历与时间列两路：日历点选时已先发过 FOCUSED.SET，这里再改一遍会把区间终点的焦点拽回起点；
       * 时间列只改时刻，日子没动。
       */
      syncFocusedValue: ({ context, event }) => {
        const e = event.current()
        // 日历与时间列两路不改聚焦日
        if (e.type !== 'VALUE.SET' || e.src === 'calendar' || e.src === 'time')
          return
        const values = context.get('value')
        const end = valueAt(values, 1)
        const next = e.src === 'field-end' ? (end == null ? null : datePickerDatePart(end)) : firstValue(values)
        // 没有可跟的日期（终点为空、或区间全空）：聚焦日不动
        if (next != null)
          context.set('focusedValue', next)
      },

      // 改写当前编辑的是哪一端
      setActiveIndex: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ACTIVE_INDEX.SET')
          context.set('activeIndex', e.activeIndex)
      },

      /** 展开的入口定下先编辑哪一端：从终点那组段位展开是终点，其余（触发钮、起点那组、命令式）是起点。 */
      setEntryIndex: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'OPEN' || e.type === 'TOGGLE')
          context.set('activeIndex', e.index ?? 0)
      },

    },
    effects: {
      trackColumnScroll: pickerColumnScroll<DateRangePickerSchema>(columnScrollTarget),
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
          placement: prop('placement') ?? DATE_RANGE_PICKER_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
      }),

      // 落点显式指定为聚焦日那一格，交给 Tab 序列探测会停在第一个可聚焦元素。
      // 每次求值都现查：content 仍带 hidden 的那一帧返回 null，焦点域会重试到 DOM 就位
      trackLayer: pickerTrackLayer<DateRangePickerSchema>({
        // 展开后的初始落点：先看是否有从输入行交接来的焦点，否则取聚焦日那一格
        initialFocus: (params) => {
          const { refs, context, scope } = params
          const handedOff = pickerHandOffFocus(params)
          // 焦点本来就在输入行的某个段位上：原样交回，不搬走
          if (handedOff)
            return handedOff
          const cell = findDateRangePickerCellEl(refs.get('getContentEl')(), context.get('focusedValue'))
          // 格子还不能接焦点（content 仍隐藏）时返回 null，焦点域稍后重试
          return canTakeFocus(cell, scope) ? cell : null
        },
      }),
    },
  },
})
