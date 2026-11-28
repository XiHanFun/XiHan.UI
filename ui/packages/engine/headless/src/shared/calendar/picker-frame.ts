/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 日期选择器与日期范围选择器连接层的共同骨架：输入行的换段与展开收起、快捷选项列、时间列的键盘走位与对外动作。
// 它只算值、只给动作，不产出任何 DOM 属性——属性字典由两个组件各自的 connect 写，
// 门禁按「哪份 connect 发了哪些属性」逐组件对账，属性得写在组件自己那份文件里。

import type { AnatomyPart, MachineSchema, NavIntent, Service } from '@xihan-ui/core'
import type { DateFieldSchema, DateSegmentType } from '../../date-field'
import type { DatePickerTimeGranularity, DatePickerTimeModel, DatePickerTimeModelInput } from '../../date-picker/date-picker.time'
import type { DatePickerPreset, DatePickerPresetState, DatePickerTimeUnit } from '../../date-picker/date-picker.types'
import type { TimeHourCycle } from '../../time-field/time-field.types'
import type { ResolvedTimeStep, TimeStep, TimeUnavailablePredicate } from '../time/time-constraint'
import type { CalendarView } from './grid'
import { focusSafely, navIntentFromKey, readDirection, stepIndex } from '@xihan-ui/core'
import { applySegmentDigit, dateFieldAnatomy, dateSegmentRange, parseBoundary, segmentMaxDigits } from '../../date-field'
import { datePickerPresetDates } from '../../date-picker/date-picker.presets'
import { datePickerJoinDateTime, datePickerTimeModel } from '../../date-picker/date-picker.time'
import { resolveHourCycle } from '../../time-field'
import { sameArray as sameDates } from '../collection/array'
import { resolveTimeStep } from '../time/time-constraint'

/** 段位的 CSS 选择器，取自分段输入那一份解剖。 */
const SEGMENT_SELECTOR = dateFieldAnatomy.build().segment.selector

const DIGIT = /^\d$/

/** 带了 Ctrl / Meta / Alt 的组合键：换段、列内走位与退格删值都不接它。 */
export function hasModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey
}

/**
 * 两个选择器编排机器的公共下界：只钉住骨架读到的那几个 prop。
 * 事件由具体机器各自收窄；骨架发的几条（OPEN / CLOSE / TOGGLE / VALUE.SET / VALUE.CLEAR / VIEW.SET）两台机器同形。
 */
export interface DatePickerFrameSchema extends MachineSchema {
  props: {
    disabled?: boolean
    readOnly?: boolean
    invalid?: boolean
    clearable?: boolean
    min?: string
    max?: string
    locale?: string
    presets?: DatePickerPreset[]
    hourCycle?: TimeHourCycle
    timeStep?: TimeStep
    isTimeUnavailable?: TimeUnavailablePredicate
  }
  state: 'open' | 'closed'
}

/** 骨架用到的部件：两个选择器在这几处同名，选择器按各自的 scope 区分。 */
export type DatePickerFramePart
  = | 'root'
    | 'segment-group'
    | 'trigger'
    | 'clear-trigger'
    | 'content'
    | 'preset-group'
    | 'preset'
    | 'time-column'
    | 'time-item'

export interface DatePickerFrameOptions {
  /** showTime 生效：快捷选项写值时拼上时刻。 */
  showTime: boolean
  timeGranularity: DatePickerTimeGranularity
  /** 内嵌日历的判定：某一天落在 min/max 之外或被作者判为不可用。 */
  isDateUnavailable: (date: string) => boolean
  /** 一条快捷选项带的日期数与选择模式合不合。 */
  presetFits: (dates: readonly string[]) => boolean
  /** 快捷选项的选中判定比对的那一份日期。 */
  selectedDates: readonly string[]
  /** showTime 下快捷选项第 index 个日期拼上的时刻；null 即零点。 */
  presetTimeAt: (index: number) => string | null
}

/** 一份时间列各自的那几项：时刻、所属日期，区间终点还有同一天起点的时刻与所在的端。 */
export type DatePickerFrameTimeInput = Pick<DatePickerTimeModelInput, 'time' | 'date' | 'timeMin' | 'index'>

export interface DatePickerControlClickOptions {
  /** 触发钮与清空钮之外另有自己处理器的部件，落在它们身上的这一下不归输入行。 */
  ignore?: string
  /** 收着时点输入行：展开。target 是这一下落在的节点，组件据此决定从哪一路、从哪一端展开。 */
  onOpen: (target: Element | null) => void
}

export interface DatePickerTimeColumnKeyOptions {
  /** 换列落到的那一列此刻的 Tab 落点；unit 取自那一列的 data-unit。 */
  anchorIn: (unit: DatePickerTimeUnit, column: HTMLElement) => string | null
  /** 确认键落在一格上：把这一格写进值。 */
  onPick: (option: string) => void
}

/** 骨架对外露出的那一面：算好的值与动作，两个组件的 connect 据此写属性。 */
export interface DatePickerFrame {
  open: boolean
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  /** 只读与禁用都改不了选中值，禁用还额外展不开浮层。 */
  interactive: boolean
  /** 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下。 */
  clearable: boolean
  /** 小时制缺省按 locale 推断，与 TimePicker / TimeRangePicker 同一口径。 */
  hourCycle: TimeHourCycle
  timeStep: ResolvedTimeStep
  /** 快捷选项逐条的状态，数据顺序。 */
  presets: readonly DatePickerPresetState[]
  /** 快捷选项列此刻的 Tab 落点；一条选项都没有时为 null。 */
  presetAnchor: string | null
  /** 一份时间列此刻的投影：精度、小时制、步进、min/max、作者判定与 locale 由骨架补齐。 */
  timeModelOf: (input: DatePickerFrameTimeInput) => DatePickerTimeModel
  /** 同一份分段输入里第一个没被 granularity 收起的段位拿焦点。 */
  focusFirstSegment: (from: HTMLElement) => void
  /** 把分段输入的段位按键包一层：值那一路仍交给它，敲满一段与水平方向键的换段在这里补。 */
  segmentKeyDown: (
    field: Service<DateFieldSchema>,
    type: DateSegmentType,
    onKeyDown: (event: KeyboardEvent) => void,
  ) => (event: KeyboardEvent) => void
  /** 输入行的点击：展开着就收起，收着就交给 onOpen 展开；落在自带处理器的部件上不管。 */
  controlClick: (event: MouseEvent, options: DatePickerControlClickOptions) => void
  /** 分段容器上的按键：Alt+ArrowDown 交给 onOpen 展开，展开时 Enter 收起。 */
  segmentGroupKeyDown: (event: KeyboardEvent, onOpen: () => void) => void
  /** 触发钮的点击：开合切换。 */
  triggerClick: () => void
  /** 点快捷选项：整份日期一次写进去。 */
  pickPreset: (value: string) => void
  /** 快捷选项列上的按键：上下键与 Home/End 在列内回绕着走，确认键写值。 */
  presetGroupKeyDown: (event: KeyboardEvent) => void
  /** 时间列上的按键：上下键在列内走，左右键换列，确认键交给 onPick。 */
  timeColumnKeyDown: (event: KeyboardEvent, options: DatePickerTimeColumnKeyOptions) => void
  setOpen: (next: boolean) => void
  setValue: (next: string[]) => void
  /** 发起清空；关掉 clearable 时不生效。 */
  clear: () => void
  setActiveView: (next: CalendarView) => void
}

export function createDatePickerFrame<S extends DatePickerFrameSchema>(
  service: Service<S>,
  parts: Readonly<Record<DatePickerFramePart, AnatomyPart>>,
  options: DatePickerFrameOptions,
): DatePickerFrame {
  const { state, prop, send } = service
  const open = state.get() === 'open'
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  // 只读与禁用都改不了选中值，禁用还额外展不开浮层
  const interactive = !disabled && !readOnly
  // 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下
  const clearable = prop('clearable') !== false

  // 小时制缺省按 locale 推断，与 TimePicker / TimeRangePicker 同一口径
  const hourCycle = resolveHourCycle(prop('hourCycle'), prop('locale'))
  const timeStep = resolveTimeStep(prop('timeStep'))

  /** 一份时间列：格按步进取样、界外的格只标不可选，约束全部取自组件的 prop。 */
  const timeModelOf = (input: DatePickerFrameTimeInput): DatePickerTimeModel => datePickerTimeModel({
    ...input,
    granularity: options.timeGranularity,
    hourCycle,
    timeStep: prop('timeStep'),
    min: prop('min'),
    max: prop('max'),
    isTimeUnavailable: prop('isTimeUnavailable'),
    locale: prop('locale'),
  })

  /** 一列里的全部选项，文档序。事件那一刻现查，不缓存节点数组。 */
  const timeItemsIn = (column: HTMLElement | null): HTMLElement[] =>
    column ? [...column.querySelectorAll<HTMLElement>(parts['time-item'].selector)] : []

  /** 格自报的不可选：方向键在列内走时跳过它们。 */
  const timeItemInert = (el: HTMLElement): boolean => el.getAttribute('aria-disabled') === 'true'

  /** 同一份浮层里露出来的全部时间列，文档序；区间的起止两组连着排。收起的列（没开 showTime）不算一站。 */
  const timeColumnsIn = (from: HTMLElement): HTMLElement[] => {
    const content = from.closest<HTMLElement>(parts.content.selector)
      ?? from.closest<HTMLElement>(parts.root.selector)
    return content
      ? [...content.querySelectorAll<HTMLElement>(parts['time-column'].selector)].filter(el => !el.hasAttribute('hidden'))
      : []
  }

  /** 换列：落到目标列的 Tab 落点上（选中项，没有就头一个按得下的项）；区间的两组连着走。 */
  const moveTimeColumn = (
    from: HTMLElement,
    intent: NavIntent,
    anchorIn: DatePickerTimeColumnKeyOptions['anchorIn'],
  ): void => {
    const live = timeColumnsIn(from)
    const at = stepIndex(live.length, live.indexOf(from), intent, { loop: false })
    if (at < 0)
      return
    const target = live[at]!
    const items = timeItemsIn(target)
    const unit = target.getAttribute('data-unit') as DatePickerTimeUnit | null
    const anchor = unit ? anchorIn(unit, target) : null
    focusSafely(items.find(el => el.getAttribute('data-value') === anchor) ?? items[0])
  }

  // —— 快捷选项：一条选项就是一次整份写值 ——
  const presetInput: readonly DatePickerPreset[] = prop('presets') ?? []
  const presets: readonly DatePickerPresetState[] = presetInput.map((preset) => {
    const dates = datePickerPresetDates(preset.value)
    // 与模式不配、或有哪一天落在 min/max 之外 / 被作者判为不可用的，按下不写值
    const presetDisabled = !!preset.disabled || !options.presetFits(dates) || dates.some(d => options.isDateUnavailable(d))
    const selected = dates.length > 0 && sameDates(options.selectedDates, dates)
    return { ...preset, dates, disabled: presetDisabled, selected }
  })

  /** 一列里的全部选项，文档序。事件那一刻现查，不缓存节点数组。 */
  const presetItemsIn = (from: HTMLElement): HTMLElement[] => {
    const list = from.closest<HTMLElement>(parts['preset-group'].selector)
    return list ? [...list.querySelectorAll<HTMLElement>(parts.preset.selector)] : []
  }

  /**
   * 这一列此刻的 Tab 落点：命中的那一条，没命中就落头一条。
   * 不另立「聚焦到哪一条」的状态——落点由选中值推得出来，焦点本身交给 DOM。
   */
  const presetAnchor = presets.find(p => p.selected && !p.disabled)?.value
    ?? presets.find(p => !p.disabled)?.value
    ?? presets[0]?.value
    ?? null

  /**
   * 点快捷选项：整份日期一次写进去，收不收浮层由 closeOnSelect 那条守卫决定。
   * showTime 下日期要拼上此刻的时间段，不然会把已挑好的时间抹掉。
   */
  const pickPreset = (v: string): void => {
    const preset = presets.find(p => p.value === v)
    if (!interactive || !preset || preset.disabled)
      return
    const next = options.showTime
      ? preset.dates.map((date, i) => datePickerJoinDateTime(date, options.presetTimeAt(i), options.timeGranularity))
      : preset.dates
    send({ type: 'VALUE.SET', value: next, src: 'preset' } as S['event'])
  }

  const bounds = { min: parseBoundary(prop('min')), max: parseBoundary(prop('max')) }

  /**
   * 同一份分段输入里的全部段位，文档序。事件那一刻现查，不缓存节点数组。
   *
   * 不走 queryItems：它按容器自己的 part 过滤归属，而段位属于分段输入那份解剖，会被全部滤掉。
   */
  const segmentsIn = (from: HTMLElement): HTMLElement[] => {
    const host = from.closest<HTMLElement>(parts['segment-group'].selector)
      ?? from.closest<HTMLElement>(parts.root.selector)?.querySelector<HTMLElement>(parts['segment-group'].selector)
    return host ? [...host.querySelectorAll<HTMLElement>(SEGMENT_SELECTOR)] : []
  }

  // granularity 之外的段带 hidden 留在文档里，换段必须跳过
  const isSpare = (el: HTMLElement): boolean => el.hasAttribute('hidden')

  const focusSegmentAt = (nodes: HTMLElement[], index: number): void => {
    if (index >= 0)
      focusSafely(nodes[index])
  }

  const moveSegment = (from: HTMLElement, intent: NavIntent): void => {
    const nodes = segmentsIn(from)
    focusSegmentAt(nodes, stepIndex(nodes.length, nodes.indexOf(from), intent, {
      loop: false,
      skip: i => isSpare(nodes[i]!),
    }))
  }

  /** 同一份分段输入里第一个没被 granularity 收起的段位。 */
  const firstSegmentIn = (from: HTMLElement): HTMLElement | undefined => {
    const nodes = segmentsIn(from)
    return nodes[stepIndex(nodes.length, -1, 'first', { skip: i => isSpare(nodes[i]!) })]
  }

  const focusFirstSegment = (from: HTMLElement): void => {
    focusSafely(firstSegmentIn(from))
  }

  /**
   * 这一下数字键会不会把本段敲满。必须在 onKeyDown 写入之前算：写完缓冲即被清空。
   */
  const digitFillsSegment = (
    field: Service<DateFieldSchema>,
    event: KeyboardEvent,
    type: DateSegmentType,
  ): boolean => {
    if (!DIGIT.test(event.key))
      return false
    const live = field.context.get('segments')
    const buffer = field.context.get('typing')
    const result = applySegmentDigit(
      buffer?.segment === type ? buffer.digits : '',
      event.key,
      { range: dateSegmentRange(type, live, bounds), maxDigits: segmentMaxDigits(type) },
    )
    return !!result?.complete
  }

  return {
    open,
    disabled,
    readOnly,
    invalid,
    interactive,
    clearable,
    hourCycle,
    timeStep,
    presets,
    presetAnchor,
    timeModelOf,
    focusFirstSegment,
    pickPreset,

    segmentKeyDown: (field, type, onKeyDown) => (event) => {
      const el = event.currentTarget as HTMLElement
      const fills = interactive && !hasModifier(event) && digitFillsSegment(field, event, type)
      // 值那一路交给分段输入：加减、直填、清段与拦默认行为都在它手里
      onKeyDown(event)
      // 换段由这里补：分段输入按自己的根选择器找同组段位，而这里没有那个根节点
      if (!interactive || hasModifier(event))
        return
      if (fills) {
        moveSegment(el, 'next')
        return
      }
      // 只认水平轴与 Home/End；上下键是改值，已由分段输入接走
      const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(event.currentTarget as Element) })
      if (intent)
        moveSegment(el, intent)
    },

    controlClick: (event, { ignore, onOpen }) => {
      if (disabled)
        return
      // 触发钮与清空钮（以及组件另报的部件）各有自己的处理器，落在它们身上的这一下不归这里
      const el = event.target as Element | null
      if (el?.closest(parts.trigger.selector) || el?.closest(parts['clear-trigger'].selector) || (ignore != null && el?.closest(ignore)))
        return
      // 再点一下收起：点开与收起对称，不然浮层展开后指针那条路就没有出口了
      // （段位敲出来的值不触发"选完即收"，触发钮又是可选部件）
      if (open) {
        send({ type: 'CLOSE', src: 'close-trigger' } as S['event'])
        return
      }
      onOpen(el)
    },

    segmentGroupKeyDown: (event, onOpen) => {
      if (disabled)
        return
      // Alt+ArrowDown 展开：下拉类控件通用的展开键，段位原本就不认它
      if (!open && event.altKey && event.key === 'ArrowDown') {
        event.preventDefault()
        onOpen()
        return
      }
      // Enter 收起:段位里敲出来的值不触发"选完即收"(那时人还在打字),
      // 于是得给一个"我填完了"的手势。触发钮是可选部件,不能指望人去点那个箭头
      if (open && !event.altKey && event.key === 'Enter') {
        event.preventDefault()
        send({ type: 'CLOSE', src: 'close-trigger' } as S['event'])
      }
    },

    triggerClick: () => {
      // 守卫防程序化派发（原生 disabled 不派 click）
      if (!disabled)
        send({ type: 'TOGGLE', src: 'trigger' } as S['event'])
    },

    presetGroupKeyDown: (event) => {
      if (disabled || hasModifier(event))
        return
      const items = presetItemsIn(event.currentTarget as HTMLElement)
      const current = (event.target as HTMLElement | null)?.closest<HTMLElement>(parts.preset.selector) ?? null

      // 上下键与 Home/End 在列内走，到头回绕——一列就是一圈选项
      const within = navIntentFromKey(event, { axis: 'vertical' })
      if (within) {
        event.preventDefault()
        const at = stepIndex(items.length, current ? items.indexOf(current) : -1, within, { loop: true })
        if (at >= 0)
          focusSafely(items[at])
        return
      }

      if (event.key === 'Enter' || event.key === ' ') {
        // 焦点还在列上（这一列是空的）时没有可落的条目
        if (!current)
          return
        event.preventDefault()
        const value = current.getAttribute('data-value')
        if (value != null)
          pickPreset(value)
      }
    },

    timeColumnKeyDown: (event, { anchorIn, onPick }) => {
      if (disabled || hasModifier(event))
        return
      const column = event.currentTarget as HTMLElement
      const items = timeItemsIn(column)
      // 焦点在哪一格：事件从那一格冒上来。落在列自己身上时从头一格起步
      const current = (event.target as HTMLElement | null)?.closest<HTMLElement>(parts['time-item'].selector) ?? null

      // 上下键与 Home/End 在列内走，到头回绕——一列就是一圈数；按不下去的格跳过
      const within = navIntentFromKey(event, { axis: 'vertical' })
      if (within) {
        event.preventDefault()
        const at = stepIndex(items.length, current ? items.indexOf(current) : -1, within, {
          loop: true,
          skip: i => timeItemInert(items[i]!),
        })
        if (at >= 0)
          focusSafely(items[at])
        return
      }

      // 左右键换列，两端停住；区间的两组连着走
      const across = navIntentFromKey(event, { axis: 'horizontal', home: false, dir: readDirection(event.currentTarget as Element) })
      if (across) {
        event.preventDefault()
        moveTimeColumn(column, across, anchorIn)
        return
      }

      if (event.key === 'Enter' || event.key === ' ') {
        // 焦点还在列上（这一列是空的）时没有可落的格
        if (!current)
          return
        event.preventDefault()
        const option = current.getAttribute('data-value')
        if (option != null)
          onPick(option)
      }
    },

    setOpen: (next) => {
      if (next !== open)
        send({ type: next ? 'OPEN' : 'CLOSE' } as S['event'])
    },
    setValue: next => send({ type: 'VALUE.SET', value: next, src: 'api' } as S['event']),
    clear: () => {
      if (clearable)
        send({ type: 'VALUE.CLEAR' } as S['event'])
    },
    setActiveView: next => send({ type: 'VIEW.SET', activeView: next } as S['event']),
  }
}
