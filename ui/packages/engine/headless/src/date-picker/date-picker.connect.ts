/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 date picker 相关实现。

import type { Dict, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { DateFieldApi, DateFieldSchema } from '../date-field'
import type { CalendarGranularity } from '../shared/calendar'
import type { TimePickerColumn } from '../time-picker'
import type {
  DatePickerApi,
  DatePickerFieldApi,
  DatePickerPressedKey,
  DatePickerServices,
  DatePickerTagMeta,
  DatePickerTimeUnit,
} from './date-picker.types'
import { createPressTracker, dataAttr, focusSafely, hasCommandModifier, mergeProps, normalizeProps } from '@xihan-ui/core'
import { createDateFormatter } from '@xihan-ui/core/date'
import { connectCalendarPicker } from '../calendar-picker'
import { connectDateField } from '../date-field'
import { DATE_PICKER_EN_US } from '../locale/en-US'
import { CALENDAR_LOCALE, calendarPeriodOf, calendarPeriodValue, parseCalendarDate } from '../shared/calendar'
import { createDatePickerFrame } from '../shared/calendar/picker-frame'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { datePickerAnatomy } from './date-picker.anatomy'
import { DATE_PICKER_DEFAULT_PLACEMENT } from './date-picker.machine'
import { datePickerDatePart, datePickerJoinDateTime, datePickerTimePart } from './date-picker.time'

const parts = datePickerAnatomy.build()

/**
 * 多选标签的显示文本：按粒度取一个周期的名字。日与月按 locale 排成紧凑的写法（zh-CN 2026/10/02、2026年10月），
 * 周、季、年用不随语言变的周期键（2026-W40、2026-Q4、2026），标签窄，长串在这里放不下。
 */
function createTagLabeler(granularity: CalendarGranularity, locale: string | undefined): (value: string) => string {
  const lang = locale ?? CALENDAR_LOCALE
  const day = createDateFormatter(lang, { year: 'numeric', month: '2-digit', day: '2-digit' })
  const month = createDateFormatter(lang, { year: 'numeric', month: '2-digit' })
  return (value) => {
    const period = calendarPeriodOf(value, granularity, { locale: lang })
    const start = period && parseCalendarDate(period.start)
    if (!period || !start)
      return value
    if (granularity === 'day')
      return day.format(start)
    if (granularity === 'month')
      return month.format(start)
    return period.key
  }
}

/** 标签的删除钮按下不夺焦：焦点留在原处（多选时是触发钮），删完不跳走。 */
function keepFocus(event: PointerEvent): void {
  if (event.button === 0)
    event.preventDefault()
}

export function connectDatePicker<T extends PropTypes>(
  services: DatePickerServices,
  normalize: NormalizeProps<T>,
): DatePickerApi<T> {
  const { prop, send, context, scope } = services.root
  const ids = scope.ids('date-picker', 'label', 'trigger', 'content', 'segment-group')

  const value = context.get('value')
  const multiple = prop('multiple') === true
  // 内嵌日历拿原始的 translations 自取那几句读屏文案，这里只读本组件自己那一桶
  const label = resolveTranslations(DATE_PICKER_EN_US, prop('translations'))

  // 按压通道：五类可按部件各自合成一份跟踪器，真源是编排机器 context 里「正被按住的那一个」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 日历里的翻页钮、标题与日期格由 calendar-picker 自己的机器记。
  // 逐条禁用（作者禁用 / 不配模式 / 不可用的快捷选项、清不了的清空钮、藏起的确认钮）随 PRESS.START 带给守卫
  const pressed = context.get('pressed')
  const press = (key: DatePickerPressedKey, pressDisabled = false): PressHandlers & { 'data-pressed': '' | undefined } => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === key,
      onChange: down => send(down ? { type: 'PRESS.START', key, disabled: pressDisabled } : { type: 'PRESS.END', key }),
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
  // connect 在 render 期求值，不得读 DOM：位置只读引擎写进 context 的结果
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? DATE_PICKER_DEFAULT_PLACEMENT

  // 内嵌日历：整份 api 原样转发
  const calendar = connectCalendarPicker(services.calendar, normalize)
  const periodValue = multiple
    ? null
    : calendarPeriodValue(
        calendar.granularity,
        'single',
        value.map(datePickerDatePart),
        { locale: prop('locale') },
      )

  // —— showTime：值升格为 datetime，面板里多出时间列，收口交给确认按钮 ——
  const showTime = !!prop('showTime') && !multiple
  const timeGranularity = prop('timeGranularity') ?? 'minute'
  const timeValue = showTime && value[0] != null ? datePickerTimePart(value[0]) : null
  // 这份时间落在哪一天：有值取值的日期段，没有就是点时间格时会落上的聚焦日
  const timeDate = value[0] != null ? datePickerDatePart(value[0]) : calendar.focusedValue

  const frame = createDatePickerFrame(services.root, parts, {
    showTime,
    timeGranularity,
    isDateUnavailable: calendar.isUnavailable,
    // 这条选项带的日期数与选择模式合不合：单选恰一条、多选至少一条且不超过上限
    presetFits: dates =>
      !multiple
        ? dates.length === 1
        : dates.length >= 1 && (calendar.maxSelected == null || dates.length <= calendar.maxSelected),
    // 选中判定只看日期段：showTime 下值里带着时间
    selectedDates: value.map(datePickerDatePart),
    // 快捷选项的日期拼上此刻的时间段，还没有就零点
    presetTimeAt: () => timeValue,
  })
  const { open, disabled, readOnly, invalid, interactive, clearable, presets, presetAnchor } = frame
  const canClear = clearable && interactive && value.length > 0
  const stateAttr = open ? 'open' : 'closed'

  // 格按步进取样、界外的格只标不可选：列长不随所选的日子变，焦点节点与滚动位置不跳
  const time = frame.timeModelOf({ time: timeValue, date: timeDate })
  const timeColumns: readonly TimePickerColumn<DatePickerTimeUnit>[] = showTime ? time.columns : []

  /** 一格按不下去：整个控件禁用，或落在界外 / 被作者判为不可用。 */
  const timeItemDisabled = (unit: DatePickerTimeUnit, option: string): boolean =>
    disabled || time.isUnavailable(unit, option)

  /**
   * 一列此刻的 Tab 落点：选中且按得下的那一项，否则头一个按得下的项。
   *
   * 不另立「聚焦到哪一项」的状态：这几列只是选个数，落点由选中值推得出来，
   * 焦点本身交给 DOM。列里一格都没有时给 null，那时 Tab 位归列自己。
   */
  const timeAnchorOf = (unit: DatePickerTimeUnit): string | null => (showTime ? time.anchorOf(unit) : null)

  /** 点时间选项：该单位写进值（12 小时制下按当前的上下午换算）；还没有日期时以聚焦日起值。 */
  const pickTimeUnit = (unit: DatePickerTimeUnit, next: string): void => {
    if (!interactive || timeItemDisabled(unit, next))
      return
    send({ type: 'VALUE.SET', value: [datePickerJoinDateTime(timeDate, time.pick(unit, next), timeGranularity)], src: 'api' })
  }

  /**
   * 内嵌分段输入用恒等归一化连一次，拿到原始 prop 字典。
   *
   * 不能传调用方的归一化器：它已把 onKeyDown 改成各框架的事件键名，再覆盖会变成两个键、两个处理器。
   */
  const fieldRaw = connectDateField(services.field, normalizeProps)
  // 越界与显式 invalid 在读屏那里是同一件事：这份输入现在不合法。
  // 整份控件的不合法态照它发，只标出错的那一组段位等于把反馈藏在输入行里的一小块
  const flagged = invalid || !!fieldRaw.outOfRange

  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  // —— 多选：选中值在盒里排成标签，段位让位；套的是库里的 tag，截断与 +N 的做法与 Select 同一套 ——
  const placeholder = prop('placeholder')
  const placeholderText = typeof placeholder === 'string' && placeholder !== '' ? placeholder : undefined
  const tagLabel = createTagLabeler(calendar.granularity, prop('locale'))
  const selectionTags = connectSelectionTags({
    entries: multiple ? value.map(v => ({ key: v, label: tagLabel(v) })) : [],
    maxTagCount: prop('maxTagCount'),
    overflowTag: label.overflowTag,
    deleteItem: label.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    readOnly,
    onDelete: key => send({ type: 'VALUE.REMOVE', value: key }),
  }, normalize)
  const tags: DatePickerTagMeta[] = selectionTags.visible.map(tag => ({ value: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags

  /** 键盘入口：单选是首段；多选时段位不出现，入口是触发钮。 */
  const focusEntry = (from: HTMLElement): void => {
    if (!multiple) {
      frame.focusFirstSegment(from)
      return
    }
    focusSafely(from.closest<HTMLElement>(parts.root.selector)?.querySelector<HTMLElement>(parts.trigger.selector))
  }

  /** 把一组段位包成对外那一面：换段由骨架补在段位的按键上，其余原样转发。hiddenValue 覆盖表单出口（showTime 提交 datetime）。 */
  const toFieldApi = (
    service: Service<DateFieldSchema>,
    raw: DateFieldApi,
    hiddenValue?: string,
  ): DatePickerFieldApi<T> => ({
    value: raw.value,
    locale: raw.locale,
    segments: raw.segments,
    complete: raw.complete,
    empty: raw.empty,
    outOfRange: raw.outOfRange,
    segmentOf: raw.segmentOf,

    getSegmentProps: (item) => {
      const base = raw.getSegmentProps(item) as Dict
      // 作者按下标还是按段名声明的都认，两条路的落点由分段输入自己算
      const type = raw.segmentOf(item)?.type
      const onKeyDown = base.onKeyDown as ((event: KeyboardEvent) => void) | undefined
      // 精度用不上的段：分段输入不挂处理器，这里也不补
      if (type == null || onKeyDown == null)
        return normalize.element(base)
      // 值那一路仍归分段输入的处理器，敲满一段与水平方向键的换段由骨架包在它外面
      return normalize.element({ ...base, onKeyDown: frame.segmentKeyDown(service, type, onKeyDown) })
    },

    getHiddenInputProps: input => normalize.input({
      ...raw.getHiddenInputProps() as Dict,
      ...(hiddenValue !== undefined ? { value: hiddenValue } : {}),
      // 多选时一个选中值一份同名输入，值里的逗号保持原样
      ...(input ? { value: input.value } : {}),
    }),
  })

  // showTime 下表单提交整个 datetime，段位里只显示日期段
  const field = toFieldApi(services.field, fieldRaw, showTime ? (value[0] ?? '') : undefined)

  return {
    open,
    // 挂卸只管 content 里的面板：positioner 与 content 节点常驻，触发钮的 aria-controls 始终指得到它
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    value,
    valueAsString: value[0] ?? null,
    multiple,
    periodValue,
    // 取日历已收口的结果（宿主设过的 → 首个选中值 → 今天），不在这里重算
    focusedValue: calendar.focusedValue,
    granularity: calendar.granularity,
    activeView: calendar.activeView,
    disabled,
    readOnly,
    // 与根节点的 data-invalid 同一口径：作者标的、越界的都算
    invalid: flagged,
    canClear,
    clearable,
    tags,
    overflowCount,
    overflowText,
    presets,
    showTime,
    timeColumns,
    timeValue,
    hourCycle: frame.hourCycle,
    timeStep: frame.timeStep,
    getTimeItemText: ({ unit, value: option }) => time.itemText(unit, option),
    isTimeItemDisabled: ({ unit, value: option }) => timeItemDisabled(unit, option),
    calendar,
    translations: label,
    field,
    setOpen: frame.setOpen,
    setValue: frame.setValue,
    clear: frame.clear,
    deselect: v => send({ type: 'VALUE.REMOVE', value: v }),
    setActiveView: frame.setActiveView,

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
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      // 段位是 div，不能用 <label for>；点标题落到首段由下面的 onClick 接管
      'data-disabled': dataAttr(disabled),
      'onClick': (event: MouseEvent) => {
        if (!disabled)
          focusEntry(event.currentTarget as HTMLElement)
      },
    }),

    // 输入行整体，同时是浮层的定位锚点
    // 点输入行就展开：日期这种东西多数人是来挑的，不该逼着先去点那个小箭头。
    // 触发钮仍是可选部件，留着给键盘与读屏用户一个明写的入口（它才带 aria-haspopup / aria-expanded）
    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      // 多选的标签换行排开：日期标签是定长文字，截短了就读不出是哪天；盒随行数长高，到上限后在盒内滚动
      'data-xh-field-layout': multiple ? 'multi-tag' : undefined,
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
      'onClick': (event: MouseEvent) => frame.controlClick(event, {
        // 标签的删除钮也有自己的处理器，落在它身上的这一下不归输入行
        ignore: '[data-scope="tag"][data-part="close-trigger"]',
        // src=control：这一下的用意是编辑段位，焦点得留在段上，不搬进浮层。
        // 多选没有段位可编辑，这一下就是来挑日期的，焦点照触发钮那一路搬进浮层
        onOpen: () => send({ type: 'OPEN', src: multiple ? 'trigger' : 'control' }),
      }),
    }),

    // 标签行：盒里、触发钮之前，可见标签与 +N 那一枚在里面并排；单选时整体收起。
    // 多选没有选中时留着它承载整条占位，与单选那条占位同一个通道
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': !multiple || undefined,
      'data-placeholder-text': multiple ? placeholderText : undefined,
      'data-placeholder-shown': dataAttr(multiple && placeholderText != null && value.length === 0),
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

    // 两种标签的文字都落在 tag 的 label 上，截断规则挂在那一层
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

    // 分段容器：role=group 把一排段位兜成整体，名字由 label 提供。
    // 它同时承担内嵌分段输入的 root/control 两个部件，不另挂分段输入的根节点。
    // 多选时整体收起：选中值改由标签行呈现，段位只管一个值，摆着反而像能在这里敲出第二个
    getSegmentGroupProps: () => {
      const outOfRange = !!fieldRaw.outOfRange
      return normalize.element({
        ...parts['segment-group'].attrs,
        'id': ids['segment-group'],
        'role': 'group',
        'aria-labelledby': prop('labelled') ? ids.label : undefined,
        'aria-label': prop('ariaLabel'),
        // 整条占位：一段都没填、焦点也不在段上时才露出，文字由皮肤以生成内容画出，段位与分隔符让位
        'hidden': multiple || undefined,
        'data-placeholder-text': placeholderText,
        'data-placeholder-shown': dataAttr(placeholderText != null && fieldRaw.empty && fieldRaw.focusedSegment == null),
        'aria-disabled': disabled ? 'true' : 'false',
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(invalid || outOfRange),
        'data-empty': dataAttr(fieldRaw.empty),
        'data-complete': dataAttr(fieldRaw.complete),
        'data-out-of-range': dataAttr(outOfRange),
        // 触发钮是可选部件，键盘那条入口不能只挂在它身上：Alt+ArrowDown 是下拉类控件通用的展开键。
        // 挂在分段容器而不是段位上——段位属于分段输入那份解剖，keydown 冒到这儿一样收得到
        'onKeyDown': (event: KeyboardEvent) => {
          frame.segmentGroupKeyDown(event, () => send({ type: 'OPEN', src: 'trigger' }))
        },
      })
    },

    // 日历钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200；
    // 常驻在场，有值时由皮肤按「清空钮在场」收起；打开中与悬停同档、不另上底，方向由浮层承担
    getTriggerProps: () => {
      const triggerPress = press('trigger', disabled)
      return normalize.button({
        ...parts.trigger.attrs,
        'data-xh-glyph': '',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'id': ids.trigger,
        'type': 'button',
        // 用原生 disabled，不可聚焦也不派 click；只读不禁用，日历仍能展开
        'disabled': disabled || undefined,
        'aria-haspopup': 'dialog',
        'aria-expanded': open ? 'true' : 'false',
        'aria-controls': ids.content,
        // 图标按钮无文字，名字借标题；作者写的 aria-label 会盖过这条
        'aria-labelledby': prop('labelled') ? ids.label : undefined,
        'aria-label': prop('ariaLabel'),
        'data-state': stateAttr,
        'data-disabled': dataAttr(disabled),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        ...triggerPress,
        // 多选时段位不出现，触发钮就是键盘入口：退格摘掉最后一个选中值，与 Select 多选同一手势
        'onKeyDown': (event: KeyboardEvent) => {
          triggerPress.onKeyDown(event)
          if (!multiple || !interactive || hasCommandModifier(event) || event.key !== 'Backspace' || value.length === 0)
            return
          event.preventDefault()
          send({ type: 'VALUE.REMOVE', value: value[value.length - 1]! })
        },
        'onClick': frame.triggerClick,
      })
    },

    // 清空钮同走 field-inset ghost 档，按 has-value 显隐
    getClearTriggerProps: () => {
      const clearPress = press('clear', !canClear)
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        'data-xh-glyph': '',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'has-value',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-xh-action-has-value': dataAttr(canClear),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressed === 'clear'),
        'type': 'button',
        // 不进 Tab 序列：段位上按退格即可清值；读屏仍能按名字找到它
        'tabindex': -1,
        'aria-label': label.clearTrigger,
        // 没值就整个收起：有值才出现，出现即可用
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
          // pointerdown 已拦掉默认聚焦，键盘/程序化激活这一路则要主动把焦点送回键盘入口
          focusEntry(event.currentTarget as HTMLElement)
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
      'style': {
        ...overlayFixedStyle(position),
        ...overlayAvailableSpaceVars('date-picker', position),
      },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      // 浮层是个非模态对话框：trigger 那边报的是 aria-haspopup="dialog"，两处得对上。
      // 模态与否显式说，省略只是「没说」
      'role': 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 写 -1 而不是整个不给：它是可滚动容器，某些浏览器会把可滚动区域自动塞进 Tab 序列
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
    }),

    // 键盘挂在这一列自己身上，不挂 content：同一份浮层里还有日历那张网格与时间列，
    // 它们各吃各的方向键，两个处理器挂同一个节点会互相抢
    getPresetGroupProps: () => normalize.element({
      ...parts['preset-group'].attrs,
      'role': 'listbox',
      'aria-label': label.presets,
      'aria-orientation': 'vertical',
      // 单选与否必须显式说，省略只是「没说」
      'aria-multiselectable': 'false',
      'aria-disabled': disabled ? 'true' : 'false',
      'hidden': presets.length === 0 || undefined,
      // 一条都没有时由列自己接住焦点——它是 role=listbox 且有名字
      'tabindex': presetAnchor == null ? 0 : -1,
      'onKeyDown': frame.presetGroupKeyDown,
    }),

    getPresetProps: ({ value: v }) => {
      const preset = presets.find(p => p.value === v)
      const presetDisabled = disabled || !!preset?.disabled
      // 快捷选项走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，选中只留行尾对号
      return normalize.element({
        ...parts.preset.attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        'role': 'option',
        // listbox 的选中语义是 aria-selected；未选中也要显式输出 false
        'aria-selected': preset?.selected ? 'true' : 'false',
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': presetDisabled ? 'true' : 'false',
        'data-value': v,
        'data-state': preset?.selected ? 'checked' : 'unchecked',
        'data-disabled': dataAttr(presetDisabled),
        // roving tabindex：只有落点那一条留在 Tab 序列内，其余靠方向键到达
        'tabindex': presetAnchor === v ? 0 : -1,
        // 按住的回执与写值同一道门：只读、逐条禁用都不进；Enter 写值收起后由展开态的 exit 松开
        ...press(`preset:${v}`, presetDisabled || readOnly),
        'onClick': () => frame.pickPreset(v),
      })
    },

    // 内嵌日历的挂载点，同时充当日历的根节点：日历自己的 root 部件在这里由它承担，
    // 状态标记照日历那份抄一遍，皮肤两边写法一致
    getCalendarProps: () => normalize.element({
      ...parts.calendar.attrs,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
    }),

    // 键盘在列上收口，选项只管声明自己。挂列不挂 content：同一份浮层里还有日历那张网格，
    // 它自己吃方向键，两个处理器挂同一个节点会互相抢
    getTimeColumnProps: ({ unit }) => normalize.element({
      ...parts['time-column'].attrs,
      'role': 'listbox',
      // unit 是内部枚举，直接当名字读屏就把标识符念出来了；名字走文案桶
      'aria-label': label[unit],
      'aria-orientation': 'vertical',
      // 单选与否必须显式说，省略只是「没说」
      'aria-multiselectable': 'false',
      'aria-disabled': disabled ? 'true' : 'false',
      'data-unit': unit,
      'hidden': !showTime || undefined,
      // 列里一格都没有时由列自己接住焦点——它是 role=listbox 且有名字，
      // 否则这一列连一个 Tab 停靠点都没有
      'tabindex': showTime && timeAnchorOf(unit) == null ? 0 : -1,
      'onKeyDown': (event: KeyboardEvent) => {
        frame.timeColumnKeyDown(event, {
          anchorIn: timeAnchorOf,
          onPick: option => pickTimeUnit(unit, option),
        })
      },
    }),

    getTimeItemProps: ({ unit, value: v }) => {
      const selected = showTime && time.selectedOf(unit) === v
      const itemDisabled = timeItemDisabled(unit, v)
      // 时间格同走 Collection Item 的 overlay 语境：选中只留行尾对号，不再上品牌淡底
      return normalize.element({
        ...parts['time-item'].attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        'role': 'option',
        'aria-selected': selected ? 'true' : 'false',
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': itemDisabled ? 'true' : 'false',
        'data-unit': unit,
        'data-value': v,
        // 与其余 role=option 组件同一套选中编码
        'data-state': selected ? 'checked' : 'unchecked',
        'data-disabled': dataAttr(itemDisabled),
        // roving tabindex：每列只有落点那一格留在 Tab 序列内，其余靠方向键到达
        'tabindex': timeAnchorOf(unit) === v ? 0 : -1,
        // 按住的回执与写值同一道门：只读、界外与作者判为不可用的格都不进
        ...press(`time-item:${unit}:${v}`, readOnly || itemDisabled),
        'onClick': () => pickTimeUnit(unit, v),
      })
    },

    // 浮层底部的操作区：作者往里放确认钮与「此刻」一类动作。它是 content 的子节点、排在面板主体之后，
    // 不在网格、时间列或快捷选项列的拥有关系里，方向键走不到；里面的按钮照常进 Tab 序列
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
    }),

    // showTime 的收口：选完日子与时间由它收浮层。面板里唯一的主要动作，走 Action Control 的 text solid 档
    // （与 Button 缺省同为品牌实心）；面板内部件不随字段尺寸档，钮取 xs（24 高的小号主钮）
    getConfirmTriggerProps: () => normalize.button({
      ...parts['confirm-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'solid',
      'data-xh-ink-surface': '',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'type': 'button',
      'hidden': !showTime || undefined,
      // 藏起的确认钮不接受按压；只读仍可收口，照有回执。Enter 在 keydown 即收起浮层，随后由展开态的 exit 松开
      ...press('confirm', !showTime),
      'onClick': () => send({ type: 'CLOSE', src: 'close-trigger' }),
    }),
  }
}
