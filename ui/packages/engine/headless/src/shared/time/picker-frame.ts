/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 时间选择器连接层的共同骨架：生效的精度、小时制与步进，分段输入的键盘、键盘入口、触发钮的激活来路、
// 清空、快捷选项列与时间列的键盘分派。时间选择器与时间范围选择器共用。
// 它只算值、只给动作，不产出任何 DOM 属性——属性字典由两个组件各自的 connect 写，
// 门禁按「哪份 connect 发了哪些属性」逐组件对账，属性得写在组件自己那份文件里。

import type { AnatomyPart, ControlVariant, ItemQuery, MachineSchema, NavIntent, Service } from '@xihan-ui/core'
import type { TimeDayPeriod, TimeDraft, TimeGranularity, TimeHourCycle, TimeSegmentType } from '../../time-field/time-field.types'
import type { ResolvedTimeStep, TimeColumnUnit, TimeStep, TimeUnavailablePredicate } from './time-constraint'
import { focusSafely, hasCommandModifier, itemValue, navigateItems, navIntentFromKey, queryItems, readDirection } from '@xihan-ui/core'
import {
  appendSegmentDigit,
  draftFromTime,
  formatTimeValue,
  resolveHourCycle,
  segmentNumber,
  segmentRange,
  timeSegments,
  timeSegmentText,
} from '../../time-field/index'
import { overlayContentMounted } from '../disclosure/disclosure-mount'
import { dayPeriodLabel } from './day-period'
import { isTimeItemUnavailable, resolveTimeStep, timeItemValue } from './time-constraint'
import { parseTimeValue, TIME_FIELD_GRANULARITY } from './time-value'

/**
 * 两个时间选择器的公共 schema 下界：只钉住骨架读到的 props 与 context。
 * 事件由具体机器收窄——那一片是联合类型，收窄后反而不再是下界的子类型，所以这里只留 MachineSchema 的宽松默认；
 * 骨架发的几个事件（OPEN / CLOSE / TOGGLE / VALUE.SET / VALUE.CLEAR）两台机器的事件表里同形。
 */
export interface TimePickerFrameSchema extends MachineSchema {
  props: {
    locale?: string
    hourCycle?: TimeHourCycle
    granularity?: TimeGranularity
    timeStep?: TimeStep
    disabled?: boolean
    readOnly?: boolean
    invalid?: boolean
    required?: boolean
    clearable?: boolean
    variant?: ControlVariant
    lazyMount?: boolean
    unmountOnExit?: boolean
    isTimeUnavailable?: TimeUnavailablePredicate
    onClear?: () => void
  }
  context: {
    opened: boolean
    typeBuffer: string
    focusedItem: string | null
  }
}

/** 骨架认的部件：两个组件的解剖里都有这几个。 */
export type TimePickerFramePart = 'root' | 'control' | 'segment-group' | 'trigger' | 'clear-trigger' | 'preset-group' | 'preset'

export interface TimePickerFrameOptions {
  /** 组件解剖 build() 出来的部件表。 */
  parts: Readonly<Record<TimePickerFramePart, AnatomyPart>>
  /**
   * 段间移动的查询边界。单值取 control：几段都在输入行里；
   * 区间取 segment-group：容器取所在那一端的段位组，方向键因此不跨组。
   */
  segmentScope: 'control' | 'segment-group'
  /** 分段输入的集合。 */
  segmentQuery: ItemQuery
  /** 快捷选项的集合：容器取那一列自己。 */
  presetQuery: ItemQuery
  /** 键盘入口是触发钮而不是首段：单值多选时段位不出现，入口只剩触发钮。 */
  triggerEntry: boolean
}

/** 段上编辑类按键落到哪一份值：两个组件的事件形状不同（区间带端号），由各自的 connect 发。 */
export interface TimeSegmentKeyActions {
  /** 上下键：把这一段加减一格。 */
  step: (delta: 1 | -1) => void
  /** 退格 / Delete：清掉这一段。 */
  clear: () => void
  /** 上下午段按 a / p 直接指定。 */
  period: (period: TimeDayPeriod) => void
  /** 数字直输：并入这一段的输入缓冲。 */
  digit: (digit: string) => void
}

export interface TimeControlClickOptions {
  /** 展开的入口：src=control 表示这一下的用意是编辑段位，焦点留在段上、不搬进浮层。 */
  src: 'trigger' | 'control'
  /** 触发钮与清空钮之外、另有自己处理器的节点（选择器）；落在它们身上的这一下不归输入行。 */
  skip?: string
}

/** 时间列上的按键分派：列内与列间怎么走、确认键认哪一格，由组件按自己的列身份实现。 */
export interface TimeColumnsKeyOptions {
  /** 上下键与 Home/End：列内移动。 */
  moveWithin: (content: HTMLElement, intent: NavIntent) => void
  /** 左右键：换列。 */
  moveAcross: (content: HTMLElement, intent: NavIntent) => void
  /** Enter / Space：认焦点所在的那一格。 */
  commit: (content: HTMLElement) => void
}

export interface TimePresetGroupKeyOptions {
  /** 确认键落在一条快捷选项上：交给组件按自己的值形状写入。 */
  onPick: (value: string) => void
}

/** 快捷选项求 Tab 落点时用到的那几项状态。 */
export interface TimePresetAnchorEntry {
  readonly value: string
  readonly selected: boolean
  readonly disabled: boolean
}

/** 骨架对外露出的那一面：算好的值与动作，两个组件的 connect 据此写属性。 */
export interface TimePickerFrame {
  open: boolean
  locale: string | undefined
  /** 实际生效的小时制（prop 未提供时由 locale 推断）。 */
  hourCycle: TimeHourCycle
  granularity: TimeGranularity
  timeStep: ResolvedTimeStep
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  required: boolean
  /** 只读与禁用在"能不能改"上是一回事，在"能不能聚焦"上不是；后者见各段的 tabindex。 */
  editable: boolean
  /** 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下。 */
  clearable: boolean
  /** 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档。 */
  variant: ControlVariant
  /** 当前参与显示的段，文档序。 */
  segments: TimeSegmentType[]
  /** 挂卸只管 content 里的面板：positioner 与 content 节点常驻，触发钮的 aria-controls 始终指得到它。 */
  isContentMounted: (present: boolean) => boolean
  /**
   * 段间 roving tabindex 的锚点：焦点在组内跟焦点走，否则落在第一段。
   * 判据先过一遍这一段此刻还在不在：granularity 或 hourCycle 变小时它可能已被收起。
   */
  segmentAnchorOf: (focused: TimeSegmentType | null) => TimeSegmentType
  /**
   * 作者写的时刻归一成组件自己的值形状（'9:00' → '09:00'，多出的秒按精度截掉），
   * 命中判定与写值都用归一后的串；解析不了的为 null。
   */
  normalizeTime: (raw: string) => string | null
  /**
   * 快捷选项列此刻的 Tab 落点：命中且按得下的那一条，没命中就落头一条按得下的。
   * 不另立「聚焦到哪一条」的状态——落点由当前值推得出来，焦点本身交给 DOM。
   */
  presetAnchorOf: (presets: readonly TimePresetAnchorEntry[]) => string | null
  /** 这份草稿在这一列此刻选中的那个值（两位补零）；该段还空着时为 null。 */
  selectedIn: (draft: TimeDraft, unit: TimeColumnUnit) => string | null
  /**
   * 一列的 roving 锚点：焦点在本列（focusedHere）就跟焦点走，否则停在本列选中的那一格。
   * 两条都拿这一列此刻可选的值核对过：锚点指向被 min/max 裁掉的值会让这一列没有 Tab 位，指向不可选的格也不该占着 Tab 位。
   *
   * 都没有就是没有锚点（指针打开且这一段还空着）：不预落到首格，
   * 展开那一刻不能有格子看着像被选中，Tab 位与落焦此时归列容器（见各组件的 getColumnProps）。
   */
  columnAnchor: (options: readonly string[], focusedHere: boolean, selected: string | null) => string | null
  /**
   * 一格可不可选：整个控件禁用时全列都不可选；不在这一列可选值里的不可选；
   * 离散的不可选值由作者的钩子判，与界外同等对待——时格换算成 24 小时制，连同这份草稿已选的时分（区间再带端号）交给它。
   */
  itemDisabled: (options: readonly string[], item: { unit: TimeColumnUnit, value: string }, draft: TimeDraft, index?: 0 | 1) => boolean
  /** 这份草稿里某一段应显示的文字（空段是占位串）。 */
  segmentText: (draft: TimeDraft, segment: TimeSegmentType) => string
  /**
   * 格子上的文字。数字列写的就是显示串本身；上下午列的值是 '00' / '01'，
   * 与这一段在 aria-valuenow 上报的数同一个域，要落到「上午 / 下午」得按 locale 现译。
   */
  itemText: (item: { unit: TimeColumnUnit, value: string }) => string
  setOpen: (next: boolean) => void
  setValue: (next: string[]) => void
  clear: () => void
  /** 点标题聚焦键盘入口：段是 span 而非原生控件，<label for> 无处可写，只能在这里接管。 */
  labelClick: (event: MouseEvent) => void
  /** 点输入行就展开，再点一下收起。 */
  controlClick: (event: MouseEvent, options: TimeControlClickOptions) => void
  /** 段上的键盘：展开 / 收起、段间移动、加减、清段、上下午与数字直输。 */
  segmentKeyDown: (event: KeyboardEvent, segment: TimeSegmentType, actions: TimeSegmentKeyActions) => void
  /** 触发钮的激活：键盘来的这一下要落焦到首格，指针来的不落。 */
  triggerClick: (event: MouseEvent) => void
  /** 指针按下即撤掉键盘标记。 */
  triggerPointerDown: (event: PointerEvent) => void
  /** 触发钮上的按键：上下键直接展开，Enter / Space 只记下入口是键盘。 */
  triggerKeyDown: (event: KeyboardEvent) => void
  /** 把焦点送回键盘入口：首段，多选时是触发钮。清空钮点完要用它。 */
  focusEntry: (from: HTMLElement) => void
  /** 时间列上的键盘分派：上下键与 Home/End 在列内走、左右键换列、确认键认焦点格。 */
  columnsKeyDown: (event: KeyboardEvent, options: TimeColumnsKeyOptions) => void
  /** 快捷选项列自己的键盘：列内上下走、到头回绕，确认键写值。 */
  presetGroupKeyDown: (event: KeyboardEvent, options: TimePresetGroupKeyOptions) => void
}

// 这次激活来自 Enter / Space 的触发器：原生按钮把这两个键翻成一次 click，
// 那次 click 与指针点出来的长得一样，只能靠「按下时记一笔、激活时取走」把两条入口分开。
// 指针按下会把标记撤掉，键按下后没等来激活（按住空格再 Tab 走开）也不会留给下一次点击
const keyActivated = new WeakSet<Element>()

/** 草稿里有没有哪一段填过。 */
export function timeDraftDirty(draft: TimeDraft): boolean {
  return draft.hour != null || draft.minute != null || draft.second != null || draft.dayPeriod != null
}

/** 按下不夺焦：主键按下时拦掉浏览器默认的聚焦，焦点留在原处（标签的删除钮、清空钮），点完不跳走。 */
export function keepFocus(event: PointerEvent): void {
  // 只拦主键（左键）按下
  if (event.button === 0)
    event.preventDefault()
}

/**
 * 时间选择器（TimePicker、TimeRangePicker）共用的连接层骨架：每次渲染调用一次。
 * 算出开合、粒度、小时制、禁用 / 只读等展示事实，
 * 并提供分段输入、触发钮、时间列与快捷项的键盘 / 点击处理，返回 TimePickerFrame。
 */
export function createTimePickerFrame<S extends TimePickerFrameSchema>(service: Service<S>, options: TimePickerFrameOptions): TimePickerFrame {
  const { state, context, prop, send } = service
  const { parts, segmentQuery, presetQuery, triggerEntry } = options
  const open = state.get() === 'open'

  const locale = prop('locale')
  const hourCycle = resolveHourCycle(prop('hourCycle'), locale)
  const granularity = prop('granularity') ?? TIME_FIELD_GRANULARITY
  const timeStep = resolveTimeStep(prop('timeStep'))
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const editable = !disabled && !readOnly
  const clearable = prop('clearable') !== false
  const segments = timeSegments(granularity, hourCycle)
  // 从未写过的 cell 读出来是 undefined，对外一律归一成 null
  const focusedItem = context.get('focusedItem') ?? null

  // ── 分段输入：集合在事件那一刻现查，收起的段（granularity/hourCycle 关掉的）不参与移动 ──

  const liveSegments = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts[options.segmentScope].selector), segmentQuery)
      .filter(el => !el.hasAttribute('hidden'))

  /** 段间移动，不回绕也不跳过任何一段；禁用是整份控件的事。 */
  const moveSegment = (from: HTMLElement, current: TimeSegmentType, intent: NavIntent): void => {
    focusSafely(navigateItems(liveSegments(from), current, intent, { loop: false, focusDisabled: true }))
  }

  /**
   * 把焦点送到键盘入口：首段（从组件内任一节点往上找到 root，再往下取第一段；区间即起点那组的首段）；
   * 单值多选时段位不出现，入口是触发钮。
   */
  const focusEntry = (from: HTMLElement): void => {
    const root = from.closest<HTMLElement>(parts.root.selector)
    // 入口是触发钮时落到触发钮，否则落到首个没被收起的段
    if (triggerEntry) {
      focusSafely(root?.querySelector<HTMLElement>(parts.trigger.selector))
      return
    }
    focusSafely(queryItems(root, segmentQuery).find(el => !el.hasAttribute('hidden')))
  }

  /** 快捷选项列里的全部条目，文档序。事件那一刻现查，不缓存节点数组。 */
  const presetItemsIn = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts['preset-group'].selector), presetQuery)

  return {
    open,
    locale,
    hourCycle,
    granularity,
    timeStep,
    disabled,
    readOnly,
    invalid,
    required,
    editable,
    clearable,
    variant: prop('variant') ?? 'outline',
    segments,
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),

    segmentAnchorOf: focused => (focused != null && segments.includes(focused) ? focused : segments[0]!),

    // 把输入归一成按当前粒度格式化的时间串；解析不了或格式化后为空则返回 null
    normalizeTime: (raw) => {
      const time = parseTimeValue(raw)
      // 解析不了：没有时间
      if (!time)
        return null
      const text = formatTimeValue(draftFromTime(time), granularity)
      return text === '' ? null : text
    },

    presetAnchorOf: presets => presets.find(preset => preset.selected && !preset.disabled)?.value
      ?? presets.find(preset => !preset.disabled)?.value
      ?? presets[0]?.value
      ?? null,

    selectedIn: (draft, unit) => {
      const current = segmentNumber(draft, unit, hourCycle)
      return current == null ? null : timeItemValue(current)
    },

    // 这一列的 Tab 落点：焦点就在这一列里取焦点项，否则取选中项，都不在这一列的选项里则为 null
    columnAnchor: (columnOptions, focusedHere, selected) => {
      // 焦点就在这一列里的某一项：取它
      if (focusedHere && focusedItem != null && columnOptions.includes(focusedItem))
        return focusedItem
      return selected != null && columnOptions.includes(selected) ? selected : null
    },

    itemDisabled: (columnOptions, { unit, value }, draft, index) =>
      disabled || !columnOptions.includes(value)
      || isTimeItemUnavailable(prop('isTimeUnavailable'), { unit, value, hourCycle, draft, index }),

    segmentText: (draft, segment) => timeSegmentText(draft, segment, { hourCycle, locale }),

    itemText: ({ unit, value }) =>
      unit === 'dayPeriod'
        ? dayPeriodLabel(Number(value) >= 1 ? 'pm' : 'am', locale)
        : value,

    // 命令式开合：与当前状态相同就不重复发事件
    setOpen: (next) => {
      // 与当前状态相同：不重复发事件
      if (next !== open)
        send((next ? { type: 'OPEN' } : { type: 'CLOSE' }) as S['event'])
    },
    setValue: next => send({ type: 'VALUE.SET', value: next } as S['event']),
    // 命令式清空：clearable 为 false 时拦下
    clear: () => {
      // clearable 为 false：不清
      if (clearable)
        send({ type: 'VALUE.CLEAR' } as S['event'])
    },

    // 点标签：把焦点送到键盘入口
    labelClick: (event) => {
      // 禁用：不响应
      if (disabled)
        return
      focusEntry(event.currentTarget as HTMLElement)
    },

    // 时间这种东西多数人是来挑的，不该逼着先去点那个小箭头。
    // 触发钮仍是可选部件，留着给键盘与读屏用户一个明写的入口（它才带 aria-haspopup / aria-expanded）
    controlClick: (event, { src, skip }) => {
      // 禁用：不响应
      if (disabled)
        return
      // 触发钮与清空钮各有自己的处理器，落在它们身上的这一下不归这里
      const el = event.target as Element | null
      if (el?.closest(parts.trigger.selector) || el?.closest(parts['clear-trigger'].selector) || (skip != null && el?.closest(skip)))
        return
      // 再点一下收起：点开与收起对称，不然浮层展开后指针那条路就没有出口了
      // （段位敲出来的值不触发"选完即收"，触发钮又是可选部件）
      if (open) {
        send({ type: 'CLOSE', src: 'close-trigger' } as S['event'])
        return
      }
      send({ type: 'OPEN', src } as S['event'])
    },

    // 段位键盘：Alt + ↓ 展开，Enter 收起，水平键与 Home / End 换段，上下键加减，Backspace / Delete 清段，
    // a / p 直选上下午，数字直填（填满跳下一段）
    segmentKeyDown: (event, segment, actions) => {
      // 禁用：不响应
      if (disabled)
        return
      // 触发钮是可选部件，键盘那条入口不能只挂在它身上：Alt+ArrowDown 是下拉类控件
      // 通用的展开键，段上原本就不认它（下面那条 altKey 早退会直接丢掉）
      if (event.altKey && event.key === 'ArrowDown' && !open) {
        event.preventDefault()
        send({ type: 'OPEN', focus: 'selected', src: 'trigger' } as S['event'])
        return
      }
      // Enter 收起:段位里敲出来的值不触发"选完即收"(那时人还在打字),
      // 于是得给一个"我填完了"的手势。触发钮是可选部件,不能指望人去点那个箭头
      if (open && !event.altKey && event.key === 'Enter') {
        event.preventDefault()
        send({ type: 'CLOSE', src: 'close-trigger' } as S['event'])
        return
      }
      if (hasCommandModifier(event))
        return
      const el = event.currentTarget as HTMLElement
      const key = event.key

      // 段间移动只认水平轴与 Home/End，上下键归加减
      const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(event.currentTarget as Element) })
      if (intent) {
        // 左右键在可聚焦元素上可能滚动页面，必须拦下
        event.preventDefault()
        moveSegment(el, segment, intent)
        return
      }

      if (key === 'ArrowUp' || key === 'ArrowDown') {
        // 改不动的时候不拦，上下键还要留给页面滚动
        if (!editable)
          return
        event.preventDefault()
        actions.step(key === 'ArrowUp' ? 1 : -1)
        return
      }

      // 清段键：可编辑才清
      if (key === 'Backspace' || key === 'Delete') {
        // 不可编辑：不动
        if (!editable)
          return
        event.preventDefault()
        actions.clear()
        return
      }

      if (segment === 'dayPeriod') {
        // 上下午段收 a/p 直接指定，与上下键的翻面并行
        const period = key === 'a' || key === 'A' ? 'am' : key === 'p' || key === 'P' ? 'pm' : null
        // 不是 a / p，或不可编辑：忽略
        if (!period || !editable)
          return
        event.preventDefault()
        actions.period(period)
        return
      }

      // 数字键：可编辑才写入
      if (key.length === 1 && key >= '0' && key <= '9') {
        // 不可编辑：不动
        if (!editable)
          return
        event.preventDefault()
        // 这一段还吃不吃得下第二位，与机器里跑的是同一个纯函数、同一份入参
        const result = appendSegmentDigit(
          context.get('typeBuffer'),
          key,
          segmentRange(segment, hourCycle),
        )
        actions.digit(key)
        // 填满即跳下一段
        if (result.done)
          moveSegment(el, segment, 'next')
      }
    },

    // 触发钮点击：切换开合；键盘激活的那一路展开后落到首格
    triggerClick: (event) => {
      // 原生 disabled 的按钮不派 click，但程序化派发的 click 照样送得到，故这里再守一次
      if (disabled)
        return
      // 键盘激活的这一路要有可见落点；指针点开一路不补，展开那一刻不能有格子看着像被选中
      const byKey = keyActivated.delete(event.currentTarget as Element)
      send({ type: 'TOGGLE', focus: byKey ? 'first' : undefined, src: 'trigger' } as S['event'])
    },

    // 这一次激活是指针的，之前那次按键没等来激活也就此作废
    triggerPointerDown: (event) => {
      keyActivated.delete(event.currentTarget as Element)
    },

    // 触发钮键盘：上下键直接展开并按方向落点；Enter / 空格只记下入口是键盘
    triggerKeyDown: (event) => {
      // 已展开或禁用：不处理
      if (open || disabled)
        return
      // 上下键直接展开，落点跟着方向走：下键落首格、上键落末格
      const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
      // 命中上 / 下键：展开
      if (intent) {
        event.preventDefault()
        send({ type: 'OPEN', focus: intent === 'prev' ? 'last' : 'first', src: 'trigger' } as S['event'])
        return
      }
      // Enter / Space 不在这里接，按钮默认激活会再合成一次 click，两处都收会一开一关；
      // 这里只记下入口是键盘，那次 click 才认得出自己不是指针点的
      if (event.key === 'Enter' || event.key === ' ')
        keyActivated.add(event.currentTarget as Element)
    },

    focusEntry,

    // 时间列区域的键盘：上下键与 Home / End 在列内走，左右键换列，Enter / 空格提交当前格
    columnsKeyDown: (event, { moveWithin, moveAcross, commit }) => {
      const content = event.currentTarget as HTMLElement
      // 上下键与 Home/End 在列内走
      const within = navIntentFromKey(event, { axis: 'vertical' })
      // 命中纵向导航键：在列内移动
      if (within) {
        event.preventDefault()
        moveWithin(content, within)
        return
      }
      // 左右键换列
      const across = navIntentFromKey(event, { axis: 'horizontal', home: false, dir: readDirection(event.currentTarget as Element) })
      // 命中左右键：换列
      if (across) {
        event.preventDefault()
        moveAcross(content, across)
        return
      }
      // 确认键：提交当前焦点所在的格
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        commit(content)
      }
    },

    // 快捷选项列的键盘：上下键与 Home / End 在列内走（回绕，禁用的也停得上去），Enter / 空格选中当前这一条
    presetGroupKeyDown: (event, { onPick }) => {
      // 禁用，或带了修饰键：不处理
      if (disabled || hasCommandModifier(event))
        return
      const items = presetItemsIn(event.currentTarget as HTMLElement)
      const current = (event.target as HTMLElement | null)?.closest<HTMLElement>(parts.preset.selector) ?? null

      // 上下键与 Home/End 在列内走，到头回绕——一列就是一圈选项；禁用的也停得上去，只是按下不写
      const within = navIntentFromKey(event, { axis: 'vertical' })
      // 命中纵向导航键：移动焦点
      if (within) {
        event.preventDefault()
        focusSafely(navigateItems(items, current ? itemValue(current) : null, within, { loop: true, focusDisabled: true }))
        return
      }

      if (event.key === 'Enter' || event.key === ' ') {
        // 焦点还在列上（这一列是空的）时没有可落的条目
        if (!current)
          return
        event.preventDefault()
        onPick(itemValue(current) ?? '')
      }
    },
  }
}
