/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { CalendarCellBaseState, CalendarCellProps, CalendarPeriod } from '../shared/calendar'
import type { CalendarRangePickerApi, CalendarRangePickerPress, CalendarRangePickerPressedKey, CalendarRangePickerSchema } from './calendar-range-picker.types'
import { createPressTracker, dataAttr, hasCommandModifier, isElement, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { PlainDate } from '@xihan-ui/core/date'
import { CALENDAR_RANGE_PICKER_EN_US } from '../locale/en-US'
import { calendarNavTarget, calendarPageMonths, createCalendarFrame, parseCalendarDate } from '../shared/calendar'
import { resolveTranslations } from '../shared/translations'
import { calendarRangePickerAnatomy } from './calendar-range-picker.anatomy'

const parts = calendarRangePickerAnatomy.build()

/** 触屏按住多久才算开始拖：更短的一下是轻点，留给页面滚动。 */
const TOUCH_DRAG_DELAY = 200

/** 一格在区间下的派生状态：骨架那份之上再加轨道四件与不合法标记。 */
interface RangeCellState extends CalendarCellBaseState {
  selected: boolean
  inRange: boolean
  rangePreview: boolean
  rangeStart: boolean
  rangeEnd: boolean
  invalid: boolean
}

/**
 * 读屏合成的指针事件：没有接触面，或是 1×1 且无压感的鼠标事件。
 * 这一路不走按下 / 松开那套拖动逻辑，交给随后的 click。
 */
function isVirtualPointer(event: PointerEvent): boolean {
  return (event.width === 0 && event.height === 0)
    || (event.width === 1 && event.height === 1 && event.pressure === 0 && event.detail === 0 && event.pointerType === 'mouse')
}

/** 把区间日历的机器状态与共享日历骨架投影成各部件属性：区间起点与预览、拖选的指针路、翻页与钻层、格子状态与按压通道。 */
export function connectCalendarRangePicker<T extends PropTypes>(
  service: Service<CalendarRangePickerSchema>,
  normalize: NormalizeProps<T>,
): CalendarRangePickerApi<T> {
  const { context, prop, send, scope, refs } = service
  const translations = resolveTranslations(CALENDAR_RANGE_PICKER_EN_US, prop('translations'))
  const frame = createCalendarFrame(service, calendarRangePickerAnatomy.name)
  const { periodAt, focusedValue, view, locale, disabled: calendarDisabled, readOnly } = frame

  const value = context.get('value')
  const isDateUnavailable = prop('isDateUnavailable')

  // —— 区间：起点、预览与可选范围 ——
  const rangeAnchor = context.get('rangeAnchor') ?? null
  const anchored = rangeAnchor != null
  const hovered = parseCalendarDate(context.get('hoveredValue'))
  const dragging = !!context.get('dragging')
  /**
   * 只改终点那一档的锚：activeIndex=1、还没有挑到一半的起点时，已落定的起点当锚。
   * 它不进 anchored：不挂文档级的松手监听，焦点离开网格也不就地收口，只影响这一下点选落在哪一端与预览。
   */
  const startAnchor = !anchored && prop('activeIndex') === 1 && value[0] ? (periodAt(value[0])?.start ?? null) : null
  /** 这一格落下去是只改终点：不早于锚。 */
  const endsFromStart = (v: string): boolean => {
    const period = periodAt(v)
    return startAnchor != null && !!period && period.start >= startAnchor
  }

  /**
   * 一个周期挡不挡得住落值：越过 min/max 任一边界即不可选（最终查询范围不能跑出边界），
   * 再交给作者的判定，顺带把区间起点递过去。
   */
  const blockedBy = (period: CalendarPeriod, rangeStart: string | null): boolean =>
    frame.boundsBlocked(period) || !!isDateUnavailable?.(period.start, rangeStart)

  /**
   * 起点落下后可挑的那一段：从起点向两侧走到最近的不可用周期为止。
   * 只在不许跨过不可用日、且作者真给了判定时才算；扫描以视窗跨度为界，不无限走下去。
   */
  const spanAround = (rangeStart: string | null): [string, string] | null => {
    // 没有起点、允许跨过不可用日，或作者没给不可用判定：不限制可挑的范围
    if (rangeStart == null || prop('allowNonContiguousRanges') || !isDateUnavailable)
      return null
    const origin = periodAt(rangeStart)
    // 起点不在任何周期里：无从算范围
    if (!origin)
      return null
    const limit = frame.visibleCount * calendarPageMonths(frame.granularity)
    const lower = parseCalendarDate(origin.start)!.subtract({ months: limit })
    const upper = parseCalendarDate(origin.end)!.add({ months: limit })
    let first = origin
    // 往前一个周期一个周期试，直到遇到不可用的周期或超出扫描界限
    for (;;) {
      const beforeStart = parseCalendarDate(first.start)!.subtract({ days: 1 })
      // 超出扫描界限：停
      if (PlainDate.compare(beforeStart, lower) < 0)
        break
      const prev = periodAt(beforeStart.toString())
      // 前面没有周期，或被挡住：到此为止
      if (!prev || blockedBy(prev, rangeStart))
        break
      first = prev
    }
    let last = origin
    // 往后一个周期一个周期试，直到遇到不可用的周期或超出扫描界限
    for (;;) {
      const afterEnd = parseCalendarDate(last.end)!.add({ days: 1 })
      // 超出扫描界限：停
      if (PlainDate.compare(afterEnd, upper) > 0)
        break
      const next = periodAt(afterEnd.toString())
      // 后面没有周期，或被挡住：到此为止
      if (!next || blockedBy(next, rangeStart))
        break
      last = next
    }
    return [first.start, last.end]
  }
  const currentSpan = spanAround(rangeAnchor)

  /** 一格可不可选。传入起点时按「假设已落下这个起点」来算——确认键落起点后紧接着要挪焦点。 */
  const unavailableFor = (v: string, rangeStart: string | null = rangeAnchor): boolean => {
    // 整张禁用：所有格子都不可选
    if (calendarDisabled)
      return true
    const period = periodAt(v)
    // 不在任何周期里：不可选
    if (!period)
      return true
    // 越界，或被作者判为不可用：不可选
    if (blockedBy(period, rangeStart))
      return true
    // 起点落下之后，这一格还得落在起点两侧的可挑范围内
    const span = rangeStart === rangeAnchor ? currentSpan : spanAround(rangeStart)
    return !!span && (period.start < span[0] || period.end > span[1])
  }
  const isUnavailable = (v: string): boolean => unavailableFor(v)

  /** 两端归一成周期后取外缘：五种粒度共用同一套预览算法。 */
  const bounds = (from: string, to: string): [PlainDate, PlainDate] | null => {
    const a = periodAt(from)
    const b = periodAt(to)
    // 两端有一端归不到周期：没有区间
    if (!a || !b)
      return null
    return a.start <= b.start
      ? [parseCalendarDate(a.start)!, parseCalendarDate(b.end)!]
      : [parseCalendarDate(b.start)!, parseCalendarDate(a.end)!]
  }
  // 已落定的两端；只填了一端时另一端是空串，解析成 null
  const committed: [CalendarPeriod | null, CalendarPeriod | null] = [
    value[0] ? periodAt(value[0]) : null,
    value[1] ? periodAt(value[1]) : null,
  ]
  /**
   * 此刻亮着的区间：挑到一半是「起点 → 悬停 / 聚焦」，否则是已落定的两端；
   * 只落了一端时把那一端当成首尾同一格的区间。
   */
  const highlighted = ((): [PlainDate, PlainDate] | null => {
    // 挑到一半：亮「起点 → 悬停（没有悬停就取聚焦日）」
    if (anchored)
      return bounds(rangeAnchor, hovered?.toString() ?? focusedValue)
    // 只改终点：悬停在锚之后的格子上时预览「起点 → 悬停」，其余时候仍亮已落定的区间
    if (hovered && endsFromStart(hovered.toString()))
      return bounds(startAnchor!, hovered.toString())
    const [a, b] = committed
    // 两端都已落定：亮整段
    if (a && b)
      return bounds(a.start, b.start)
    const only = a ?? b
    return only ? bounds(only.start, only.start) : null
  })()

  /** 校验失败：作者标了，或已落定的区间有一端落在界外 / 被判为不可用。 */
  const invalid = !!prop('invalid') || (!anchored && !!committed[0] && !!committed[1]
    && (blockedBy(committed[0], null) || blockedBy(committed[1], null)))

  // 一个周期是否整个落在亮着的区间之内
  const within = (period: CalendarPeriod): boolean => {
    // 没有亮着的区间：谁都不在内
    if (!highlighted)
      return false
    const start = parseCalendarDate(period.start)
    const end = parseCalendarDate(period.end)
    return !!start && !!end && PlainDate.compare(start, highlighted[0]) >= 0 && PlainDate.compare(end, highlighted[1]) <= 0
  }
  // 区间看两端之间，且不可用的格子不算在内
  const isSelected = (v: string): boolean => {
    const period = periodAt(v)
    return !!period && within(period) && !unavailableFor(v)
  }

  // 预览中：挑到一半，或只改终点那一档正悬停在锚之后
  const previewing = anchored || (!!hovered && endsFromStart(hovered.toString()))

  // 一格的派生状态：骨架那份之上加区间的选中、轨道、两端与预览
  const cellState = (item: CalendarCellProps): RangeCellState => {
    const base = frame.cellBaseState(item, unavailableFor(item.value))
    const { period } = base
    // 区间里不可用的格子不铺轨道：允许跨过不可用日时，轨道在它们那里断开
    const covered = !base.ownedElsewhere && !!period && within(period)
    const inRange = covered && !base.disabled
    const periodStart = parseCalendarDate(period?.start)
    const periodEnd = parseCalendarDate(period?.end)
    return {
      ...base,
      // 两端之间的格子都算选中，与 aria-selected 同一口径
      selected: inRange,
      inRange,
      rangePreview: inRange && previewing,
      // 两端也算 in-range
      rangeStart: inRange && !!(highlighted && periodStart && periodStart.equals(highlighted[0])),
      rangeEnd: inRange && !!(highlighted && periodEnd && periodEnd.equals(highlighted[1])),
      // 挑到一半时亮的是新区间，旧的不合法与否先不提
      invalid: invalid && !anchored && covered,
    }
  }

  // cell 与 cell-trigger 共用同一份状态标记，样式层两处一致
  const stateAttrs = (state: RangeCellState): Record<string, string | undefined> => ({
    'data-selected': dataAttr(state.selected),
    'data-disabled': dataAttr(state.disabled),
    'data-outside-month': dataAttr(state.outsideMonth),
    'data-today': dataAttr(state.isToday),
    'data-focus': dataAttr(state.focused),
    // 皮肤按视图分档：日视图的格是圆，周期视图的格铺满格宽
    'data-view': view,
    'data-in-range': dataAttr(state.inRange),
    'data-range-preview': dataAttr(state.rangePreview),
    'data-range-start': dataAttr(state.rangeStart),
    'data-range-end': dataAttr(state.rangeEnd),
    'data-invalid': dataAttr(state.invalid),
  })

  /**
   * 落起点后把焦点挪开一格，让键盘用户看得出这是在挑一段而不是挑一天：
   * 先试后一格，挑不了再试前一格，都挑不了就留在原地。
   */
  const focusBesideAnchor = (from: string, rangeStart: string): void => {
    const next = calendarNavTarget(from, 'day.next', locale, view)
    // 后一格能选：焦点挪过去
    if (!unavailableFor(next, rangeStart)) {
      frame.focusInGrid(next)
      return
    }
    const prev = calendarNavTarget(from, 'day.prev', locale, view)
    // 后一格不行，再试前一格
    if (!unavailableFor(prev, rangeStart))
      frame.focusInGrid(prev)
  }

  /** 确认键：选中聚焦日。只读与不可用的日子不认，禁用的日历整条不进来。 */
  const commit = (): void => {
    // 只读，或聚焦日选不了：确认键无效
    if (readOnly || unavailableFor(focusedValue))
      return
    const closesRange = anchored || endsFromStart(focusedValue)
    frame.selectAt(focusedValue)
    // 这一下只是落起点（还没收口）：焦点挪到旁边一格，提示这是在挑一段
    if (!closesRange)
      focusBesideAnchor(focusedValue, periodAt(focusedValue)!.start)
  }

  // 按压通道：真源是机器 context 里「正被按住的那一个」，七类可按部件各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 到界的翻页钮与到顶的标题是原生 disabled（不派 keydown / pointerdown），不可选的格子是 aria-disabled（照样派），
  // 这份事实一律随 PRESS.START 带给机器的守卫；整张禁用与只读由机器按 prop 自己判。
  // 格子那一路与拖选并存：触屏按下落起点时会释放指针捕获，抬起可能落在另一格上，
  // 格子的跟踪器因此把「任一格子按着」都算按住，抬起时由机器松开先前那一格
  const pressed = context.get('pressed')
  // 按压跟踪器：日期格那一路把「任一格子按着」都算按住
  const pressChannel = (key: CalendarRangePickerPressedKey, disabled: boolean): PressHandlers & { 'data-pressed': '' | undefined } => {
    const cell = key.startsWith('cell:')
    const handlers = createPressTracker({
      isPressed: () => {
        const current = context.get('pressed')
        return cell ? current != null && current.startsWith('cell:') : current === key
      },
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

  // —— 指针路：按下即落起点，松开在另一格上即落终点 ——
  const setPress = (press: CalendarRangePickerPress | null): void => refs.set('press', press)

  /**
   * 从这一格开始拖：起点落下，指针扫过的格子成为预览终点。
   * 只记聚焦日、不搬 DOM 焦点：按下那一下浏览器自己会把焦点落到这一格上，
   * 抢在它前面用脚本聚焦会让浏览器把这次落焦当成键盘来的、画出一圈环
   */
  const startDrag = (v: string): void => {
    send({ type: 'DRAG.SET', dragging: true })
    frame.selectAt(v)
    frame.focusAt(v)
  }

  /** 按在了已落定区间的哪一端上：拖它就是改这一端。 */
  const committedEndOf = (v: string): string | null => {
    const [a, b] = committed
    // 区间没落定完整，或校验失败：没有可拖的端点
    if (!a || !b || invalid)
      return null
    const period = periodAt(v)
    // 按在起点那一端：拖它就是改起点，终点当锚
    if (period?.start === a.start)
      return b.start
    // 按在终点那一端：拖它就是改终点，起点当锚
    if (period?.start === b.start)
      return a.start
    return null
  }

  // 指针按下：先清掉上一下的记录，再按状态决定角色——收尾落终点、拖端点改区间、落起点（触屏要等一下才起拖）
  const pressDown = (v: string, event: PointerEvent, outsideMonth: boolean): void => {
    // 每一下按下都从头记：上一下若没等到 click（拖出格子松手），旧账不能留到这一下
    setPress(null)
    // 整张禁用、当前层级点格子是往下钻而不是选中、非主键，或读屏合成的虚拟指针：不处理
    if (calendarDisabled || frame.zoomIn || event.button !== 0 || isVirtualPointer(event))
      return
    // 只读，或这一格选不了：不处理
    if (readOnly || unavailableFor(v))
      return
    // 触屏会把指针捕获在按下的那一格上，松开捕获手指扫过别的格子才收得到进入事件
    const target = event.target
    // 触屏的指针捕获还在这一格上：放掉它，手指扫过别的格子才收得到进入事件
    if (isElement(target) && 'hasPointerCapture' in target && target.hasPointerCapture(event.pointerId))
      target.releasePointerCapture(event.pointerId)
    // 起点已在（挑到一半，或只改终点那一档）：这一下是收尾，松手时落终点
    if (anchored || startAnchor != null) {
      setPress({ value: v, role: 'end', timer: null })
      return
    }
    // 按在已选区间的一端上：拖动即改写这一端，起点换成另一端
    const other = committedEndOf(v)
    // 确实按在已选区间的端点上：另一端当起点重新拖
    if (other != null) {
      send({ type: 'RANGE.ANCHOR', value: other })
      send({ type: 'DRAG.SET', dragging: true })
      // 端点落在邻月里时同样不翻页，不然拖动一开始格子就从指针底下挪走了
      frame.focusAt(v, { keepVisible: outsideMonth })
      setPress({ value: v, role: 'boundary', timer: null })
      return
    }
    // 邻月的日子按下就会翻页，指针原地不动也会压到另一格上：起点等松手再落，不从这里起拖
    if (outsideMonth) {
      setPress({ value: v, role: 'anchor', timer: null, pending: true })
      return
    }
    // 触屏先等一下再拖：更短的一下是轻点，也可能是想滚页面
    if (event.pointerType === 'touch') {
      const timer = scope.getWin().setTimeout(() => {
        const press = refs.get('press')
        // 计时到点时仍是这一次按下（没松手、没换格）才起拖
        if (press?.value === v && press.timer === timer) {
          setPress({ value: v, role: 'anchor', timer: null })
          startDrag(v)
        }
      }, TOUCH_DRAG_DELAY)
      setPress({ value: v, role: 'anchor', timer })
      return
    }
    setPress({ value: v, role: 'anchor', timer: null })
    startDrag(v)
  }

  // 指针松开：与按下的记录对上才处理，决定是落终点、从端点重新挑，还是只结束拖动
  const pressUp = (v: string): void => {
    const press = refs.get('press')
    // 没有按下记录：不处理
    if (!press)
      return
    // 按下与松开落在同一格时随后会冒一个 click，那一下不再处理；拖到别格松开不会有 click
    setPress(press.value === v ? { ...press, timer: null, handled: true } : null)
    // 只读：只清记录，不改值
    if (readOnly)
      return
    if (press.timer != null || press.pending) {
      // 起点还没落：触屏轻点抢在延时前抬手，或按的是邻月的日子；同一格松开才算，按普通点选处理
      if (press.timer != null)
        scope.getWin().clearTimeout(press.timer)
      if (press.value === v && !unavailableFor(v)) {
        frame.selectAt(v)
        frame.focusInGrid(v)
      }
      return
    }
    // 这一格选不了：结束拖动，不落终点
    if (unavailableFor(v)) {
      send({ type: 'DRAG.SET', dragging: false })
      return
    }
    // 在已选区间的端点上按下又原地松开：从这一端重新开始挑
    if (press.role === 'boundary' && press.value === v) {
      send({ type: 'RANGE.ANCHOR', value: periodAt(v)?.start ?? v })
      send({ type: 'DRAG.SET', dragging: false })
      return
    }
    // 落起点的那一下原地松开不算收尾；拖到别的格子松手、或第二下按下再松开都收尾。
    // 拖到的那一格必须是指针真扫进去过的：按下那一刻网格换了页，
    // 指针原地没动却压在了另一格上，那一格不算
    const reachedHere = press.value === v || context.get('hoveredValue') === v
    // 起点已在（或这次按下就是收尾）、指针确实扫到这一格，且不是落起点那一格原地松开：落终点
    if ((anchored || press.role === 'end') && reachedHere && !(press.role === 'anchor' && press.value === v)) {
      frame.selectAt(v)
      frame.focusInGrid(v)
      return
    }
    // 其余情形：只结束拖动
    send({ type: 'DRAG.SET', dragging: false })
  }

  // 标题栏的翻页钮与年月钮随尺寸档：lg 升到 sm，其余保持 xs；日期格的圆由皮肤按档取尺
  const actionSize = prop('size') === 'lg' ? 'sm' : 'xs'
  return {
    value,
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
    rangeAnchor,
    dragging,
    isSelected,
    isUnavailable,
    canGoPrev: frame.canGoPrev,
    canGoNext: frame.canGoNext,
    canGoPrevYear: frame.canGoPrevYear,
    canGoNextYear: frame.canGoNextYear,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    select: v => frame.selectAt(v),
    setRangeAnchor: next => send({ type: 'RANGE.ANCHOR', value: next == null ? null : (periodAt(next)?.start ?? next) }),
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
      ...pressChannel('prev-year', !frame.canGoPrevYear),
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
      ...pressChannel('prev', !frame.canGoPrev),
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
      ...pressChannel('next', !frame.canGoNext),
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
      ...pressChannel('next-year', !frame.canGoNextYear),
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
      ...pressChannel(`heading-year:${frame.panelOf(panel).index}`, !frame.canZoomOutYear),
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
      ...pressChannel(`heading-month:${frame.panelOf(panel).index}`, !frame.canZoomOutMonth),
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
      // 三条状态都显式给，不省略。区间两端之间的格子都算选中，网格因此恒报可多选
      'aria-multiselectable': 'true',
      'aria-disabled': calendarDisabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'data-disabled': dataAttr(calendarDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-dragging': dataAttr(dragging),
      'onKeyDown': (event: KeyboardEvent) => frame.gridKeyDown(event, {
        onCommit: commit,
        // 网格键盘的补充处理：Esc 撤掉挑到一半的起点，Tab 离开网格前把挑到一半的区间收口
        onKeyDown: (e) => {
          // 撤掉挑到一半的起点，原来的区间原样还在。不拦默认行为：外层浮层照常收起
          if (e.key === 'Escape') {
            // 有挑到一半的起点才撤；没有就什么都不做
            if (anchored)
              send({ type: 'RANGE.ANCHOR', value: null })
            return
          }
          // 焦点要离开网格：挑到一半的区间就地收口，不让起点悬在那儿。按住不放只算一次
          if (e.key === 'Tab' && anchored && !e.repeat && !hasCommandModifier(e))
            send({ type: 'RANGE.COMMIT' })
        },
      }),
      // 挂在网格上而非格子上：格子间挪动会成对发 pointerleave/pointerenter，预览会闪。
      // 起点已落下时留住预览：指针出去了，轨道停在它最后扫过的那一格
      'onPointerLeave': () => {
        // 起点还没落：指针离开网格时清预览；起点已落则留住预览
        if (!anchored)
          send({ type: 'HOVER.CLEAR' })
      },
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

    // 格子的可交互层：补读屏用的完整日期（今天、区间端点另有前缀），指针路负责拖选，键盘与点击走共享的格子点击逻辑
    getCellTriggerProps: (item) => {
      const state = cellState(item)
      const { period } = state
      // 补一句完整日期给读屏；解析不出日期时不写
      let label = frame.dateLabel(state.date, period)
      // 今天的格子：读屏标签带上「今天」的说法
      if (label != null && state.isToday)
        label = translations.todayDate(label)
      // 已落定区间的两端多念一遍整段起止，读屏用户不必逐格探
      const [a, b] = committed
      // 这一格是已落定区间的某一端：读屏标签前加上整段起止
      if (label != null && !anchored && a && b && period && (period.start === a.start || period.start === b.start)) {
        const startLabel = frame.dateLabel(parseCalendarDate(a.start), a)
        const endLabel = frame.dateLabel(parseCalendarDate(b.start), b)
        // 起止两端都能读出日期才加
        if (startLabel != null && endLabel != null)
          label = `${translations.selectedRange(startLabel, endLabel)}, ${label}`
      }
      // 聚焦格上提示这一下是在开始挑一段、还是在收尾
      const prompt = state.focused && !readOnly && !state.disabled
        ? (anchored || endsFromStart(item.value) ? translations.finishRangeSelectionPrompt : translations.startRangeSelectionPrompt)
        : undefined
      // 格子按 ISO 键记按住的那一格；不可选（越界 / 作者判定不可用）的格子不进，只读由机器按 prop 挡。
      // 指针的按下 / 抬起先过跟踪器（触屏投影按压面）再走拖选那一路，两者互不打断
      const cellKey: CalendarRangePickerPressedKey = `cell:${item.value}`
      const cellPress = pressChannel(cellKey, state.disabled)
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
        'aria-invalid': state.invalid ? 'true' : undefined,
        'aria-label': label,
        'aria-description': prompt,
        // roving tabindex：整张网格只有聚焦日那一格留在 Tab 序列内
        'tabindex': state.focused ? 0 : -1,
        'data-pressed': dataAttr(pressed === cellKey),
        'onKeyDown': cellPress.onKeyDown,
        'onKeyUp': cellPress.onKeyUp,
        'onBlur': cellPress.onBlur,
        'onPointerCancel': cellPress.onPointerCancel,
        'onClick': () => frame.cellClick(item, state, {
          // 指针那一路已在按下 / 松开时落定，click 只剩键盘与读屏合成的那一下
          beforeClick: () => {
            const press = refs.get('press')
            // 指针那一路已在按下 / 松开时处理过：清掉标记，这次 click 不再重复处理
            if (press?.handled) {
              setPress(null)
              return true
            }
            return false
          },
          onSelect: () => frame.selectAt(item.value),
        }),
        'onPointerDown': (event: PointerEvent) => {
          cellPress.onPointerDown(event)
          pressDown(item.value, event, state.outsideMonth)
        },
        'onPointerUp': () => {
          cellPress.onPointerUp()
          pressUp(item.value)
        },
        // 不可用的格子获得焦点也记锚点，方向键据此起步。
        // 邻月的格子只记聚焦日不翻页：翻了页格子会从指针底下挪走，松开那一下就压在另一格上；
        // 翻页由松开 / click 里的 focusInGrid 做
        'onFocus': () => frame.focusAt(item.value, { keepVisible: state.outsideMonth }),
        // 触屏只在拖动中才跟着手指走预览：轻扫过去是在滚页面
        'onPointerEnter': (event: PointerEvent) => {
          // 悬停预览：整张或这一格不可用时不记；触屏只在拖动中才跟着走
          if (!calendarDisabled && !state.disabled && (event.pointerType !== 'touch' || dragging))
            send({ type: 'HOVER.SET', value: item.value })
        },
        // 触屏按住开始拖时不弹出上下文菜单
        'onContextMenu': (event: MouseEvent) => {
          // 拖选中：阻止触屏长按弹出上下文菜单
          if (dragging)
            event.preventDefault()
        },
      })
    },
  }
}
