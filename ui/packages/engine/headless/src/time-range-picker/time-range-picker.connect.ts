/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 time range picker 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { TimeDraft, TimeSegmentType } from '../time-field'
import type { TimePickerColumn, TimePickerColumnUnit } from '../time-picker'
import type {
  TimeRangePickerApi,
  TimeRangePickerColumnGroup,
  TimeRangePickerEndIndex,
  TimeRangePickerPresetState,
  TimeRangePickerPressedKey,
  TimeRangePickerSchema,
} from './time-range-picker.types'
import { createPressTracker, dataAttr, focusItem, focusSafely, isItemDisabled, ITEM_VALUE_ATTR, itemValue, navigateItems, navIntentFromKey, queryItems, readDirection } from '@xihan-ui/core'
import { TIME_RANGE_PICKER_EN_US } from '../locale/en-US'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { isTimeItemUnavailable, resolveTimeStep, timeColumns, timeDraftPeriod, timeItemValue } from '../shared/time/time-constraint'
import { resolveTranslations } from '../shared/translations'
import {
  appendSegmentDigit,
  dayPeriodLabel,
  draftFromTime,
  formatTimeValue,
  isTimeOutOfRange,
  parseTimeValue,
  resolveHourCycle,
  resolveTimeDraft,
  segmentNumber,
  segmentRange,
  TIME_FIELD_GRANULARITY,
  timeSegments,
  timeSegmentText,
} from '../time-field'
import {
  findTimeRangePickerColumn,
  timeRangePickerAnatomy,
  timeRangePickerColumnQuery,
  timeRangePickerItemQuery,
  timeRangePickerPresetQuery,
  timeRangePickerSegmentQuery,
} from './time-range-picker.anatomy'
import {
  TIME_RANGE_PICKER_DEFAULT_PLACEMENT,
  timeRangePickerColumnsAt,
  timeRangePickerEndAt,
  trimTimeRangeHoles,
} from './time-range-picker.machine'
import { timeRangePickerPresetTimes } from './time-range-picker.presets'

const parts = timeRangePickerAnatomy.build()

// 这次激活来自 Enter / Space 的触发器：原生按钮把这两个键翻成一次 click，
// 那次 click 与指针点出来的长得一样，只能靠「按下时记一笔、激活时取走」把两条入口分开。
// 指针按下会把标记撤掉，键按下后没等来激活（按住空格再 Tab 走开）也不会留给下一次点击
const keyActivated = new WeakSet<Element>()

/** 两端的读屏名字。 */
function endLabel(index: TimeRangePickerEndIndex, translations: Pick<typeof TIME_RANGE_PICKER_EN_US, 'startTime' | 'endTime'>): string {
  return index === 0 ? translations.startTime : translations.endTime
}

function draftDirty(draft: TimeDraft): boolean {
  return draft.hour != null || draft.minute != null || draft.second != null || draft.dayPeriod != null
}

export function connectTimeRangePicker<T extends PropTypes>(
  service: Service<TimeRangePickerSchema>,
  normalize: NormalizeProps<T>,
): TimeRangePickerApi<T> {
  const { state, context, prop, send, scope } = service
  const open = state.get() === 'open'
  const stateAttr = open ? 'open' : 'closed'
  // 两组段位容器各占一个 id：同一份 id 出现两次会被判成重复 id
  const ids = scope.ids('time-range-picker', 'label', 'control', 'trigger', 'content', 'segment-group', 'segment-group-end')

  const locale = prop('locale')
  // 段、列与两端的读屏名字缺省取 en-US 语言包，不走 Intl.DisplayNames：
  // 后者依赖运行环境的默认 locale 与 ICU 数据完整度，同一份代码会产出不同 DOM。
  const translations = resolveTranslations(TIME_RANGE_PICKER_EN_US, prop('translations'))
  const hourCycle = resolveHourCycle(prop('hourCycle'), locale)
  const granularity = prop('granularity') ?? TIME_FIELD_GRANULARITY
  const timeStep = resolveTimeStep(prop('timeStep'))
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  // 只读与禁用在"能不能改"上是一回事，在"能不能聚焦"上不是；后者见 tabindex
  const editable = !disabled && !readOnly

  const rawValue = context.get('value')
  const value = trimTimeRangeHoles(rawValue)
  const ends: readonly [string, string] = [timeRangePickerEndAt(rawValue, 0), timeRangePickerEndAt(rawValue, 1)]
  const storedDrafts = context.get('drafts')
  const drafts: readonly [TimeDraft, TimeDraft] = [
    resolveTimeDraft(ends[0], storedDrafts[0]),
    resolveTimeDraft(ends[1], storedDrafts[1]),
  ]
  const segments = timeSegments(granularity, hourCycle)
  const empty = ends[0] === '' && ends[1] === ''
  const outOfRangeAt = (index: TimeRangePickerEndIndex): boolean =>
    ends[index] !== '' && isTimeOutOfRange(ends[index], prop('min'), prop('max'))
  const outOfRange = outOfRangeAt(0) || outOfRangeAt(1)
  // 两端都填了却终点早于起点：两组段位各写各的，顺序只能在这里把关
  const reversed = ends[0] !== '' && ends[1] !== '' && ends[1] < ends[0]
  // 越界、颠倒与显式 invalid 在读屏那里是同一件事：这份输入现在不合法
  const flagged = invalid || outOfRange || reversed
  // 值还凑不成一个时间时也可能已经填了几段，清空按钮此时就能按
  const dirty = !empty || draftDirty(drafts[0]) || draftDirty(drafts[1])
  // 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下
  const clearable = prop('clearable') !== false
  const canClear = clearable && editable && dirty

  // 按压通道：四类可按部件各自合成一份跟踪器，真源是机器 context 里「正被按住的那一个」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 逐条禁用（越界 / 作者禁用的快捷选项与格、清不了的清空钮）随 PRESS.START 带给机器的守卫
  const pressed = context.get('pressed')
  const press = (key: TimeRangePickerPressedKey, disabled = false): PressHandlers & { 'data-pressed': '' | undefined } => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === key,
      onChange: down => send(down ? { type: 'PRESS.START', key, disabled } : { type: 'PRESS.END', key }),
    })
    return {
      'data-pressed': dataAttr(pressed === key),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    }
  }

  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? TIME_RANGE_PICKER_DEFAULT_PLACEMENT

  const focusedSegment = context.get('focusedSegment') ?? null
  // 从未写过的 cell 读出来是 undefined，对外一律归一成 null
  const focusedColumn = context.get('focusedColumn') ?? null
  const focusedItem = context.get('focusedItem') ?? null

  /**
   * 段间 roving tabindex 的锚点：每组各有一个。焦点在本组就跟焦点走，否则落在本组第一段。
   * 判据先过一遍这一段此刻还在不在：granularity 或 hourCycle 变小时它可能已被收起。
   */
  const segmentAnchorAt = (index: TimeRangePickerEndIndex): TimeSegmentType =>
    focusedSegment?.index === index && segments.includes(focusedSegment.segment)
      ? focusedSegment.segment
      : segments[0]!

  // 渲染列只随精度、小时制与步进改变，不能随着另一端的区间边界删减 DOM，
  // 否则填写过程中列高、滚动位置和焦点节点都会跳。可选性另由 availableColumnGroups 判定。
  // 时的步进按真实小时取，12 小时制下这一端落在上午还是下午决定时列排哪几个显示值
  const stableColumns = (index: TimeRangePickerEndIndex): TimePickerColumn[] =>
    timeColumns({ granularity, hourCycle, timeStep, dayPeriod: timeDraftPeriod(drafts[index]) })
  const columnGroups: readonly [TimeRangePickerColumnGroup, TimeRangePickerColumnGroup] = [
    { index: 0, columns: stableColumns(0) },
    { index: 1, columns: stableColumns(1) },
  ]
  const availableColumnGroups: readonly [TimeRangePickerColumnGroup, TimeRangePickerColumnGroup] = [
    { index: 0, columns: timeRangePickerColumnsAt({ prop, context }, 0) },
    { index: 1, columns: timeRangePickerColumnsAt({ prop, context }, 1) },
  ]

  const availableOptionsOf = (index: TimeRangePickerEndIndex, unit: TimePickerColumnUnit): readonly string[] =>
    availableColumnGroups[index].columns.find(column => column.unit === unit)?.options ?? []

  /** 这一端这一列此刻选中的那个值（两位补零）；该段还空着时为 null。 */
  const selectedIn = (index: TimeRangePickerEndIndex, unit: TimePickerColumnUnit): string | null => {
    const current = segmentNumber(drafts[index], unit, hourCycle)
    return current == null ? null : timeItemValue(current)
  }

  /**
   * 每列各自的 roving 锚点：焦点在本列就跟焦点走，否则停在本列选中的那一格。
   * 两条都拿可选值集合核对过，锚点指向禁用值时不会让它占据 Tab 位。
   *
   * 都没有就是没有锚点（指针打开且这一段还空着）：不预落到首格，
   * 展开那一刻不能有格子看着像被选中，Tab 位与落焦此时归列容器（见 getColumnProps）。
   */
  const anchorOf = (index: TimeRangePickerEndIndex, unit: TimePickerColumnUnit): string | null => {
    const options = availableOptionsOf(index, unit)
    if (focusedColumn?.index === index && focusedColumn.unit === unit && focusedItem != null && options.includes(focusedItem))
      return focusedItem
    const selected = selectedIn(index, unit)
    return selected != null && options.includes(selected) ? selected : null
  }

  // —— 快捷选项：一条选项就是一次两端整份写值，写完收起 ——
  /**
   * 作者写的时刻归一成组件自己的值形状（'9:00' → '09:00'，多出的秒按精度截掉）；解析不了的为 null。
   */
  const normalizeTime = (raw: string): string | null => {
    const time = parseTimeValue(raw)
    if (!time)
      return null
    const text = formatTimeValue(draftFromTime(time), granularity)
    return text === '' ? null : text
  }
  // 步进只裁列表里排哪些格，不限制值本身（段位里照样能敲出 14:37），快捷选项因此不看它
  const presets: readonly TimeRangePickerPresetState[] = (prop('presets') ?? []).map((preset) => {
    const raw = timeRangePickerPresetTimes(preset.value)
    const start = raw ? normalizeTime(raw[0]) : null
    const end = raw ? normalizeTime(raw[1]) : null
    const times: readonly [string, string] | null = start != null && end != null ? [start, end] : null
    // 不是恰好两端、解析不了、任一端落在 min/max 之外或终点早于起点的，按下不写值
    const presetDisabled = !!preset.disabled || times == null
      || isTimeOutOfRange(times[0], prop('min'), prop('max'))
      || isTimeOutOfRange(times[1], prop('min'), prop('max'))
      || times[1] < times[0]
    const selected = times != null && times[0] === ends[0] && times[1] === ends[1]
    return { ...preset, times, disabled: presetDisabled, selected }
  })

  /**
   * 这一列此刻的 Tab 落点：命中且按得下的那一条，没命中就落头一条按得下的。
   * 不另立「聚焦到哪一条」的状态——落点由当前值推得出来，焦点本身交给 DOM。
   */
  const presetAnchor = presets.find(preset => preset.selected && !preset.disabled)?.value
    ?? presets.find(preset => !preset.disabled)?.value
    ?? presets[0]?.value
    ?? null

  /** 快捷选项列里的全部条目，文档序。事件那一刻现查，不缓存节点数组。 */
  const presetItemsIn = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts['preset-group'].selector), timeRangePickerPresetQuery)

  const pickPreset = (next: string): void => {
    const preset = presets.find(p => p.value === next)
    if (!editable || !preset || preset.disabled || preset.times == null)
      return
    send({ type: 'VALUE.SET', value: [...preset.times], src: 'preset' })
  }

  const itemSelected = ({ index, unit, value: option }: { index: TimeRangePickerEndIndex, unit: TimePickerColumnUnit, value: string }): boolean =>
    selectedIn(index, unit) === option

  // 落在 min/max 之外或被另一端顶住的值仍留在稳定列中，但标为不可选；
  // 整个控件禁用时全列都不可选，离散的不可选值由作者钩子判定：时格换算成 24 小时制，
  // 连同这一端已选的时分与端号交给它
  const itemDisabled = ({ index, unit, value: option }: { index: TimeRangePickerEndIndex, unit: TimePickerColumnUnit, value: string }): boolean =>
    disabled || !availableOptionsOf(index, unit).includes(option)
    || isTimeItemUnavailable(prop('isTimeUnavailable'), { unit, value: option, hourCycle, draft: drafts[index], index })

  const segmentTextOf = (index: TimeRangePickerEndIndex, segment: TimeSegmentType): string =>
    timeSegmentText(drafts[index], segment, { hourCycle, locale })

  /**
   * 格子上的文字。数字列写的就是显示串本身；上下午列的值是 '00' / '01'，
   * 与这一段在 aria-valuenow 上报的数同一个域，要落到「上午 / 下午」得按 locale 现译。
   */
  const itemTextOf = ({ unit, value: option }: { unit: TimePickerColumnUnit, value: string }): string =>
    unit === 'dayPeriod'
      ? dayPeriodLabel(Number(option) >= 1 ? 'pm' : 'am', locale)
      : option

  // ── 分段输入：集合在事件那一刻现查，收起的段（granularity/hourCycle 关掉的）不参与移动 ──

  /** 本组内的活段：容器取所在的 segment-group，方向键因此不跨组。 */
  const liveSegments = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts['segment-group'].selector), timeRangePickerSegmentQuery)
      .filter(el => !el.hasAttribute('hidden'))

  /** 段间移动，不回绕也不跳过任何一段；禁用是整份控件的事。 */
  const moveSegment = (from: HTMLElement, current: TimeSegmentType, intent: NavIntent): void => {
    focusSafely(navigateItems(liveSegments(from), current, intent, { loop: false, focusDisabled: true }))
  }

  /** 把焦点送到起点那组的首段：从组件内任一节点往上找到 root，再往下取第一段。 */
  const focusFirstSegment = (from: HTMLElement): void => {
    const root = from.closest<HTMLElement>(parts.root.selector)
    focusSafely(queryItems(root, timeRangePickerSegmentQuery).find(el => !el.hasAttribute('hidden')))
  }

  // ── 浮层：列内上下走、列间左右换（跨组也换），集合同样只在事件那一刻现查 ──

  const itemsIn = (column: HTMLElement | null): HTMLElement[] =>
    queryItems(column, timeRangePickerItemQuery)

  /** 某一列节点属于哪一端：读它所在列组自报的 data-value。 */
  const indexOfColumn = (column: HTMLElement): TimeRangePickerEndIndex =>
    itemValue(column.parentElement?.closest<HTMLElement>(parts['column-group'].selector) ?? null) === '1' ? 1 : 0

  /** 列内移动，走到尽头回绕；界外格自报 aria-disabled，导航自动跳过。 */
  const moveInColumn = (content: HTMLElement, intent: NavIntent): void => {
    const column = focusedColumn ?? (columnGroups[0].columns[0] ? { index: 0 as const, unit: columnGroups[0].columns[0].unit } : null)
    if (column == null)
      return
    const list = itemsIn(findTimeRangePickerColumn(content, column.index, column.unit))
    focusItem(navigateItems(list, anchorOf(column.index, column.unit), intent, { loop: true }))
  }

  /** 列间移动，跨组连着走。不回绕；落到目标列的锚点上（没有锚点就落到首个可停留的格）。 */
  const moveColumn = (content: HTMLElement, intent: NavIntent): void => {
    const live = queryItems(content, timeRangePickerColumnQuery).filter(el => !el.hasAttribute('hidden'))
    const current = focusedColumn ? findTimeRangePickerColumn(content, focusedColumn.index, focusedColumn.unit) : null
    const from = current ? live.indexOf(current) : -1
    const target = intent === 'first'
      ? live[0]
      : intent === 'last'
        ? live[live.length - 1]
        : live[from + (intent === 'next' ? 1 : -1)]
    const unit = itemValue(target ?? null) as TimePickerColumnUnit | null
    if (!target || unit == null)
      return
    const index = indexOfColumn(target)
    const list = itemsIn(target)
    const anchor = anchorOf(index, unit)
    focusItem(list.find(el => itemValue(el) === anchor) ?? navigateItems(list, null, 'first'))
  }

  /** 确认键：认焦点当下所在的那一格，自报禁用的不认。 */
  const commitFocused = (content: HTMLElement): void => {
    if (focusedColumn == null || focusedItem == null)
      return
    const el = itemsIn(findTimeRangePickerColumn(content, focusedColumn.index, focusedColumn.unit))
      .find(option => itemValue(option) === focusedItem)
    if (!el || isItemDisabled(el))
      return
    send({ type: 'ITEM.SELECT', index: focusedColumn.index, unit: focusedColumn.unit, value: focusedItem })
  }

  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  return {
    open,
    // 挂卸只管 content 里的面板：positioner 与 content 节点常驻，触发钮的 aria-controls 始终指得到它
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    value,
    start: ends[0] || null,
    end: ends[1] || null,
    empty,
    outOfRange,
    reversed,
    disabled,
    readOnly,
    invalid: flagged,
    hourCycle,
    granularity,
    timeStep,
    segments,
    focusedSegment,
    columnGroups,
    focusedColumn,
    focusedItem,
    presets,
    canClear,
    clearable,
    translations,
    getSegmentText: ({ index, segment }) => segmentTextOf(index, segment),
    getItemText: itemTextOf,
    isItemSelected: itemSelected,
    isItemDisabled: itemDisabled,
    setOpen: (next) => {
      if (next !== open)
        send(next ? { type: 'OPEN' } : { type: 'CLOSE' })
    },
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    clear: () => {
      if (clearable)
        send({ type: 'VALUE.CLEAR' })
    },

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 三个视觉轴打在根与 positioner 上，输入行与浮层里的部件各从就近的那一处继承皮肤声明的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
      'data-empty': dataAttr(empty),
      'data-out-of-range': dataAttr(outOfRange),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
      // 段是 span 而非原生控件，<label for> 无处可写，点标题聚焦第一段只能在这里接管
      'onClick': (event: MouseEvent) => {
        if (disabled)
          return
        focusFirstSegment(event.currentTarget as HTMLElement)
      },
    }),

    // 输入行整体：定位锚点取它，浮层因此与整个输入框对齐而不是只贴着某一组段位
    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'id': ids.control,
      // 两组段位合起来才是一个控件，靠 group 兜住，名字由 label 提供；两组各自再报「开始 / 结束」
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // group 只支持全局属性，只读与必填不在其列，那两位由各段自己报
      'aria-disabled': disabled ? 'true' : 'false',
      'aria-invalid': flagged ? 'true' : 'false',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
      'data-empty': dataAttr(empty),
      // 点输入行就展开：时间这种东西多数人是来挑的，不该逼着先去点那个小箭头。
      // 触发钮仍是可选部件，留着给键盘与读屏用户一个明写的入口（它才带 aria-haspopup / aria-expanded）
      'onClick': (event: MouseEvent) => {
        if (disabled)
          return
        // 触发钮与清空钮各有自己的处理器，落在它们身上的这一下不归这里
        const el = event.target as Element | null
        if (el?.closest(parts.trigger.selector) || el?.closest(parts['clear-trigger'].selector))
          return
        // 再点一下收起：点开与收起对称，不然浮层展开后指针那条路就没有出口了
        // （段位敲出来的值不触发"选完即收"，触发钮又是可选部件）
        if (open) {
          send({ type: 'CLOSE', src: 'close-trigger' })
          return
        }
        // src=control：这一下的用意是编辑段位，焦点得留在段上，不搬进浮层
        send({ type: 'OPEN', src: 'control' })
      },
    }),

    // 一端的段位与作者写在段间的分隔符都挂在这一层；两组各自报名字，否则读屏念出来的是同一个。
    // 它同时是本组段间移动的查询边界：方向键不跨组
    getSegmentGroupProps: ({ index }) => {
      const endOutOfRange = outOfRangeAt(index)
      const placeholder = index === 1 ? prop('endPlaceholder') : prop('startPlaceholder')
      const placeholderText = placeholder != null && placeholder !== '' ? placeholder : undefined
      // 这一端一段都没填：没有值，草稿里也没有哪一段填过
      const untouched = ends[index] === '' && !draftDirty(drafts[index])
      return normalize.element({
        ...parts['segment-group'].attrs,
        'id': index === 1 ? ids['segment-group-end'] : ids['segment-group'],
        'data-index': String(index),
        // 整条占位：这一端一段都没填、焦点也不在这一端的段上时才露出，文字由皮肤以生成内容画出，段位与分隔符让位
        'data-placeholder-text': placeholderText,
        'data-placeholder-shown': dataAttr(placeholderText != null && untouched && focusedSegment?.index !== index),
        'role': 'group',
        'aria-label': endLabel(index, translations),
        'aria-disabled': disabled ? 'true' : 'false',
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(invalid || endOutOfRange || reversed),
        'data-empty': dataAttr(ends[index] === ''),
        'data-complete': dataAttr(ends[index] !== ''),
        'data-out-of-range': dataAttr(endOutOfRange),
      })
    },

    getSegmentProps: ({ index, segment }) => {
      // 这一段此刻参不参与显示；不参与的收起而不是卸载，granularity 改回去时要原地复现
      const active = segments.includes(segment)
      const range = segmentRange(segment, hourCycle)
      const num = segmentNumber(drafts[index], segment, hourCycle)
      const focused = focusedSegment?.index === index && focusedSegment.segment === segment
      return normalize.element({
        ...parts.segment.attrs,
        // 每一段都是一个可加减的数，用 spinbutton
        'role': 'spinbutton',
        // 导航与聚焦都以此为段的身份（事件那一刻现查 DOM 时按它定位）；哪一端由所在的 segment-group 定
        [ITEM_VALUE_ATTR]: segment,
        'aria-label': translations[segment],
        'aria-valuemin': range.min,
        'aria-valuemax': range.max,
        // 空段没有当前值，此时不写 aria-valuenow，写 0 会被念成零点
        'aria-valuenow': num ?? undefined,
        // 读屏念出的与眼睛看到的是同一串，空段念的是占位符
        'aria-valuetext': segmentTextOf(index, segment),
        'aria-disabled': disabled ? 'true' : 'false',
        'aria-readonly': readOnly ? 'true' : 'false',
        'aria-required': required ? 'true' : 'false',
        'aria-invalid': flagged ? 'true' : 'false',
        'data-placeholder': dataAttr(num == null),
        'data-focus': dataAttr(focused),
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(flagged),
        'hidden': !active || undefined,
        // 每组只占一个 Tab 位，段之间靠左右键走；禁用时连 -1 都不给，整份控件退出 Tab 序列
        'tabindex': disabled || !active ? undefined : (segmentAnchorAt(index) === segment ? 0 : -1),
        'onFocus': () => send({ type: 'SEGMENT.FOCUS', index, segment }),
        'onBlur': () => {
          // 判据是本段当下正持有焦点锚点：段间移动时旧段的 blur 先于新段的 focus 派发，
          // 无条件清会把刚记下的锚点抹掉
          const current = context.get('focusedSegment')
          if (current?.index === index && current.segment === segment)
            send({ type: 'SEGMENT.BLUR' })
        },
        'onKeyDown': (event: KeyboardEvent) => {
          if (disabled)
            return
          // 触发钮是可选部件，键盘那条入口不能只挂在它身上：Alt+ArrowDown 是下拉类控件
          // 通用的展开键，段上原本就不认它（下面那条 altKey 早退会直接丢掉）
          if (event.altKey && event.key === 'ArrowDown' && !open) {
            event.preventDefault()
            send({ type: 'OPEN', focus: 'selected', src: 'trigger' })
            return
          }
          // Enter 收起:段位里敲出来的值不触发"选完即收"(那时人还在打字),
          // 于是得给一个"我填完了"的手势。触发钮是可选部件,不能指望人去点那个箭头
          if (open && !event.altKey && event.key === 'Enter') {
            event.preventDefault()
            send({ type: 'CLOSE', src: 'close-trigger' })
            return
          }
          if (event.ctrlKey || event.metaKey || event.altKey)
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
            send({ type: 'SEGMENT.STEP', index, segment, delta: key === 'ArrowUp' ? 1 : -1 })
            return
          }

          if (key === 'Backspace' || key === 'Delete') {
            if (!editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.CLEAR', index, segment })
            return
          }

          if (segment === 'dayPeriod') {
            // 上下午段收 a/p 直接指定，与上下键的翻面并行
            const period = key === 'a' || key === 'A' ? 'am' : key === 'p' || key === 'P' ? 'pm' : null
            if (!period || !editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.PERIOD', index, period })
            return
          }

          if (key.length === 1 && key >= '0' && key <= '9') {
            if (!editable)
              return
            event.preventDefault()
            // 这一段还吃不吃得下第二位，与机器里跑的是同一个纯函数、同一份入参
            const result = appendSegmentDigit(
              context.get('typeBuffer'),
              key,
              segmentRange(segment, hourCycle),
            )
            send({ type: 'SEGMENT.DIGIT', index, segment, digit: key })
            // 填满即跳下一段
            if (result.done)
              moveSegment(el, segment, 'next')
          }
        },
      })
    },

    // 分隔符是纯视觉部件：读屏靠两组各自的名字分辨起止，不念这个字符
    getRangeSeparatorProps: () => normalize.element({
      ...parts['range-separator'].attrs,
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
    }),

    // 展开钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200；
    // 常驻在场，有值时由皮肤按「清空钮在场」收起；打开中与悬停同档、不另上底，方向由浮层承担
    getTriggerProps: () => {
      const triggerPress = press('trigger', disabled)
      return normalize.button({
        ...parts.trigger.attrs,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'id': ids.trigger,
        'type': 'button',
        // 单体控件用原生 disabled：禁用的控件不该有键盘入口；只读不禁用，浮层仍可展开查看
        'disabled': disabled || undefined,
        // 展开的是几列并排的选择面板而不是列表，故报 dialog
        'aria-haspopup': 'dialog',
        'aria-expanded': open ? 'true' : 'false',
        'aria-controls': ids.content,
        // 图标按钮自己没有文字，名字借标题；作者写了 aria-label 会盖过这条
        'aria-labelledby': prop('labelled') ? ids.label : undefined,
        'aria-label': prop('ariaLabel'),
        'data-state': stateAttr,
        'data-disabled': dataAttr(disabled),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressed === 'trigger'),
        'onKeyUp': triggerPress.onKeyUp,
        'onBlur': triggerPress.onBlur,
        'onPointerUp': triggerPress.onPointerUp,
        'onPointerCancel': triggerPress.onPointerCancel,
        // 原生 disabled 的按钮不派 click，但程序化派发的 click 照样送得到，故这里再守一次
        'onClick': (event: MouseEvent) => {
          if (disabled)
            return
          // 键盘激活的这一路要有可见落点；指针点开一路不补，展开那一刻不能有格子看着像被选中
          const byKey = keyActivated.delete(event.currentTarget as Element)
          send({ type: 'TOGGLE', focus: byKey ? 'first' : undefined, src: 'trigger' })
        },
        // 指针按下即撤掉键盘标记：这一次激活是指针的，之前那次按键没等来激活也就此作废；触屏按下照进按压通道
        'onPointerDown': (event: PointerEvent) => {
          keyActivated.delete(event.currentTarget as Element)
          triggerPress.onPointerDown(event)
        },
        'onKeyDown': (event: KeyboardEvent) => {
          // 按压通道先过：展开中按住触发钮收起浮层也该有回执
          triggerPress.onKeyDown(event)
          if (open || disabled)
            return
          // 上下键直接展开，落点跟着方向走：下键落首格、上键落末格
          const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
          if (intent) {
            event.preventDefault()
            send({ type: 'OPEN', focus: intent === 'prev' ? 'last' : 'first', src: 'trigger' })
            return
          }
          // Enter / Space 不在这里接，按钮默认激活会再合成一次 click，两处都收会一开一关；
          // 这里只记下入口是键盘，那次 click 才认得出自己不是指针点的
          if (event.key === 'Enter' || event.key === ' ')
            keyActivated.add(event.currentTarget as Element)
        },
      })
    },

    // 清空钮同走 field-inset ghost 档，按 has-value 显隐
    getClearTriggerProps: () => {
      const clearPress = press('clear', !canClear)
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'has-value',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-xh-action-has-value': dataAttr(canClear),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressed === 'clear'),
        'type': 'button',
        // 不占 Tab 位：键盘用户在段上按退格即可清；读屏仍能摸到它，名字走文案键
        'tabindex': -1,
        'aria-label': translations.clearTrigger,
        // 没值就整个收起，不是禁用：有值才出现，出现即可用
        'hidden': !canClear || undefined,
        // 不拦的话浏览器会把焦点挪到这个按钮上，清完焦点就落在一个隐身节点里；触屏按下仍要进按压通道
        'onPointerDown': (event: PointerEvent) => {
          if (event.button === 0)
            event.preventDefault()
          clearPress.onPointerDown(event)
        },
        'onPointerUp': clearPress.onPointerUp,
        'onPointerCancel': clearPress.onPointerCancel,
        'onKeyDown': clearPress.onKeyDown,
        'onKeyUp': clearPress.onKeyUp,
        'onBlur': clearPress.onBlur,
        'onClick': (event: MouseEvent) => {
          if (!canClear)
            return
          send({ type: 'VALUE.CLEAR' })
          // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
          prop('onClear')?.()
          // pointerdown 已拦掉默认聚焦，键盘/程序化激活这一路则要主动把焦点送回首段
          focusFirstSegment(event.currentTarget as HTMLElement)
        },
      })
    },

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // 只投宽度：高度由每一列自己限住并各自滚，整面板不再按可用高度收
        ...overlayAvailableSpaceVars('time-range-picker', position, null),
      },
    }),

    // 键盘全在 content 上收口，选项只管声明自己。
    // Escape 归消解层管，只有栈顶层响应。
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      // 浮层是非模态对话框，与 trigger 上的 aria-haspopup="dialog" 对上；
      // 里面两组各几列各自是 listbox。模态与否显式说，省略只是没说
      'role': 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 写 -1 而不是整个不给：某些浏览器会把可滚动区域自动塞进 Tab 序列
      'tabindex': -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      'onKeyDown': (event: KeyboardEvent) => {
        const content = event.currentTarget as HTMLElement

        // Tab 不在这里收口：焦点按 Tab 序列在两组列与快捷选项列之间走，
        // 走出浮层时由消解层的焦点外移判定收起，且不抢回焦点
        // 快捷选项列自己吃方向键与 Enter（它是另一套集合，不是时分秒那几列）。
        // 不早退的话上下键会跑去动时列、Enter 会把焦点格提交成另一个值
        if ((event.target as HTMLElement | null)?.closest(parts['preset-group'].selector))
          return
        // 上下键与 Home/End 在列内走
        const within = navIntentFromKey(event, { axis: 'vertical' })
        if (within) {
          event.preventDefault()
          moveInColumn(content, within)
          return
        }
        // 左右键换列，起点那组的末列再往右就进终点那组
        const across = navIntentFromKey(event, { axis: 'horizontal', home: false, dir: readDirection(event.currentTarget as Element) })
        if (across) {
          event.preventDefault()
          moveColumn(content, across)
          return
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          commitFocused(content)
        }
      },
    }),

    // 键盘挂在这一列自己身上：content 的处理器管的是时分秒那几列，两套集合不能共用一个处理器
    getPresetGroupProps: () => normalize.element({
      ...parts['preset-group'].attrs,
      'role': 'listbox',
      'aria-label': translations.presets,
      'aria-orientation': 'vertical',
      // 单选与否必须显式说，省略只是没说
      'aria-multiselectable': 'false',
      'aria-disabled': disabled ? 'true' : 'false',
      'hidden': presets.length === 0 || undefined,
      // 一条都没有时由列自己接住焦点——它是 role=listbox 且有名字
      'tabindex': presetAnchor == null ? 0 : -1,
      'onKeyDown': (event: KeyboardEvent) => {
        if (disabled || event.ctrlKey || event.metaKey || event.altKey)
          return
        const items = presetItemsIn(event.currentTarget as HTMLElement)
        const current = (event.target as HTMLElement | null)?.closest<HTMLElement>(parts.preset.selector) ?? null

        // 上下键与 Home/End 在列内走，到头回绕——一列就是一圈选项；禁用的也停得上去，只是按下不写
        const within = navIntentFromKey(event, { axis: 'vertical' })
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
          pickPreset(itemValue(current) ?? '')
        }
      },
    }),

    getPresetProps: ({ value: option }) => {
      const preset = presets.find(p => p.value === option)
      const presetDisabled = disabled || !!preset?.disabled
      // 快捷选项走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，选中只留行尾对号
      return normalize.element({
        ...parts.preset.attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 导航与选中都以此为选项身份
        [ITEM_VALUE_ATTR]: option,
        'role': 'option',
        // listbox 的选中语义是 aria-selected；未选中也要显式输出 false
        'aria-selected': preset?.selected ? 'true' : 'false',
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': presetDisabled ? 'true' : 'false',
        'data-state': preset?.selected ? 'checked' : 'unchecked',
        'data-disabled': dataAttr(presetDisabled),
        // roving tabindex：只有落点那一条留在 Tab 序列内，其余靠方向键到达
        'tabindex': presetAnchor === option ? 0 : -1,
        // 按住的回执与写值同一道门：只读、逐条禁用都不进；Enter 写值收起后由展开态的 exit 松开
        ...press(`preset:${option}`, presetDisabled || readOnly),
        'onClick': () => pickPreset(option),
      })
    },

    // 一端的几列成组并排：起止各一组，换列时按 data-value 认领它是哪一端
    getColumnGroupProps: ({ index }) => normalize.element({
      ...parts['column-group'].attrs,
      [ITEM_VALUE_ATTR]: String(index),
      'data-index': String(index),
      'role': 'group',
      'aria-label': endLabel(index, translations),
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-focus': dataAttr(focusedColumn?.index === index),
    }),

    // 组顶上的小标题（「开始」「结束」）是纯视觉：组的名字已由 aria-label 报过，不重复念
    getColumnGroupLabelProps: ({ index }) => normalize.element({
      ...parts['column-group-label'].attrs,
      'data-index': String(index),
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
    }),

    getColumnProps: ({ index, unit }) => {
      const active = columnGroups[index].columns.some(column => column.unit === unit)
      return normalize.element({
        ...parts.column.attrs,
        // 换列时按它定位（事件那一刻现查 DOM）；哪一端由所在的 column-group 定
        [ITEM_VALUE_ATTR]: unit,
        'role': 'listbox',
        'aria-label': translations[unit],
        'aria-orientation': 'vertical',
        // 单选与否必须显式说，省略只是没说
        'aria-multiselectable': 'false',
        'aria-disabled': disabled ? 'true' : 'false',
        // 有锚点时 Tab 位归那一格；没有锚点（指针打开且这一段还空着，或整列都不可选）时
        // 由列本身认领并接住焦点——它是 role=listbox 且有名字，否则这一列没有 Tab 停靠点
        'tabindex': active && anchorOf(index, unit) == null ? 0 : -1,
        'data-state': stateAttr,
        'data-disabled': dataAttr(disabled),
        // granularity 关掉的列收起，不删作者节点
        'hidden': !active || undefined,
      })
    },

    getItemProps: ({ index, unit, value: option }) => {
      const selected = itemSelected({ index, unit, value: option })
      const optionDisabled = itemDisabled({ index, unit, value: option })
      const highlighted = focusedColumn?.index === index && focusedColumn.unit === unit && focusedItem === option
      // 时间格同走 Collection Item 的 overlay 语境：选中只留行尾对号，不再上品牌淡底
      return normalize.element({
        ...parts.item.attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 导航与选中都以此为选项身份
        [ITEM_VALUE_ATTR]: option,
        'role': 'option',
        // listbox 的选中语义是 aria-selected 而非 aria-checked；未选中必须显式输出 false
        'aria-selected': selected ? 'true' : 'false',
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': optionDisabled ? 'true' : 'false',
        'data-state': selected ? 'checked' : 'unchecked',
        'data-disabled': dataAttr(optionDisabled),
        // 焦点所在与选中互相独立：可以停在一个没被选中的格上
        'data-highlighted': dataAttr(highlighted),
        // roving tabindex：每列只有锚点那一格留在 Tab 序列内
        'tabindex': anchorOf(index, unit) === option ? 0 : -1,
        // 按住的回执与选中同一道门：只读、越界与作者钩子判不可选的都不进
        ...press(`item:${index}:${unit}:${option}`, optionDisabled || readOnly),
        'onClick': () => {
          if (!optionDisabled)
            send({ type: 'ITEM.SELECT', index, unit, value: option })
        },
        // 焦点是事实不是许可：禁用的格被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => send({ type: 'OPTION.FOCUS', index, unit, value: option }),
      })
    },

    getHiddenInputProps: ({ index }) => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      // type 先于 value 写入：改 type 会重置输入的值
      'type': 'hidden',
      'data-index': String(index),
      // name 缺省即不产出该属性，此时这份输入不参与提交；终点那份走 endName
      'name': index === 1 ? prop('endName') : prop('name'),
      'value': ends[index],
      // 禁用的控件不该提交出值
      'disabled': disabled || undefined,
    }),
  }
}
