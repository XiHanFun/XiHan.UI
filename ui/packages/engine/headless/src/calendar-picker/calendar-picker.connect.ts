/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { CalendarCellBaseState, CalendarCellProps, CalendarPeriod } from '../shared/calendar'
import type { CalendarPickerApi, CalendarPickerPressedKey, CalendarPickerSchema } from './calendar-picker.types'
import { dataAttr, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { CALENDAR_PICKER_EN_US } from '../locale/en-US'
import { createCalendarFrame } from '../shared/calendar'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { calendarPickerAnatomy } from './calendar-picker.anatomy'
import { calendarPickerMaxSelected } from './calendar-picker.machine'

const parts = calendarPickerAnatomy.build()

/** 把日历选择器的机器状态与共享日历骨架投影成各部件属性：选中与聚焦日、翻页与钻层、网格键盘、格子状态与按压通道。 */
export function connectCalendarPicker<T extends PropTypes>(
  service: Service<CalendarPickerSchema>,
  normalize: NormalizeProps<T>,
): CalendarPickerApi<T> {
  const { context, prop, send } = service
  const translations = resolveTranslations(CALENDAR_PICKER_EN_US, prop('translations'))
  const frame = createCalendarFrame(service, calendarPickerAnatomy.name)
  const { periodAt, focusedValue, view, disabled: calendarDisabled, readOnly } = frame

  const multiple = prop('multiple') === true
  const maxSelected = calendarPickerMaxSelected(prop('maxSelected'), multiple)
  const value = context.get('value')
  const isDateUnavailable = prop('isDateUnavailable')
  const invalid = !!prop('invalid')

  /** 一个周期挡不挡得住落值：越过 min/max 任一边界即不可选，再交给作者的判定。 */
  const blockedBy = (period: CalendarPeriod): boolean =>
    frame.boundsBlocked(period) || !!isDateUnavailable?.(period.start)

  const selectedStarts = value
    .map(v => periodAt(v)?.start)
    .filter((v): v is string => v != null)
  const isSelected = (v: string): boolean => {
    const period = periodAt(v)
    return !!period && selectedStarts.includes(period.start)
  }
  /** 多选已到上限：没选中的格子加不进去，选中的仍能点掉。 */
  const full = maxSelected != null && value.length >= maxSelected

  /** 一格可不可选：界外或作者判定不可用。禁用的日历下恒不可选。选没选满与它无关，另由 blockedByLimit 管。 */
  const isUnavailable = (v: string): boolean => {
    // 整张禁用：所有格子都不可选
    if (calendarDisabled)
      return true
    const period = periodAt(v)
    return !period || blockedBy(period)
  }

  /** 选满之后没选中的格子加不进去；点掉选中的那一下照常。 */
  const blockedByLimit = (v: string): boolean => {
    // 没选满：谁都不挡
    if (!full)
      return false
    const period = periodAt(v)
    return !!period && !selectedStarts.includes(period.start)
  }

  /** 这一格此刻按下去能不能改值：格子的禁用面、点击与确认键都按它。 */
  const cannotPick = (v: string): boolean => isUnavailable(v) || blockedByLimit(v)

  /** 一格的派生状态：骨架那份之上加选中。 */
  const cellState = (item: CalendarCellProps): CalendarCellBaseState & { selected: boolean } => {
    const base = frame.cellBaseState(item, cannotPick(item.value))
    return {
      ...base,
      selected: !base.ownedElsewhere && !!base.period && selectedStarts.includes(base.period.start),
    }
  }

  // cell 与 cell-trigger 共用同一份状态标记，样式层两处一致
  const stateAttrs = (state: ReturnType<typeof cellState>): Record<string, string | undefined> => ({
    'data-selected': dataAttr(state.selected),
    'data-disabled': dataAttr(state.disabled),
    'data-outside-month': dataAttr(state.outsideMonth),
    'data-today': dataAttr(state.isToday),
    'data-focus': dataAttr(state.focused),
    // 皮肤按视图分档：日视图的格是圆，周期视图的格铺满格宽
    'data-view': view,
  })

  // 按压通道：真源是机器 context 里「正被按住的那一个」，七类可按部件各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 到界的翻页钮与到顶的标题是原生 disabled（不派 keydown / pointerdown），不可选的格子是 aria-disabled（照样派），
  // 这份事实一律随 PRESS.START 带给机器的守卫；整张禁用与只读由机器按 prop 自己判
  const pressed = context.get('pressed')
  const press = (key: CalendarPickerPressedKey, disabled: boolean): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressed === key,
    isPressed: () => context.get('pressed') === key,
    start: () => send({ type: 'PRESS.START', key, disabled }),
    end: () => send({ type: 'PRESS.END', key }),
  })

  /** 确认键：选中聚焦日。只读与不可用的日子不认，禁用的日历整条不进来。 */
  const commit = (): void => {
    // 只读，或聚焦日选不了：确认键无效
    if (readOnly || cannotPick(focusedValue))
      return
    frame.selectAt(focusedValue)
  }

  // 标题栏的翻页钮与年月钮随尺寸档：lg 升到 sm，其余保持 xs；日期格的圆由皮肤按档取尺
  const actionSize = prop('size') === 'lg' ? 'sm' : 'xs'
  return {
    value,
    multiple,
    maxSelected,
    focusedValue,
    panels: frame.panels,
    visibleMonth: { year: frame.grid.year, month: frame.grid.month, startValue: frame.grid.startValue },
    weeks: frame.grid.weeks,
    rows: frame.grid.rows,
    periods: frame.grid.periods,
    weekDays: frame.weekDays,
    headingLabel: frame.grid.headingLabel,
    granularity: frame.granularity,
    activeView: view,
    headingOrder: frame.headingOrder,
    canZoomOutYear: frame.canZoomOutYear,
    canZoomOutMonth: frame.canZoomOutMonth,
    disabled: calendarDisabled,
    readOnly,
    invalid,
    isSelected,
    isUnavailable,
    canGoPrev: frame.canGoPrev,
    canGoNext: frame.canGoNext,
    canGoPrevYear: frame.canGoPrevYear,
    canGoNextYear: frame.canGoNextYear,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    select: v => frame.selectAt(v),
    focus: frame.focusAt,
    setActiveView: next => send({ type: 'VIEW.SET', activeView: next }),
    goToPrevMonth: () => frame.stepMonth(-1),
    goToNextMonth: () => frame.stepMonth(1),
    goToPrevYear: () => frame.stepYear(-1),
    goToNextYear: () => frame.stepYear(1),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-size': prop('size'),
      'data-disabled': dataAttr(calendarDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
    }),

    // 翻月是单体控件，用原生 disabled（不可聚焦、不进 Tab 序列）；日期格子才用 aria-disabled。
    // 可及名字按当前视图取 translations；作者在按钮上写了名字时以作者的为准
    // 快速翻年：与上下一页同一副长相，只是步子大。两个都是可选部件，不写即不渲染
    getPrevYearTriggerProps: () => normalize.button({
      ...parts['prev-year-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': translations.prevYearTrigger(view),
      // 定尺的图标钮（日期翻页按钮）：接 Action Control icon 档、ghost 形态、xs 档正方盒（--xh-control-action-size），
      // 悬停 / 按下 / 禁用面、按压换底、粗指针热区由家族给
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'disabled': !frame.nativeNav.canGoPrevYear || undefined,
      'data-disabled': dataAttr(!frame.canGoPrevYear),
      ...press('prev-year', !frame.canGoPrevYear),
      'onClick': () => frame.stepYear(-1),
    }),

    getPrevTriggerProps: () => normalize.button({
      ...parts['prev-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': translations.prevTrigger(view),
      // 定尺的图标钮（日期翻页按钮）：接 Action Control icon 档、ghost 形态、xs 档正方盒（--xh-control-action-size），
      // 悬停 / 按下 / 禁用面、按压换底、粗指针热区由家族给
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'disabled': !frame.nativeNav.canGoPrev || undefined,
      'data-disabled': dataAttr(!frame.canGoPrev),
      ...press('prev', !frame.canGoPrev),
      'onClick': () => frame.stepMonth(-1),
    }),

    getNextTriggerProps: () => normalize.button({
      ...parts['next-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': translations.nextTrigger(view),
      // 定尺的图标钮（日期翻页按钮）：接 Action Control icon 档、ghost 形态、xs 档正方盒（--xh-control-action-size），
      // 悬停 / 按下 / 禁用面、按压换底、粗指针热区由家族给
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'disabled': !frame.nativeNav.canGoNext || undefined,
      'data-disabled': dataAttr(!frame.canGoNext),
      ...press('next', !frame.canGoNext),
      'onClick': () => frame.stepMonth(1),
    }),

    getNextYearTriggerProps: () => normalize.button({
      ...parts['next-year-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': translations.nextYearTrigger(view),
      // 定尺的图标钮（日期翻页按钮）：接 Action Control icon 档、ghost 形态、xs 档正方盒（--xh-control-action-size），
      // 悬停 / 按下 / 禁用面、按压换底、粗指针热区由家族给
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'disabled': !frame.nativeNav.canGoNextYear || undefined,
      'data-disabled': dataAttr(!frame.canGoNextYear),
      ...press('next-year', !frame.canGoNextYear),
      'onClick': () => frame.stepYear(1),
    }),

    // 标题是网格的可及名字来源
    getHeadingProps: (panel = {}) => normalize.element({
      ...parts.heading.attrs,
      // 每个面板一份 id：两张网格各由自己那行标题命名，读屏才报得出这是哪个月那张
      'id': frame.headingId(panel.index),
      'data-index': frame.panelOf(panel).index,
      'data-view': view,
    }),

    // 标题里的年与月各是一个钮，点它钻上一层。两个都是可选部件：只写 heading 就是从前那条不可点的路。
    // 用原生 disabled 而不是 aria-disabled：它们是单体控件，到顶了就该退出 Tab 序列
    getHeadingYearTriggerProps: (panel = {}) => normalize.button({
      ...parts['heading-year-trigger'].attrs,
      'type': 'button',
      // 可点的标题（日期翻页按钮同族）：接 Action Control text 档、ghost 形态、xs 档高；悬停与按下只换底，字色保持标题色
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'data-index': frame.panelOf(panel).index,
      'data-view': view,
      'disabled': !frame.nativeNav.canZoomOutYear || undefined,
      'data-disabled': dataAttr(!frame.canZoomOutYear),
      ...press(`heading-year:${frame.panelOf(panel).index}`, !frame.canZoomOutYear),
      // 点标题里的年份：钻到年层
      'onClick': () => {
        // 已经到顶（不能再往上钻）时点了不动
        if (frame.canZoomOutYear)
          frame.zoomTo('year')
      },
    }),

    getHeadingMonthTriggerProps: (panel = {}) => normalize.button({
      ...parts['heading-month-trigger'].attrs,
      'type': 'button',
      // 可点的标题（日期翻页按钮同族）：接 Action Control text 档、ghost 形态、xs 档高；悬停与按下只换底，字色保持标题色
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': actionSize,
      'data-index': frame.panelOf(panel).index,
      'data-view': view,
      // 日与周视图以月为容器；其余层收起而不是卸载，钻回来时要原地复现
      'hidden': !frame.canZoomOutMonth || undefined,
      'disabled': !frame.nativeNav.canZoomOutMonth || undefined,
      'data-disabled': dataAttr(!frame.canZoomOutMonth),
      ...press(`heading-month:${frame.panelOf(panel).index}`, !frame.canZoomOutMonth),
      // 点标题里的月份：钻到月层
      'onClick': () => {
        // 当前层级不以月为容器、不能再往上钻时点了不动
        if (frame.canZoomOutMonth)
          frame.zoomTo('month')
      },
    }),

    // 键盘全在 grid 上收口，格子只管声明自己
    getGridProps: (panel = {}) => normalize.element({
      ...parts.grid.attrs,
      'role': 'grid',
      'aria-labelledby': frame.headingId(panel.index),
      'data-index': frame.panelOf(panel).index,
      // 皮肤按它换排布：日视图铺七列周行，其余周期按 CALENDAR_PERIOD_COLUMNS 一行几格
      'data-view': view,
      // 三条状态都显式给，不省略
      'aria-multiselectable': multiple ? 'true' : 'false',
      'aria-disabled': calendarDisabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'data-disabled': dataAttr(calendarDisabled),
      'data-readonly': dataAttr(readOnly),
      'onKeyDown': (event: KeyboardEvent) => frame.gridKeyDown(event, { onCommit: commit }),
    }),

    getGridHeadProps: () => normalize.element({
      ...parts['grid-head'].attrs,
      role: 'rowgroup',
    }),

    getGridBodyProps: () => normalize.element({
      ...parts['grid-body'].attrs,
      role: 'rowgroup',
    }),

    // 日视图里是表头行与周行，周期视图里是一行周期格；皮肤按 data-view 换列数
    getWeekRowProps: () => normalize.element({
      ...parts['week-row'].attrs,
      'role': 'row',
      'data-view': view,
    }),

    // 周序号格：在 role=grid 里，一行的标号语义上就是这一行的表头
    getWeekNumberProps: ({ value: v }) => normalize.element({
      ...parts['week-number'].attrs,
      'role': 'rowheader',
      [ITEM_VALUE_ATTR]: v,
      // 它只是标号，不是可选的格子；读屏念行时带上它即可，不必单独停留
      'aria-hidden': true,
    }),

    getWeekNumberText: ({ value: v }) => frame.weekNumberText(v),

    getWeekDayProps: (day) => {
      const meta = frame.weekDays[day.value]
      return normalize.element({
        ...parts['week-day'].attrs,
        'role': 'columnheader',
        // 可见文本是缩写，读屏念全称
        'aria-label': meta?.long,
        [ITEM_VALUE_ATTR]: day.value,
      })
    },

    getCellProps: (item) => {
      const state = cellState(item)
      return normalize.element({
        ...parts.cell.attrs,
        ...stateAttrs(state),
        [ITEM_VALUE_ATTR]: item.value,
        // 表格语义留在 cell 上；能点能聚焦的是它里面的 cell-trigger
        'role': 'gridcell',
        // aria-selected 是 gridcell 的属性，选中态标在这一层
        'aria-selected': state.selected ? 'true' : 'false',
      })
    },

    // 格子的可交互层：补读屏用的完整日期（今天另加前缀），点击按当前层级选中或往下钻，聚焦时记下聚焦日
    getCellTriggerProps: (item) => {
      const state = cellState(item)
      // 补一句完整日期给读屏；解析不出日期时不写
      let label = frame.dateLabel(state.date, state.period)
      // 今天的格子：读屏标签带上「今天」的说法
      if (label != null && state.isToday)
        label = translations.todayDate(label)
      return normalize.element({
        ...parts['cell-trigger'].attrs,
        ...stateAttrs(state),
        // 导航与选中都以此为格子身份；翻月后靠它在活 DOM 里找回落点
        [ITEM_VALUE_ATTR]: item.value,
        'role': 'button',
        // 日历格是定尺的动作控件（格状当前）：接 Action Control text 档、ghost 形态、xs 档高，悬停 / 按下 / 禁用面、
        // 按压换底由家族给；日视图是 24 见方的圆，周期视图铺满格宽（皮肤按 data-view 分档）
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'xs',
        // 禁用标在 trigger 上，焦点落的是它；选中态由外层 gridcell 报
        // 一律 aria-disabled 不用原生 disabled：不可用的日子仍要能当方向键起点
        'aria-disabled': state.disabled ? 'true' : 'false',
        'aria-label': label,
        // roving tabindex：整张网格只有聚焦日那一格留在 Tab 序列内
        'tabindex': state.focused ? 0 : -1,
        // 格子按 ISO 键记按住的那一格；不可选（越界 / 作者判定不可用）的格子不进，只读由机器按 prop 挡
        ...press(`cell:${item.value}`, state.disabled),
        'onClick': () => frame.cellClick(item, state, { onSelect: () => frame.selectAt(item.value) }),
        // 不可用的格子获得焦点也记锚点，方向键据此起步
        // 邻月的格子：按下那一刻浏览器把焦点落上来，只记聚焦日不翻页——
        // 翻了页格子会从指针底下挪走，click 就落不到它身上；翻页由 click 里的 focusInGrid 做
        'onFocus': () => frame.focusAt(item.value, { keepVisible: state.outsideMonth }),
      })
    },
  }
}
