/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { ColumnScrollTarget } from '../shared/time/column-scroll'
import type { TimeColumn } from '../shared/time/time-constraint'
import type { TimeDraft, TimeGranularity, TimeHourCycle, TimeSegmentType } from '../time-field'
import type {
  TimePickerColumnUnit,
  TimePickerFocusIntent,
  TimePickerPressedKey,
  TimePickerSchema,
} from './time-picker.types'
import { canTakeFocus, queryItems, resetDeclaredValue, setup } from '@xihan-ui/core'
import { sameArray } from '../shared/collection/array'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { openAtMount } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { trackOverlayPosition } from '../shared/overlay/overlay-shell'
import { pickerCanPress, pickerColumnScroll, pickerHandOffFocus, pickerOverlayActions, pickerOverlayContext, pickerOverlayRefs, pickerTagListMotion, pickerTrackLayer } from '../shared/overlay/picker-machine'
import { columnScrollTargetOf } from '../shared/time/column-scroll'
import { timePickerBaseActions, timePickerBaseGuards } from '../shared/time/picker-machine'
import { timeColumnsFor, timeItemValue } from '../shared/time/time-constraint'
import {
  draftFromTime,
  emptyTimeDraft,
  formatTimeValue,
  isTimeOutOfRange,
  parseTimeValue,
  resolveHourCycle,
  resolveTimeDraft,
  sameTimeDraft,
  segmentNumber,
  setTimeSegment,
  TIME_FIELD_GRANULARITY,
} from '../time-field'
import { findTimePickerColumn, findTimePickerItem, TIME_PICKER_TAG_LIST_SELECTOR, timePickerColumnQuery } from './time-picker.anatomy'

const { createMachine, guards } = setup<TimePickerSchema>()
const { and } = guards

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const TIME_PICKER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 是否多选。 */
function isMultiple(params: Pick<Params<TimePickerSchema>, 'prop'>): boolean {
  return params.prop('multiple') === true
}

/** 单选时的当前值：值至多一项，还没填全时为空串。 */
function singleValue(params: Params<TimePickerSchema>): string {
  return params.context.get('value')[0] ?? ''
}

/**
 * 宿主给的值归一成数组：裸串是单选的写法，空串即没有值；数组里的空串丢掉。
 * 不归一的 undefined 原样留着，那是「非受控」的唯一表达。
 */
export function toTimePickerValues(input: string | readonly string[] | undefined): string[] | undefined {
  // 未传值（非受控）：原样 undefined，这是「非受控」的唯一表达
  if (input === undefined)
    return undefined
  // 裸串是单选的写法：空串即没有值
  if (typeof input === 'string')
    return input === '' ? [] : [input]
  return input.filter(value => value !== '')
}

/** 多选的值：每一项按精度归一（'9:00' → '09:00'、多出的秒截掉），解析不了的丢掉，去重并按时刻升序。 */
function normalizeTimes(values: readonly string[], granularity: TimeGranularity): string[] {
  const out = new Set<string>()
  // 每项按精度归一后收进集合，去重
  for (const value of values) {
    const text = formatTimeValue(draftFromTime(parseTimeValue(value)), granularity)
    // 解析不了的丢掉
    if (text !== '')
      out.add(text)
  }
  return [...out].sort()
}

/** 此刻该编辑哪一份逐段值；与 connect 显示用的是同一条规则。多选时就是浮层里拼着的草稿。 */
function currentDraft(params: Params<TimePickerSchema>): TimeDraft {
  return isMultiple(params)
    ? params.context.get('draft')
    : resolveTimeDraft(singleValue(params), params.context.get('draft'))
}

/** 当前生效的小时制：prop 优先，其次由 locale 推出。 */
function currentHourCycle(params: Params<TimePickerSchema>): TimeHourCycle {
  return resolveHourCycle(params.prop('hourCycle'), params.prop('locale'))
}

/** 当前生效的精度，缺省取默认精度。 */
function currentGranularity(params: Params<TimePickerSchema>): TimeGranularity {
  return params.prop('granularity') ?? TIME_FIELD_GRANULARITY
}

/** 多选时草稿拼出的那一个能收进值就给出它：填全、在界内、还没选过、没到上限；与 connect 里「添加」钮可按同一口径 */
function addableDraft(params: Params<TimePickerSchema>): string | null {
  const text = formatTimeValue(params.context.get('draft'), currentGranularity(params))
  const current = params.context.get('value')
  const max = resolveMaxSelected(params.prop('maxSelected'))
  // 草稿没填全、已经选过或落在 min / max 之外：不能收
  if (text === '' || current.includes(text) || isTimeOutOfRange(text, params.prop('min'), params.prop('max')))
    return null
  // 已选满：不能再收
  if (max != null && current.length >= max)
    return null
  return text
}

/** 按当前草稿与各项配置算出各时间列及其选项。 */
function currentColumns(params: Params<TimePickerSchema>): TimeColumn[] {
  return timeColumnsFor(currentDraft(params), {
    granularity: currentGranularity(params),
    hourCycle: currentHourCycle(params),
    timeStep: params.prop('timeStep'),
    min: params.prop('min'),
    max: params.prop('max'),
  })
}

/**
 * 值的唯一写入口：先落缓冲、再落值，分段输入与浮层选中都经这里。
 * 顺序不能反：落值会触发 syncDraft 拿缓冲与值对账，缓冲没更新的话这一段会被拨回去。
 */
function commitDraft(params: Params<TimePickerSchema>, next: TimeDraft): void {
  params.context.set('draft', next)
  // 多选时草稿只是浮层里拼着的那一个，按「添加」才收进值
  if (isMultiple(params))
    return
  const text = formatTimeValue(next, currentGranularity(params))
  params.context.set('value', text === '' ? [] : [text])
}

/** 时间列的滚动定位：打开时各列停到选中的那一格，选中换格时那一列平滑滚过去。 */
function columnScrollTarget(params: Params<TimePickerSchema>): ColumnScrollTarget {
  return columnScrollTargetOf(params, content => queryItems(content, timePickerColumnQuery))
}

/**
 * 值住在 context 的 cell 里，受控/非受控在 cell 收口；
 * 开合编进 FSM 状态，走守卫对加 CONTROLLED.* 影子事件加 watch 那一套。
 * 分段输入的每一条语义都直接调 time-field 导出的纯函数，不在这里另写一份。
 */
export const timePickerMachine = createMachine({
  name: 'time-picker',
  context: ({ prop, cell }) => ({
    // 首帧标记、展开过没有、定位结果、焦点去处与按压通道
    ...pickerOverlayContext<TimePickerSchema, TimePickerPressedKey>({ prop, cell }),
    value: cell<string[]>(() => ({
      value: toTimePickerValues(prop('value')),
      defaultValue: toTimePickerValues(prop('defaultValue')) ?? [],
      // 数组每次都是新对象，比内容才不会把没变当成变了
      isEqual: sameArray,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    draft: cell<TimeDraft>(() => ({
      // 单选时缓冲从值起步；多选的草稿与值无关，从空起步
      defaultValue: prop('multiple') === true
        ? emptyTimeDraft()
        : draftFromTime(parseTimeValue((toTimePickerValues(prop('value')) ?? toTimePickerValues(prop('defaultValue')) ?? [])[0])),
      // 逐段比内容而不是比引用：每次写入都产出新对象，不比内容会重复通知宿主
      isEqual: sameTimeDraft,
    })),
    // 段与选项的焦点锚点：都不受控、不对外通知，服务 roving tabindex 与 data-focus 标记
    focusedSegment: cell<TimeSegmentType | null>(() => ({ defaultValue: null })),
    typeBuffer: cell<string>(() => ({ defaultValue: '' })),
    focusedColumn: cell<TimePickerColumnUnit | null>(() => ({ defaultValue: null })),
    focusedItem: cell<string | null>(() => ({ defaultValue: null })),
    focusIntent: cell<TimePickerFocusIntent>(() => ({ defaultValue: 'selected' })),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({ ...pickerOverlayRefs(), getTriggerEl: () => null }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackTagListMotion'],
  // 几类外部变化的补偿：受控开合回写、值变后拨回草稿、按住期间控件变得不可用时松开按压、选中换格时滚列
  watch: ({ track, prop, context, action }) => {
    // 开合受控时用户事件只发意图、不自改状态；宿主写回 open 后由这里派发影子事件无条件回写
    track([() => prop('open')], () => action(['syncOpen']))
    // 只兜宿主侧的写入，内部提交当场已把缓冲一起更新
    track([context.dep('value')], () => action(['syncDraft']))
    // 按住途中转入禁用 / 只读、值被清空或「添加」按不下去了：钮随即 disabled 或藏起，不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('clearable'), () => prop('multiple'), () => prop('maxSelected'), () => prop('min'), () => prop('max'), context.dep('value'), context.dep('draft')], () => action(['releaseWhenInert']))
    // 选中值变了：选中换了格的时间列平滑滚过去（打开时的那一下由展开态的 effect 直接到位）
    track([context.dep('value'), context.dep('draft')], () => action(['followColumnSelection']))
  },
  // 分段输入与值这几件事与开合无关，两个状态里都得认
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { actions: ['setValue'] },
    'VALUE.CLEAR': { guard: 'canEdit', actions: ['clearValue'] },
    'VALUE.ADD': { guard: 'canEdit', actions: ['addValue'] },
    'VALUE.REMOVE': { guard: 'canEdit', actions: ['removeValue'] },
    'VALUE.TOGGLE': { guard: 'canEdit', actions: ['toggleValue'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'SEGMENT.STEP': { guard: 'canEdit', actions: ['stepSegment'] },
    'SEGMENT.DIGIT': { guard: 'canEdit', actions: ['typeDigit'] },
    'SEGMENT.CLEAR': { guard: 'canEdit', actions: ['clearSegment'] },
    'SEGMENT.PERIOD': { guard: 'canEdit', actions: ['setPeriod'] },
    'SEGMENT.FOCUS': { actions: ['setFocusedSegment'] },
    'SEGMENT.BLUR': { actions: ['clearFocusedSegment'] },
    // 按压通道：触发钮与清空钮在收起态按、快捷选项与时间格在展开态按，两个状态都认
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // 收起态：浮层逻辑上关着，节点是否还在由退场闸门决定
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知。
        // 落点意图先记进 context：受控那一拍走 CONTROLLED.OPEN，读不到原按键事件
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        // 与 OPEN 同样两条候选：开合受控时只发出展开意图，由宿主写回 open；非受控才转入 open 并通知
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setFocusIntent', 'setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
          { target: 'open', actions: ['setFocusIntent', 'setMoveFocusIn', 'setReturnFocus', 'invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // 展开态：浮层逻辑上开着，列、快捷选项与格可以选
    open: {
      // 锚点在进入展开态时就位：列是按当前值算出来的，不必等 DOM
      entry: ['markOpened', 'setInitialFocusedItem'],
      // 按住快捷选项途中收起（Enter 在 keydown 即写值收起）或按住格子时 Escape：浮层里的部件不会再来 keyup
      exit: ['clearFocusedItem', 'releasePress'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition', 'trackColumnScroll'],
      on: {
        // 两条候选：开合受控时只发出收起意图，由宿主写回 open；非受控才转入 closed 并通知
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        // 与 CLOSE 同样两条候选：开合受控时只发意图，非受控才转入 closed 并通知
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['setReturnFocus', 'invokeOnClose'] },
          { target: 'closed', actions: ['setReturnFocus', 'invokeOnClose'] },
        ],
        'OPTION.FOCUS': { actions: ['setFocusedItem'] },
        // 选中不收起：时分秒是分列挑的，挑完一列还得接着挑下一列
        'ITEM.SELECT': { guard: 'canEdit', actions: ['selectItem'] },
        // 快捷选项给的是整份时间，写完就该收；命令式 setValue（无 src）照旧不收。
        // 受控的是 open 不是值，两条分支都照落值
        'VALUE.SET': [
          {
            guard: and('closesOnPreset', 'isOpenControlled'),
            actions: ['setValue', 'setReturnFocus', 'invokeOnClose'],
          },
          {
            guard: 'closesOnPreset',
            target: 'closed',
            actions: ['setValue', 'setReturnFocus', 'invokeOnClose'],
          },
          { actions: ['setValue'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<TimePickerSchema>(),
      ...timePickerBaseGuards<TimePickerSchema>(),
      /**
       * 按压守卫：整体禁用一律不进；触发钮只读仍可展开查看，照有回执；其余（清空钮、快捷选项、时间格）
       * 与它们各自的写值同一道门——只读改不动值，逐条禁用（越界、作者禁用、清不了）的事实由 connect 随事件带来。
       */
      canPress: pickerCanPress<TimePickerSchema>(['trigger']),
    },
    actions: {
      ...controlledOpenActions<TimePickerSchema>({ reason: true }),
      ...pickerOverlayActions<TimePickerSchema>({ columnScrollTarget }),
      ...timePickerBaseActions<TimePickerSchema>({
        draftOf: params => currentDraft(params),
        commit: (params, _event, next) => commitDraft(params, next),
      }),
      // 表单重置：值回到 defaultValue，草稿与数字输入缓冲一并清空
      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        params.context.reset('draft')
        params.context.reset('typeBuffer')
      },

      /**
       * 转入禁用一律松开；只读松开触发钮以外的；清空钮在没东西可清时藏起，随之松开。
       * 判据与 connect 里清空钮的显隐同一口径：value 与各段缓冲都空才算清干净。
       * 「添加」钮收完这一个就按不下去了（已选过），随之松开
       */
      releaseWhenInert: (params) => {
        const { context, prop } = params
        const pressed = context.get('pressed')
        // 没有按住任何部件
        if (pressed == null)
          return
        // 整体禁用，或只读且按住的不是触发钮（只读仍可展开查看）：松开
        if (prop('disabled') || (prop('readOnly') && pressed !== 'trigger')) {
          context.set('pressed', null)
          return
        }
        // 「添加」钮：非多选或已没有可添加的草稿时松开
        if (pressed === 'confirm') {
          // 收的是这一枚「添加」钮：没有可添加的草稿就松开
          if (!isMultiple(params) || addableDraft(params) == null)
            context.set('pressed', null)
          return
        }
        const draft = context.get('draft')
        const dirty = context.get('value').length > 0 || draft.hour != null || draft.minute != null
          || draft.second != null || draft.dayPeriod != null
        // 清空钮：值与各段缓冲都空，或关了 clearable：松开
        if (pressed === 'clear' && (!dirty || prop('clearable') === false))
          context.set('pressed', null)
      },

      /**
       * 展开那一刻焦点落在时列：这一段已填的值仍在列里就停在它上面，否则退回意图那一端。
       * 列由纯函数按当前值算出，这里不必查 DOM。
       */
      setInitialFocusedItem: (params) => {
        const first = currentColumns(params)[0]
        // 没有任何时间列
        if (!first)
          return
        const current = segmentNumber(currentDraft(params), first.unit, currentHourCycle(params))
        const selected = current == null ? null : timeItemValue(current)
        // 从输入段展开时保留段上的编辑焦点；从触发器展开则把空值落到第一项，
        // 避免焦点停在整列容器上，也让方向键与 Enter 立即有明确起点。
        const intent = params.context.get('focusIntent')
        // 指针展开（没有要求焦点进入）且首列这一段还空着：不预设锚点，由列容器接住焦点
        if (!params.context.get('moveFocusIn') && intent === 'selected' && selected == null)
          return
        const edge = intent === 'last' ? first.options.at(-1) : first.options[0]
        params.context.set('focusedColumn', first.unit)
        params.context.set(
          'focusedItem',
          selected != null && first.options.includes(selected) ? selected : (edge ?? null),
        )
      },

      // 记下焦点所在的列与格
      setFocusedItem: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'OPTION.FOCUS')
          return
        context.set('focusedColumn', e.unit)
        context.set('focusedItem', e.value)
      },

      /**
       * 浮层里选中一格：只改对应的那一段，其余段原样留着。
       * 走的是与分段输入同一个 setTimeSegment，12 小时制下按当前上午/下午换算回 0-23。
       */
      selectItem: (params) => {
        const e = params.event.current()
        if (e.type !== 'ITEM.SELECT')
          return
        params.context.set('typeBuffer', '')
        params.context.set('focusedColumn', e.unit)
        params.context.set('focusedItem', e.value)
        commitDraft(
          params,
          setTimeSegment(currentDraft(params), e.unit, Number(e.value), currentHourCycle(params)),
        )
      },

      // 外部写值：多选整组归一后替换；单选解析第一项，回填缓冲
      setValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.SET')
          return
        // 多选：直接归一后替换整组
        if (isMultiple(params)) {
          params.context.set('value', normalizeTimes(e.value, currentGranularity(params)))
          return
        }
        // 走一遍解析再回填：写坏的串等同于清空
        commitDraft(params, draftFromTime(parseTimeValue(e.value[0])))
      },

      // 清空：多选清选中的那一组，单选清草稿
      clearValue: (params) => {
        // 多选清的是选中的那一组，浮层里拼着的草稿留着
        if (isMultiple(params)) {
          params.context.set('value', [])
          return
        }
        commitDraft(params, emptyTimeDraft())
        params.context.set('typeBuffer', '')
      },

      /** 把草稿收进值：填全、在界内、还没选过、没到上限才收；收完草稿留着，改一列就能接着添下一个。 */
      addValue: (params) => {
        // 单选没有「添加」
        if (!isMultiple(params))
          return
        const text = addableDraft(params)
        // 能收进值才收，收完草稿留着
        if (text != null)
          params.context.set('value', normalizeTimes([...params.context.get('value'), text], currentGranularity(params)))
      },

      // 摘掉一个选中值（标签删除钮、退格）
      removeValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.REMOVE')
          return
        params.context.set('value', params.context.get('value').filter(value => value !== e.value))
      },

      /** 快捷选项点一下切换：选过的点掉，没选过的加进来（满了就加不进）。 */
      toggleValue: (params) => {
        const e = params.event.current()
        // 只有多选才有切换
        if (e.type !== 'VALUE.TOGGLE' || !isMultiple(params))
          return
        const current = params.context.get('value')
        // 点的是已选中的：摘掉
        if (current.includes(e.value)) {
          params.context.set('value', current.filter(value => value !== e.value))
          return
        }
        const max = resolveMaxSelected(params.prop('maxSelected'))
        // 已选满：加不进来
        if (max != null && current.length >= max)
          return
        params.context.set('value', normalizeTimes([...current, e.value], currentGranularity(params)))
      },

      markTagListTracked: ({ context }) => context.set('tagListTracked', true),

      // 记下焦点所在的段，换段时数字输入缓冲重新开始
      setFocusedSegment: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'SEGMENT.FOCUS')
          return
        // 换段就重开一轮数字输入
        if (context.get('focusedSegment') !== e.segment)
          context.set('typeBuffer', '')
        context.set('focusedSegment', e.segment)
      },

      /**
       * 把缓冲拨回权威值。
       * 缓冲算出来的串与当前值一致时直接返回，否则会把填了一半的段当成外部清空抹掉。
       */
      syncDraft: (params) => {
        // 多选的草稿与值无关：值变了（添加、摘掉、宿主写回）草稿照旧
        if (isMultiple(params))
          return
        const value = singleValue(params)
        // 缓冲拼出的串与当前值一致：这轮变化是内部提交引起的，不重拨
        if (formatTimeValue(params.context.get('draft'), currentGranularity(params)) === value)
          return
        params.context.set('draft', draftFromTime(parseTimeValue(value)))
      },
    },
    effects: {
      trackTagListMotion: pickerTagListMotion<TimePickerSchema>(TIME_PICKER_TAG_LIST_SELECTOR),
      trackColumnScroll: pickerColumnScroll<TimePickerSchema>(columnScrollTarget),
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读
      // 展开期间持续定位：位置结果写进 context 供 connect 读，清理时撤掉订阅
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        engine: refs.get('position'),
        flush,
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? TIME_PICKER_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
        }),
        onResult: result => context.set('position', result),
      }),

      // 显式指定落焦点，两种落点都不交给 Tab 序列探测：探测按文档序取 content 的可 tab 后代，
      // 作者放在列前面的输入框会把焦点抢走，而键盘处理器挂在 content 上，方向键就此失灵。
      trackLayer: pickerTrackLayer<TimePickerSchema>({
        // 展开后焦点该落在哪：优先交还输入段上原有的焦点，其次已记的锚点格，最后才是首列容器
        initialFocus: (params) => {
          const { refs, context, scope } = params
          const content = refs.get('getContentEl')()
          // content 节点还没挂上：交给焦点域稍后重试
          if (!content)
            return null
          // 点输入行展开时焦点本来就在输入行里的某个段：原样交回
          const handedOff = pickerHandOffFocus(params)
          // 有交还过来的落点就用它，不搬走焦点
          if (handedOff)
            return handedOff
          const unit = context.get('focusedColumn')
          const value = context.get('focusedItem')
          // 已记下锚点格：落在那一格上；格暂时不能聚焦则返回 null 让焦点域重试
          if (unit != null && value != null) {
            const el = findTimePickerItem(content, unit, value)
            return canTakeFocus(el, scope) ? el : null
          }
          // 判据与 setInitialFocusedItem 同一条：只有「指针入口且首列那一段还空着」才真的没有锚点。
          // 其余情形是本轮该有锚点却还没挑出来，返回 null 让焦点域重试。
          const first = currentColumns(params)[0]
          const empty = !first || segmentNumber(currentDraft(params), first.unit, currentHourCycle(params)) == null
          // 不是「指针展开且首列还空着」：本该有锚点却还没挑出来，返回 null 让焦点域重试
          if (!first || !empty || context.get('focusIntent') !== 'selected')
            return null
          const columnEl = findTimePickerColumn(content, first.unit)
          return canTakeFocus(columnEl, scope) ? columnEl : null
        },
        // 归还落点显式给触发器，避免 Safari 指针激活时退回 body。
        restoreTarget: ({ refs }) => refs.get('getTriggerEl')(),
      }),
    },
  },
})
