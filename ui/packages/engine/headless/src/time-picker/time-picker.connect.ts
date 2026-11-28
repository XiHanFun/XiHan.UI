/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 time picker 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { TimeGranularity, TimeHourCycle, TimeSegmentType } from '../time-field'
import type { TimePickerApi, TimePickerColumnUnit, TimePickerPresetState, TimePickerPressedKey, TimePickerSchema, TimePickerTagMeta } from './time-picker.types'
import { createPressTracker, dataAttr, focusItem, focusSafely, isItemDisabled, ITEM_VALUE_ATTR, itemValue, mergeProps, navigateItems, navIntentFromKey, queryItems, readDirection } from '@xihan-ui/core'
import { TIME_PICKER_EN_US } from '../locale/en-US'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { isTimeItemUnavailable, resolveTimeStep, timeColumnsFor, timeItemValue } from '../shared/time/time-constraint'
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
  findTimePickerColumn,
  timePickerAnatomy,
  timePickerColumnQuery,
  timePickerItemQuery,
  timePickerPresetQuery,
  timePickerSegmentQuery,
} from './time-picker.anatomy'
import { TIME_PICKER_DEFAULT_PLACEMENT } from './time-picker.machine'

const parts = timePickerAnatomy.build()

// 这次激活来自 Enter / Space 的触发器：原生按钮把这两个键翻成一次 click，
// 那次 click 与指针点出来的长得一样，只能靠「按下时记一笔、激活时取走」把两条入口分开。
// 指针按下会把标记撤掉，键按下后没等来激活（按住空格再 Tab 走开）也不会留给下一次点击
const keyActivated = new WeakSet<Element>()

/**
 * 多选标签的显示文本：按 locale 与小时制排出时刻（zh-CN 24 时 13:45、12 时 下午1:45），精度随 granularity。
 * 只用 Intl 排时刻，日期固定在 UTC 的同一天，不随运行环境的时区漂移。
 */
function createTimeLabeler(locale: string | undefined, hourCycle: TimeHourCycle, granularity: TimeGranularity): (value: string) => string {
  const format = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: granularity === 'second' ? '2-digit' : undefined,
    hourCycle: hourCycle === 12 ? 'h12' : 'h23',
    timeZone: 'UTC',
  })
  return (value) => {
    const time = parseTimeValue(value)
    if (!time)
      return value
    return format.format(Date.UTC(1970, 0, 1, time.hour, time.minute, time.second ?? 0))
  }
}

/** 标签的删除钮按下不夺焦：焦点留在原处（多选时是触发钮），删完不跳走。 */
function keepFocus(event: PointerEvent): void {
  if (event.button === 0)
    event.preventDefault()
}

export function connectTimePicker<T extends PropTypes>(
  service: Service<TimePickerSchema>,
  normalize: NormalizeProps<T>,
): TimePickerApi<T> {
  const { state, context, prop, send, scope } = service
  // 段与列的读屏名字缺省取 en-US 语言包，不走 Intl.DisplayNames：
  // 后者依赖运行环境的默认 locale 与 ICU 数据完整度，同一份代码会产出不同 DOM。
  const translations = resolveTranslations(TIME_PICKER_EN_US, prop('translations'))
  const open = state.get() === 'open'
  const stateAttr = open ? 'open' : 'closed'
  const ids = scope.ids('time-picker', 'label', 'control', 'trigger', 'content')

  const locale = prop('locale')
  const hourCycle = resolveHourCycle(prop('hourCycle'), locale)
  const granularity = prop('granularity') ?? TIME_FIELD_GRANULARITY
  const timeStep = resolveTimeStep(prop('timeStep'))
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  // 只读与禁用在"能不能改"上是一回事，在"能不能聚焦"上不是；后者见 tabindex
  const editable = !disabled && !readOnly

  // 单选时值至多一项，段位与列编辑的就是它；多选时列上拼的是草稿，按「添加」才收进值
  const multiple = prop('multiple') === true
  const values = context.get('value')
  const draft = multiple ? context.get('draft') : resolveTimeDraft(values[0] ?? '', context.get('draft'))
  /** 单选的当前值；多选时是草稿拼出来的那一个（没填全为空串）。 */
  const value = multiple ? formatTimeValue(draft, granularity) : (values[0] ?? '')
  const segments = timeSegments(granularity, hourCycle)
  const empty = multiple ? values.length === 0 : value === ''
  // 多选的值都是收进来时就过了界的，越界只在单选的那一份上标
  const outOfRange = !multiple && isTimeOutOfRange(value, prop('min'), prop('max'))
  // 越界与显式 invalid 在读屏那里是同一件事：这份输入现在不合法
  const flagged = invalid || outOfRange
  // 值还凑不成一个时间时也可能已经填了几段，清空按钮此时就能按；多选清的是选中的那一组
  const dirty = multiple
    ? values.length > 0
    : value !== '' || draft.hour != null || draft.minute != null || draft.second != null || draft.dayPeriod != null
  // 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下
  const clearable = prop('clearable') !== false
  const canClear = clearable && editable && dirty
  const placeholder = prop('placeholder')
  const placeholderText = placeholder != null && placeholder !== '' ? placeholder : undefined
  const maxSelected = resolveMaxSelected(prop('maxSelected'))
  const full = maxSelected != null && values.length >= maxSelected
  // 「添加」：草稿填全、在界内、还没选过、没到上限
  const canAdd = multiple && editable && value !== '' && !values.includes(value) && !full
    && !isTimeOutOfRange(value, prop('min'), prop('max'))

  // 按压通道：四类可按部件各自合成一份跟踪器，真源是机器 context 里「正被按住的那一个」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 逐条禁用（越界 / 作者禁用的快捷选项与格、清不了的清空钮）随 PRESS.START 带给机器的守卫
  const pressed = context.get('pressed')
  const press = (key: TimePickerPressedKey, disabled = false): PressHandlers & { 'data-pressed': '' | undefined } => {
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
  const placement = position?.placement ?? prop('placement') ?? TIME_PICKER_DEFAULT_PLACEMENT

  const focusedSegment = context.get('focusedSegment')
  // 从未写过的 cell 读出来是 undefined，对外一律归一成 null
  const focusedColumn = context.get('focusedColumn') ?? null
  const focusedItem = context.get('focusedItem') ?? null

  /**
   * 段间 roving tabindex 的唯一锚点：焦点在组内跟焦点走，否则落在第一段。
   * 判据先过一遍这一段此刻还在不在：granularity 或 hourCycle 变小时它可能已被收起。
   */
  const segmentAnchor: TimeSegmentType = focusedSegment != null && segments.includes(focusedSegment)
    ? focusedSegment
    : segments[0]!

  // 列表是纯函数按当前值算出来的，connect 与机器读到的是同一份
  const columns = timeColumnsFor(draft, {
    granularity,
    hourCycle,
    timeStep,
    min: prop('min'),
    max: prop('max'),
  })

  const optionsOf = (unit: TimePickerColumnUnit): readonly string[] =>
    columns.find(column => column.unit === unit)?.options ?? []

  /** 这一列此刻选中的那个值（两位补零）；该段还空着时为 null。 */
  const selectedIn = (unit: TimePickerColumnUnit): string | null => {
    const current = segmentNumber(draft, unit, hourCycle)
    return current == null ? null : timeItemValue(current)
  }

  /**
   * 每列各自的 roving 锚点：焦点在本列就跟焦点走，否则停在本列选中的那一格。
   * 两条都拿生成出来的列核对过，锚点指向被 min/max 裁掉的值会让这一列没有 Tab 位。
   *
   * 都没有就是没有锚点（指针打开且这一段还空着）：不预落到首格，
   * 展开那一刻不能有格子看着像被选中，Tab 位与落焦此时归列容器（见 getColumnProps）。
   */
  const anchorOf = (unit: TimePickerColumnUnit): string | null => {
    const options = optionsOf(unit)
    if (focusedColumn === unit && focusedItem != null && options.includes(focusedItem))
      return focusedItem
    const selected = selectedIn(unit)
    return selected != null && options.includes(selected) ? selected : null
  }

  // —— 快捷选项：一条选项就是一次整份写值，写完收起 ——
  /**
   * 作者写的时刻归一成组件自己的值形状（'9:00' → '09:00'，多出的秒按精度截掉），
   * 命中判定与写值都用归一后的串；解析不了的为 null。
   */
  const normalizeTime = (raw: string): string | null => {
    const time = parseTimeValue(raw)
    if (!time)
      return null
    const text = formatTimeValue(draftFromTime(time), granularity)
    return text === '' ? null : text
  }
  // 步进只裁列表里排哪些格，不限制值本身（段位里照样能敲出 14:37），快捷选项因此不看它
  const presets: readonly TimePickerPresetState[] = (prop('presets') ?? []).map((preset) => {
    const time = normalizeTime(preset.value)
    // 解析不了、落在 min/max 之外的，按下不写值
    const presetDisabled = !!preset.disabled || time == null || isTimeOutOfRange(time, prop('min'), prop('max'))
    const selected = time != null && (multiple ? values.includes(time) : time === value)
    // 多选选满后，没选过的快捷选项加不进来；已选的仍可点掉
    return { ...preset, time, disabled: presetDisabled || (full && !selected), selected }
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
    queryItems(from.closest<HTMLElement>(parts['preset-group'].selector), timePickerPresetQuery)

  const pickPreset = (next: string): void => {
    const preset = presets.find(p => p.value === next)
    if (!editable || !preset || preset.disabled || preset.time == null)
      return
    // 多选点一下切换选中，浮层不收；单选整份写入并收起
    send(multiple ? { type: 'VALUE.TOGGLE', value: preset.time } : { type: 'VALUE.SET', value: [preset.time], src: 'preset' })
  }

  const itemSelected = ({ unit, value: option }: { unit: TimePickerColumnUnit, value: string }): boolean =>
    selectedIn(unit) === option

  // 落在 min/max 之外的值不在生成列表里；整个控件禁用时全列都不可选；
  // 离散的不可选值由作者的钩子判，与界外同等对待：时格换算成 24 小时制、连同已选的时分交给它
  const itemDisabled = ({ unit, value: option }: { unit: TimePickerColumnUnit, value: string }): boolean =>
    disabled || !optionsOf(unit).includes(option)
    || isTimeItemUnavailable(prop('isTimeUnavailable'), { unit, value: option, hourCycle, draft })

  const segmentTextOf = (segment: TimeSegmentType): string =>
    timeSegmentText(draft, segment, { hourCycle, locale })

  /**
   * 格子上的文字。数字列写的就是显示串本身；上下午列的值是 '00' / '01'，
   * 与这一段在 aria-valuenow 上报的数同一个域，要落到「上午 / 下午」得按 locale 现译。
   */
  const itemTextOf = ({ unit, value: option }: { unit: TimePickerColumnUnit, value: string }): string =>
    unit === 'dayPeriod'
      ? dayPeriodLabel(Number(option) >= 1 ? 'pm' : 'am', locale)
      : option

  // ── 分段输入：集合在事件那一刻现查，收起的段（granularity/hourCycle 关掉的）不参与移动 ──

  const liveSegments = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts.control.selector), timePickerSegmentQuery)
      .filter(el => !el.hasAttribute('hidden'))

  /**
   * 段间移动，不回绕也不跳过任何一段；禁用是整份控件的事。
   */
  const moveSegment = (from: HTMLElement, current: TimeSegmentType, intent: NavIntent): void => {
    focusSafely(navigateItems(liveSegments(from), current, intent, { loop: false, focusDisabled: true }))
  }

  /**
   * 把焦点送到键盘入口：单选是首段（从组件内任一节点往上找到 root，再往下取第一段）；
   * 多选时段位不出现，入口是触发钮。
   */
  const focusFirstSegment = (from: HTMLElement): void => {
    const root = from.closest<HTMLElement>(parts.root.selector)
    if (multiple) {
      focusSafely(root?.querySelector<HTMLElement>(parts.trigger.selector))
      return
    }
    focusSafely(queryItems(root, timePickerSegmentQuery).find(el => !el.hasAttribute('hidden')))
  }

  // ── 浮层：列内上下走、列间左右换，集合同样只在事件那一刻现查 ──

  const itemsIn = (column: HTMLElement | null): HTMLElement[] =>
    queryItems(column, timePickerItemQuery)

  /** 列内移动，走到尽头回绕；被裁掉的那些格自报 aria-disabled，自动跳过。 */
  const moveInColumn = (content: HTMLElement, intent: NavIntent): void => {
    const unit = focusedColumn ?? columns[0]?.unit ?? null
    if (unit == null)
      return
    const list = itemsIn(findTimePickerColumn(content, unit))
    focusItem(navigateItems(list, anchorOf(unit), intent, { loop: true }))
  }

  /** 列间移动。不回绕；落到目标列的锚点上（没有锚点就落到首个可停留的格）。 */
  const moveColumn = (content: HTMLElement, intent: NavIntent): void => {
    const live = queryItems(content, timePickerColumnQuery).filter(el => !el.hasAttribute('hidden'))
    const target = navigateItems(live, focusedColumn, intent, { loop: false, focusDisabled: true })
    const unit = itemValue(target) as TimePickerColumnUnit | null
    if (!target || unit == null)
      return
    const list = itemsIn(target)
    const anchor = anchorOf(unit)
    focusItem(list.find(el => itemValue(el) === anchor) ?? navigateItems(list, null, 'first'))
  }

  /** 确认键：认焦点当下所在的那一格，自报禁用的不认。 */
  const commitFocused = (content: HTMLElement): void => {
    if (focusedColumn == null || focusedItem == null)
      return
    const el = itemsIn(findTimePickerColumn(content, focusedColumn))
      .find(option => itemValue(option) === focusedItem)
    if (!el || isItemDisabled(el))
      return
    send({ type: 'ITEM.SELECT', unit: focusedColumn, value: focusedItem })
  }

  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  // —— 多选：选中的时刻在盒里排成标签，段位让位；套的是库里的 tag，与 Select 多选同一套 ——
  const tagLabel = createTimeLabeler(locale, hourCycle, granularity)
  const selectionTags = connectSelectionTags({
    entries: multiple ? values.map(v => ({ key: v, label: tagLabel(v) })) : [],
    maxTagCount: prop('maxTagCount'),
    overflowTag: translations.overflowTag,
    deleteItem: translations.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    readOnly,
    onDelete: key => send({ type: 'VALUE.REMOVE', value: key }),
  }, normalize)
  const tags: TimePickerTagMeta[] = selectionTags.visible.map(tag => ({ value: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags

  return {
    open,
    // 挂卸只管 content 里的面板：positioner 与 content 节点常驻，触发钮的 aria-controls 始终指得到它
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    value: values,
    multiple,
    draftValue: value,
    empty,
    outOfRange,
    disabled,
    readOnly,
    invalid,
    hourCycle,
    granularity,
    timeStep,
    segments,
    focusedSegment,
    columns,
    focusedColumn,
    focusedItem,
    presets,
    canClear,
    clearable,
    canAdd,
    tags,
    overflowCount,
    overflowText,
    translations,
    getSegmentText: ({ segment }) => segmentTextOf(segment),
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
    add: () => send({ type: 'VALUE.ADD' }),
    deselect: v => send({ type: 'VALUE.REMOVE', value: v }),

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

    // 输入行整体：定位锚点取它，浮层因此与整个输入框对齐而不是只贴着某一段
    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      // 多选的标签换行排开：时刻标签是定长文字，截短了就读不出是几点；盒随行数长高，到上限后在盒内滚动
      'data-xh-field-layout': multiple ? 'multi-tag' : undefined,
      'data-variant': variant,
      'id': ids.control,
      // 几段合起来才是一个控件，靠 group 兜住，名字由 label 提供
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
        // 触发钮、清空钮与标签的删除钮各有自己的处理器，落在它们身上的这一下不归这里
        const el = event.target as Element | null
        if (el?.closest(parts.trigger.selector) || el?.closest(parts['clear-trigger'].selector) || el?.closest('[data-scope="tag"][data-part="close-trigger"]'))
          return
        // 再点一下收起：点开与收起对称，不然浮层展开后指针那条路就没有出口了
        // （段位敲出来的值不触发"选完即收"，触发钮又是可选部件）
        if (open) {
          send({ type: 'CLOSE', src: 'close-trigger' })
          return
        }
        // src=control：这一下的用意是编辑段位，焦点得留在段上，不搬进浮层。
        // 多选没有段位可编辑，这一下就是来挑时刻的，焦点照触发钮那一路搬进浮层
        send({ type: 'OPEN', src: multiple ? 'trigger' : 'control' })
      },
    }),

    // 标签行：盒里、触发钮之前，可见标签与 +N 那一枚在里面并排；单选时整体收起
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': !multiple || undefined,
      // 多选没有选中时这一行承载整条占位，与单选那条占位同一个通道
      'data-placeholder-text': multiple ? placeholderText : undefined,
      'data-placeholder-shown': dataAttr(multiple && placeholderText != null && values.length === 0),
      'data-disabled': dataAttr(disabled),
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"），只多一个 data-value 记它代表哪个选中值
    getTagProps: ({ value: v }) => ({
      ...selectionTags.tag(v).getRootProps() as Record<string, unknown>,
      'data-value': v,
    }) as T['element'],

    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],

    // 两种标签的文字都落在 tag 的 label 上
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给。
    // 不占 Tab 位：多选时键盘入口只有触发钮一个停靠点，用退格删掉最后一个；按下不夺焦
    getItemDeleteTriggerProps: ({ value: v }) => mergeProps<T['button']>(
      selectionTags.tag(v).getCloseTriggerProps(),
      normalize.button({
        tabindex: -1,
        onPointerDown: keepFocus,
      }),
    ),

    // 段位与作者写在段间的分隔符都挂在这一层，它占满盒里剩下的宽度，尾部按钮因此靠在框内末端。
    // 多选时整体收起：选中值改由标签行呈现，段位只管一个值，摆着反而像能在这里敲出第二个
    getSegmentGroupProps: () => normalize.element({
      ...parts['segment-group'].attrs,
      'hidden': multiple || undefined,
      // 整条占位：一段都没填、焦点也不在段上时才露出，文字由皮肤以生成内容画出，段位与分隔符让位
      'data-placeholder-text': placeholderText,
      'data-placeholder-shown': dataAttr(!multiple && placeholderText != null && !dirty && focusedSegment == null),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
    }),

    getSegmentProps: ({ segment }) => {
      // 这一段此刻参不参与显示；不参与的收起而不是卸载，granularity 改回去时要原地复现
      const active = segments.includes(segment)
      const range = segmentRange(segment, hourCycle)
      const num = segmentNumber(draft, segment, hourCycle)
      return normalize.element({
        ...parts.segment.attrs,
        // 每一段都是一个可加减的数，用 spinbutton
        'role': 'spinbutton',
        // 导航与聚焦都以此为段的身份（事件那一刻现查 DOM 时按它定位）
        [ITEM_VALUE_ATTR]: segment,
        'aria-label': translations[segment],
        'aria-valuemin': range.min,
        'aria-valuemax': range.max,
        // 空段没有当前值，此时不写 aria-valuenow，写 0 会被念成零点
        'aria-valuenow': num ?? undefined,
        // 读屏念出的与眼睛看到的是同一串，空段念的是占位符
        'aria-valuetext': segmentTextOf(segment),
        'aria-disabled': disabled ? 'true' : 'false',
        'aria-readonly': readOnly ? 'true' : 'false',
        'aria-required': required ? 'true' : 'false',
        'aria-invalid': flagged ? 'true' : 'false',
        'data-placeholder': dataAttr(num == null),
        'data-focus': dataAttr(focusedSegment === segment),
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(flagged),
        'hidden': !active || undefined,
        // 整组只占一个 Tab 位，段之间靠左右键走；禁用时连 -1 都不给，整份控件退出 Tab 序列
        'tabindex': disabled || !active ? undefined : (segmentAnchor === segment ? 0 : -1),
        'onFocus': () => send({ type: 'SEGMENT.FOCUS', segment }),
        'onBlur': () => {
          // 判据是本段当下正持有焦点锚点：段间移动时旧段的 blur 先于新段的 focus 派发，
          // 无条件清会把刚记下的锚点抹掉
          if (context.get('focusedSegment') === segment)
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
            send({ type: 'SEGMENT.STEP', segment, delta: key === 'ArrowUp' ? 1 : -1 })
            return
          }

          if (key === 'Backspace' || key === 'Delete') {
            if (!editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.CLEAR', segment })
            return
          }

          if (segment === 'dayPeriod') {
            // 上下午段收 a/p 直接指定，与上下键的翻面并行
            const period = key === 'a' || key === 'A' ? 'am' : key === 'p' || key === 'P' ? 'pm' : null
            if (!period || !editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.PERIOD', period })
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
            send({ type: 'SEGMENT.DIGIT', segment, digit: key })
            // 填满即跳下一段
            if (result.done)
              moveSegment(el, segment, 'next')
          }
        },
      })
    },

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
          // 多选时段位不出现，触发钮就是键盘入口：退格摘掉最后一个选中值，与 Select 多选同一手势
          if (multiple && editable && event.key === 'Backspace' && !event.altKey && !event.ctrlKey && !event.metaKey && values.length > 0) {
            event.preventDefault()
            send({ type: 'VALUE.REMOVE', value: values[values.length - 1]! })
            return
          }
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
      // 锚点被滚出可视区时引擎会置 hidden，样式据此收起浮层
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': overlayFixedStyle(position),
    }),

    // 键盘全在 content 上收口，选项只管声明自己。
    // Escape 归消解层管，只有栈顶层响应。
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      // 浮层是非模态对话框，与 trigger 上的 aria-haspopup="dialog" 对上；
      // 里面几列各自是 listbox。模态与否显式说，省略只是没说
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
        const target = event.target as HTMLElement | null

        // Tab 不在这里收口：焦点按 Tab 序列在各列、快捷选项列与底栏之间走，
        // 走出浮层时由消解层的焦点外移判定收起，且不抢回焦点。
        // 只认落在时分秒那几列上（或 content 自己）的按键：快捷选项列自己吃方向键与 Enter，
        // 底栏里是原生按钮，Enter/Space 交给平台激活。不早退的话上下键会跑去动时列、
        // Enter 被拦下后「添加」按不动，还会把焦点格提交成另一个值
        if (target !== content && !target?.closest(parts.column.selector))
          return
        // 上下键与 Home/End 在列内走
        const within = navIntentFromKey(event, { axis: 'vertical' })
        if (within) {
          event.preventDefault()
          moveInColumn(content, within)
          return
        }
        // 左右键换列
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

    getColumnProps: ({ unit }) => {
      const active = columns.some(column => column.unit === unit)
      return normalize.element({
        ...parts.column.attrs,
        // 换列时按它定位（事件那一刻现查 DOM）
        [ITEM_VALUE_ATTR]: unit,
        'role': 'listbox',
        'aria-label': translations[unit],
        'aria-orientation': 'vertical',
        // 单选与否必须显式说，省略只是没说
        'aria-multiselectable': 'false',
        'aria-disabled': disabled ? 'true' : 'false',
        // 有锚点时 Tab 位归那一格；没有锚点（指针打开且这一段还空着，或整列被界裁空）时
        // 由列本身认领并接住焦点——它是 role=listbox 且有名字，否则这一列没有 Tab 停靠点
        'tabindex': active && anchorOf(unit) == null ? 0 : -1,
        'data-state': stateAttr,
        'data-disabled': dataAttr(disabled),
        // granularity 关掉的列收起，不删作者节点
        'hidden': !active || undefined,
      })
    },

    getItemProps: ({ unit, value: option }) => {
      const selected = itemSelected({ unit, value: option })
      const optionDisabled = itemDisabled({ unit, value: option })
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
        'data-highlighted': dataAttr(focusedColumn === unit && focusedItem === option),
        // roving tabindex：每列只有锚点那一格留在 Tab 序列内
        'tabindex': anchorOf(unit) === option ? 0 : -1,
        // 按住的回执与选中同一道门：只读、越界与作者钩子判不可选的都不进
        ...press(`item:${unit}:${option}`, optionDisabled || readOnly),
        'onClick': () => {
          if (!optionDisabled)
            send({ type: 'ITEM.SELECT', unit, value: option })
        },
        // 焦点是事实不是许可：禁用的格被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => send({ type: 'OPTION.FOCUS', unit, value: option }),
      })
    },

    // 浮层底部的操作区：作者往里放「添加」钮与「此刻」一类动作。它是 content 的子节点、排在各列之后，
    // 不在列或快捷选项列的拥有关系里，方向键走不到；里面的按钮照常进 Tab 序列，从列上按 Tab 就能走到，浮层不收
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
    }),

    // 「添加」：多选时把浮层里拼好的草稿收进值，浮层不收；单选时整个收起。文字由作者写。
    // 面板内部件不随字段尺寸档：钮取 xs（24 高的小号主钮）
    getConfirmTriggerProps: () => normalize.button({
      ...parts['confirm-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'solid',
      'data-xh-ink-surface': '',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'type': 'button',
      'hidden': !multiple || undefined,
      // 草稿没填全、越界、已选过或选满了都按不下去，原生 disabled 一并退出 Tab 序列
      'disabled': !canAdd || undefined,
      'data-disabled': dataAttr(!canAdd),
      ...press('confirm', !canAdd),
      'onClick': () => {
        if (canAdd)
          send({ type: 'VALUE.ADD' })
      },
    }),

    getHiddenInputProps: input => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      // type 先于 value 写入：改 type 会重置输入的值；多选时一个选中值一份同名输入
      'type': 'hidden',
      // name 缺省即不产出该属性，此时这份输入不参与提交
      'name': prop('name'),
      'value': input ? input.value : (values[0] ?? ''),
      // 禁用的控件不该提交出值
      'disabled': disabled || undefined,
    }),
  }
}
