/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 日历连接层的共同骨架：面板铺排、翻页边界、钻层、焦点搬运与格子的基础状态。
// 它只算值、只给动作，不产出任何 DOM 属性——属性字典由两个组件各自的 connect 写，
// 门禁按「哪份 connect 发了哪些属性」逐组件对账，属性得写在组件自己那份文件里。

import type { Service } from '@xihan-ui/core'
import type { WeekStart } from '@xihan-ui/core/date'
import type { CalendarPeriod, CalendarView, CalendarWeekDay } from './grid'
import type { CalendarBaseSchema } from './machine-base'
import type { CalendarCellProps, CalendarPanel } from './types'
import { resolveLocale } from '@xihan-ui/core'
import { createDateFormatter, endOfMonth, getLocalTimeZone, PlainDate, startOfMonth, today } from '@xihan-ui/core/date'
import { disabledByFieldset } from '../dom/fieldset-disabled'
import { clampIndex } from '../number'
import {
  buildMonthGrid,
  buildPeriodGrid,
  buildWeekDays,
  calendarDrillAnchor,
  calendarHeadingPieces,
  calendarNavFromKey,
  calendarNavTarget,
  calendarPageMonths,
  calendarPeriodOf,
  calendarPeriodStart,
  calendarWeekListedIn,
  calendarWeekStart,
  calendarZoomIn,
  parseCalendarDate,
  visibleCountOf,
} from './grid'

/** 两个日历组件的部件名完全相同，皮肤只按 scope 区分；各自的解剖以此类型标注，保证不漂移。 */
export type CalendarPart
  = | 'root'
    | 'header'
    | 'prev-year-trigger'
    | 'prev-trigger'
    | 'next-trigger'
    | 'next-year-trigger'
    | 'heading'
    | 'heading-year-trigger'
    | 'heading-month-trigger'
    | 'grid'
    | 'grid-head'
    | 'week-day'
    | 'grid-body'
    | 'week-row'
    | 'week-number'
    | 'cell'
    | 'cell-trigger'

/** 一格与选择模型无关的派生状态。连接层每帧按作者声明现算，不留任何缓存。 */
export interface CalendarCellBaseState {
  date: PlainDate | null
  period: CalendarPeriod | null
  panel: CalendarPanel
  /** 认领这一天的是并排的另一张面板：这一张只显示日号，选中与区间都不画。 */
  ownedElsewhere: boolean
  disabled: boolean
  outsideMonth: boolean
  isToday: boolean
  focused: boolean
}

/** 网格上按键的分派结果：骨架接走的键已 preventDefault，其余交回给选择模型。 */
export interface CalendarGridKeyOptions {
  /** 确认键（Enter / Space）：已钻到目标粒度时怎么落值；还没钻到时骨架自己往下钻，不调用它。 */
  onCommit: () => void
  /** 方向键与确认键之外的按键交给选择模型（区间的 Escape / Tab）。 */
  onKeyDown?: (event: KeyboardEvent) => void
}

export interface CalendarCellClickOptions {
  /** click 前的拦截：返回 true 表示这一下已由指针路处理，click 不再落值。 */
  beforeClick?: () => boolean
  /** 点击落值：已钻到目标粒度、非只读且可用时调用。 */
  onSelect: () => void
}

/** 骨架对外露出的那一面：算好的值与导航动作，两个组件的 connect 据此写属性。 */
export interface CalendarFrame {
  locale: string
  /** 网格实际的周首日：firstDayOfWeek 给了按它，否则按 locale。Home / End 与表头都按它走。 */
  weekStart: WeekStart
  disabled: boolean
  readOnly: boolean
  min: PlainDate | null
  max: PlainDate | null
  /** 聚焦日三路收口后的落点。 */
  anchor: PlainDate
  focusedValue: string
  todayValue: string
  granularity: CalendarView
  view: CalendarView
  /** 钻回选择粒度的下一站；非空即「点一格是往下钻，不是选中」。 */
  zoomIn: CalendarView | null
  visibleCount: number
  visibleStart: PlainDate
  panels: CalendarPanel[]
  grid: CalendarPanel
  weekDays: CalendarWeekDay[]
  headingOrder: readonly ('year' | 'month')[]
  /** 哪一格算「聚焦的那一格」：粗粒度视图里是聚焦日所在那段的第一天。 */
  focusedCell: string
  canGoPrev: boolean
  canGoNext: boolean
  canGoPrevYear: boolean
  canGoNextYear: boolean
  canZoomOutYear: boolean
  canZoomOutMonth: boolean
  /**
   * 同上六项，给翻页、钻上去那几颗按钮的原生 disabled 用：不算只因原生 fieldset 的那份禁用。
   * 那时按钮已由浏览器经 fieldset 停用，撤掉 fieldset 当场恢复；Portal 出去的面板不在 fieldset 里，不该用这一份。
   */
  nativeNav: Pick<CalendarFrame, 'canGoPrev' | 'canGoNext' | 'canGoPrevYear' | 'canGoNextYear' | 'canZoomOutYear' | 'canZoomOutMonth'>
  periodAt: (value: string, unit?: CalendarView) => CalendarPeriod | null
  /** 一个周期是否越过 min/max 任一边界（最终查询范围不能跑出边界）。 */
  boundsBlocked: (period: CalendarPeriod) => boolean
  panelOf: (item: { index?: number }) => CalendarPanel
  /** 面板各自的标题 id。首个面板沿用原来那一份，旧标记不受影响。 */
  headingId: (index?: number) => string
  /** 完整日期文案（日视图）或周期标签（粗粒度），给读屏用；解析不出时为 undefined。 */
  dateLabel: (date: PlainDate | null, fallback: CalendarPeriod | null) => string | undefined
  /** 这一行该显示的周序号文字；解析不了给空串，让它只占住列宽。 */
  weekNumberText: (value: string) => string
  /**
   * 格子拿到焦点时把聚焦日记下来；机器还没挂载就丢掉。
   * keepVisible：只记落点、视窗不动——邻月的格子被指针按住时用，翻页留给选中那一下。
   */
  focusAt: (value: string, options?: { keepVisible?: boolean }) => void
  /** 网格内的用户操作专用：连带把 DOM 焦点搬到落点那一格。 */
  focusInGrid: (value: string) => void
  stepMonth: (amount: 1 | -1) => void
  stepYear: (amount: 1 | -1) => void
  zoomTo: (view: CalendarView) => void
  drillInto: (value: string, next: CalendarView) => void
  /** 选中一格：五种粒度都只把周期首日交给选择状态机。 */
  selectAt: (value: string) => void
  cellBaseState: (item: CalendarCellProps, disabled: boolean) => CalendarCellBaseState
  /** 网格上的键盘分派：方向键搬焦点、确认键钻层或落值，其余交回。 */
  gridKeyDown: (event: KeyboardEvent, options: CalendarGridKeyOptions) => void
  /** 格子的点击分派：钻层或落值，只读与不可用不落。 */
  cellClick: (item: CalendarCellProps, state: CalendarCellBaseState, options: CalendarCellClickOptions) => void
}

/**
 * 日历连接层的公共骨架：日历选择器与日历区间选择器的 connect 每次渲染都调用一次。
 * 一次算出聚焦日、视窗、各面板网格、翻页边界与格子公共状态，
 * 并提供翻页、钻层、键盘与点击的统一处理，返回 CalendarFrame 供各组件拼属性。
 */
export function createCalendarFrame<S extends CalendarBaseSchema>(service: Service<S>, scopeName: string): CalendarFrame {
  const { context, prop, send, scope } = service

  const locale = resolveLocale(prop('locale'), scope)
  const firstDayOfWeek = prop('firstDayOfWeek')
  const weekStart = calendarWeekStart(firstDayOfWeek, locale)
  const timeZone = prop('timeZone') ?? getLocalTimeZone()
  const calendarDisabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const ids = scope.ids(scopeName, 'heading')

  const value = context.get('value')
  const min = parseCalendarDate(prop('min'))
  const max = parseCalendarDate(prop('max'))

  /**
   * 聚焦日三路收口：正按着的邻月格 → 宿主设过的 → 首个选中值 → 今天。
   * heldFocus 只在指针按下到选中之间临时接管，避免先翻页把目标格从指针底下挪走。
   */
  const anchor = parseCalendarDate(context.get('heldFocus'))
    ?? parseCalendarDate(context.get('focusedValue'))
    ?? parseCalendarDate(value.find(v => v !== ''))
    ?? today(timeZone)
  const focusedValue = anchor.toString()
  const todayValue = today(timeZone).toString()

  // 两件事：granularity 是作者要挑的周期，view 是人此刻钻到了哪一层
  const granularity = prop('granularity') ?? 'day'
  const view = context.get('activeView')
  // 钻回选择粒度的下一站；非空即「点一格是往下钻，不是选中」
  const zoomIn = calendarZoomIn(view, granularity)
  // 翻一页走多少个月：日视图一个月，月/季度一年，年视图十年
  const pageMonths = calendarPageMonths(view)
  // 大步翻：日视图走一年，粗粒度视图走十页——月/季度即十年，年视图即一百年
  const bigMonths = view === 'day' ? 12 : pageMonths * 10
  const visibleCount = visibleCountOf(prop('visibleCount'))
  /**
   * 视窗最左那个月。
   *
   * 机器只记"用户翻到哪儿了"，这里做最后一道推导：那个位置还看得见聚焦日就照用，
   * 看不见（受控回写、重新展开拉回选中值、方向键走出去）就重新对齐到刚好露出它的那一端。
   *
   * 两件事必须分开——多面板下点第二个面板里的日子，聚焦日落到了下个月，
   * 视窗要是跟着聚焦日走，每点一下就整窗往后推一个月，看着就像"点一下翻一页、选不中"。
   */
  const visibleStart = ((): PlainDate => {
    // 粗粒度视图的"一页"不是一个月，视窗起点要归到跨度的头上，否则标题与格子对不齐
    const align = (d: PlainDate): PlainDate => (view === 'day' ? startOfMonth(d) : calendarPeriodStart(d, view))
    const target = align(anchor)
    const stored = parseCalendarDate(context.get('visibleStart'))
    // 机器还没记下视窗起点：直接取按聚焦日对齐出的起点
    if (!stored)
      return target
    const first = align(stored)
    // 指针按在邻月格子上落的焦点：机器已明说这一下不翻页，兜底也不替它翻——
    // 翻了页格子会从指针底下挪走，松开与 click 就压在另一格上
    if (context.get('heldFocus') === focusedValue)
      return first
    // 周视图：聚焦那一周只要列在窗内任一页的名单上就照用——跨月的首尾周按周首日归月会判成走出去，
    // 点 9 月那一页的首周（周首日在 8 月）整窗就翻回 8 月
    if (view === 'week') {
      // 窗里有几页就逐页核对，任一页的周名单里列着聚焦那一周就沿用原起点
      for (let offset = 0; offset <= (visibleCount - 1) * pageMonths; offset += pageMonths) {
        // 这一页的周名单里列着聚焦那一周：沿用原起点
        if (calendarWeekListedIn(anchor, first.add({ months: offset })))
          return first
      }
    }
    if (PlainDate.compare(target, first) < 0)
      return target
    if (PlainDate.compare(target, first.add({ months: (visibleCount - 1) * pageMonths })) > 0)
      return target.subtract({ months: (visibleCount - 1) * pageMonths })
    return first
  })()
  const headingFormatter = createDateFormatter(locale, { year: 'numeric', month: 'long' })
  // 一个锚点铺出 N 个连续月：翻页只动锚点，整窗一起走
  const panels: CalendarPanel[] = Array.from({ length: visibleCount }, (_, index) => {
    // 一页跨多少个月由视图定：日视图一个月，月/季度一年，年视图十年
    const start = visibleStart.add({ months: index * pageMonths })
    const pieces = calendarHeadingPieces(start, locale)
    // 日视图：铺一个月的日期矩阵（含邻月补位格）并算每行的周序号
    if (view === 'day') {
      const g = buildMonthGrid(start.toString(), { locale, firstDayOfWeek, fixedWeeks: !!prop('fixedWeeks') })
      return {
        index,
        year: g.year,
        month: g.month,
        startValue: g.monthStart,
        weeks: g.weeks,
        // 每行取第四格（行中那天）算周序号：不论周首日是哪天，它所在的 ISO 周都占了这一行七天里的至少四天
        weekNumbers: g.weeks.map(row => PlainDate.from(row[3]!.start).weekOfYear),
        periods: g.weeks.flat(),
        rows: [],
        headingLabel: headingFormatter.format(start),
        headingYear: pieces.year,
        headingMonth: pieces.month,
      }
    }
    // 周 / 月 / 季度 / 年视图：铺一页周期格，没有周序号
    const g = buildPeriodGrid(start.toString(), view, { locale })
    const first = parseCalendarDate(g.startValue)!
    return {
      index,
      year: first.year,
      month: first.month,
      startValue: g.startValue,
      weeks: [],
      weekNumbers: [],
      periods: g.rows.flat(),
      rows: g.rows,
      headingLabel: g.headingLabel,
      // 年视图的标题是整个十年跨度（2020年-2029年），钻不上去了，那一截就是它
      headingYear: view === 'year' ? g.headingLabel : pieces.year,
      // 周视图仍以月为容器；月、季度、年三层没有这一截
      headingMonth: view === 'week' ? pieces.month : '',
    }
  })
  const grid = panels[0]!
  const weekDays = buildWeekDays({
    reference: grid.startValue,
    locale,
    firstDayOfWeek,
    weekdayFormat: prop('weekdayFormat') ?? 'narrow',
  })
  const cellLabelFormatter = createDateFormatter(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const periodAt = (v: string, unit: CalendarView = granularity): CalendarPeriod | null =>
    calendarPeriodOf(v, unit, { locale })

  /** 一个周期越过 min/max 任一边界即不可选：最终查询范围不能跑出边界。 */
  const boundsBlocked = (period: CalendarPeriod): boolean => {
    const start = parseCalendarDate(period.start)!
    const end = parseCalendarDate(period.end)!
    // 周期起点早于下限、或终点晚于上限：只要有一部分越界就整个不可选
    if (min && PlainDate.compare(start, min) < 0)
      return true
    if (max && PlainDate.compare(end, max) > 0)
      return true
    return false
  }

  /** 这一格挂在哪个面板上。作者没声明就按首个面板算，单面板时与从前一致。 */
  const panelOf = (item: { index?: number }): CalendarPanel =>
    panels[clampIndex(item.index ?? 0, panels.length)]!

  /**
   * 哪一格算「聚焦的那一格」。
   *
   * 粗粒度视图里格子的值是「那段时间的第一天」，而聚焦日是具体某一天，两者一般不等；
   * 直接比会让一页里一格都对不上，于是整张网格连一个 Tab 位都不剩、键盘进不去。
   */
  const focusedCell = periodAt(focusedValue, view)?.start ?? focusedValue

  /**
   * 每一天归哪张面板：各面板只认领落在自己那一页里的格子。
   *
   * 并排两张面板时同一天会各出现一次（7 月 31 日既在七月的末行、也在八月的首行），
   * 认领不到的那一张只把它当页外的格子显示，区间与选中都不画，读屏也只念一次。
   */
  const ownerOf = new Map<string, number>()
  // 登记每一天归哪张面板：邻月补位格（outside）不认领，只认领落在本页里的格子
  for (const panel of panels) {
    // 日视图：按周行逐日认领
    if (panel.weeks.length > 0) {
      for (const row of panel.weeks) {
        for (const day of row) {
          // 邻月补位格不认领
          if (!day.outside)
            ownerOf.set(day.start, panel.index)
        }
      }
      continue
    }
    // 周 / 月 / 季度 / 年视图：按周期格认领
    for (const cell of panel.periods) {
      // 页外的格不认领
      if (!cell.outside)
        ownerOf.set(cell.start, panel.index)
    }
  }

  // 算出一格的公共状态：日期、周期、所属面板、是否被别的面板认领、是否页外 / 今天 / 聚焦。
  // disabled 由调用方按各组件自己的规则算好传进来。
  const cellBaseState = (item: CalendarCellProps, disabled: boolean): CalendarCellBaseState => {
    const date = parseCalendarDate(item.value)
    const period = periodAt(item.value, view)
    const panel = panelOf(item)
    return {
      date,
      period,
      panel,
      ownedElsewhere: (ownerOf.get(item.value) ?? panel.index) !== panel.index,
      disabled,
      // 页外的格子照样可点可聚焦，标出来供皮肤区分。日视图按「是不是本月」判；
      // 粗粒度视图的格子值是那一段的第一天，与面板起点比月份恒不相等，改用网格自报的 outside
      outsideMonth: view === 'day'
        ? (!date || date.year !== panel.year || date.month !== panel.month)
        : !!panel.periods.find(cell => cell.start === item.value)?.outside,
      isToday: !!period && period.start <= todayValue && period.end >= todayValue,
      focused: period?.start === focusedCell,
    }
  }

  // 上/下一月按不按得动只看边界：整月都落在 min 之前（或 max 之后）即不可用。
  // 用相邻月的月末/月首判，不拿聚焦日加减一个月（1 月 31 日退一月会被夹成 12 月 31 日）
  const prevMonthEnd = endOfMonth(visibleStart.subtract({ months: pageMonths }))
  // 往后翻新露出来的是窗口末尾再往后一个月；单面板时 visibleCount 为 1，与从前逐字一致
  const nextMonthStart = startOfMonth(visibleStart.add({ months: visibleCount * pageMonths }))
  const prevInRange = min == null || PlainDate.compare(prevMonthEnd, min) >= 0
  const nextInRange = max == null || PlainDate.compare(nextMonthStart, max) <= 0
  const canGoPrev = !calendarDisabled && prevInRange
  const canGoNext = !calendarDisabled && nextInRange
  // 大步翻的边界同理，只是把步长换成大步
  const prevYearEnd = endOfMonth(visibleStart.subtract({ months: bigMonths }))
  const nextYearStart = startOfMonth(visibleStart.add({ months: visibleCount * pageMonths + bigMonths - pageMonths }))
  const prevYearInRange = min == null || PlainDate.compare(prevYearEnd, min) >= 0
  const nextYearInRange = max == null || PlainDate.compare(nextYearStart, max) <= 0
  const canGoPrevYear = !calendarDisabled && prevYearInRange
  const canGoNextYear = !calendarDisabled && nextYearInRange

  /**
   * 钻上去还有没有地方可去。
   *
   * 年视图已经到顶（没有世纪那一层），那一截只作标题显示、不可按；
   * 月这一截只有日视图才有——月/季度/年那三层里压根没有「某个月」这个位。
   */
  const canZoomOutYear = !calendarDisabled && view !== 'year'
  const canZoomOutMonth = !calendarDisabled && (view === 'day' || view === 'week')
  const nativeOn = !(calendarDisabled && !disabledByFieldset(prop))
  const nativeNav = {
    canGoPrev: nativeOn && prevInRange,
    canGoNext: nativeOn && nextInRange,
    canGoPrevYear: nativeOn && prevYearInRange,
    canGoNextYear: nativeOn && nextYearInRange,
    canZoomOutYear: nativeOn && view !== 'year',
    canZoomOutMonth: nativeOn && (view === 'day' || view === 'week'),
  }

  const headingId = (index?: number): string => {
    const i = panelOf({ index }).index
    return i === 0 ? ids.heading : `${ids.heading}-${i}`
  }

  /**
   * 格子拿到焦点时把聚焦日记下来。
   *
   * 机器还没挂载就直接丢掉：内嵌进 date-picker 且展开态初值为真时，浮层的焦点域在
   * 编排机挂载那一刻就把焦点送进了格子，而日历这台机器排在它后面才挂载。那一下的落点
   * 本就是按 props 算出来的聚焦日，记不记都一样。
   */
  const focusAt = (next: string, options?: { keepVisible?: boolean }): void => {
    // 机器还没启动：这次聚焦不记，落点本就是按 props 算出来的
    if (service.getStatus() === 'NotStarted')
      return
    send({ type: 'FOCUS.SET', value: next, keepVisible: options?.keepVisible || undefined } as S['event'])
  }
  /**
   * 网格内的用户操作（方向键、翻页键、点格子）专用：连带把 DOM 焦点搬到落点那一格。
   * 点击也走这一路，否则翻月重画后原节点被换掉、焦点掉回 body。
   */
  const focusInGrid = (next: string): void => send({ type: 'FOCUS.SET', value: next, restoreFocus: true } as S['event'])
  // 翻页：聚焦日与视窗一起走同样的量。months 带在事件上，机器据此把视窗整体挪过去——
  // 多面板下翻一页只挪一个月，落点仍在窗内，靠「走出去才挪」是推不动窗的
  const stepMonth = (amount: 1 | -1): void => {
    const months = amount * pageMonths
    send({ type: 'FOCUS.SET', value: anchor.add({ months }).toString(), months } as S['event'])
  }

  /** 大步翻：与 stepMonth 同一条路，只是步长换成 bigMonths。 */
  const stepYear = (amount: 1 | -1): void => {
    const months = amount * bigMonths
    send({ type: 'FOCUS.SET', value: anchor.add({ months }).toString(), months } as S['event'])
  }

  /** 钻到某一层。restoreFocus 让焦点跟到新那一档的格子上。 */
  const zoomTo = (next: CalendarView): void =>
    send({ type: 'VIEW.SET', activeView: next, restoreFocus: true } as S['event'])

  /**
   * 点一格是「往下钻」而不是「选中」时走这一路：把落点挪进刚点的那一段，再钻下一层。
   *
   * 先挪落点再换层：换层那一下机器要拿落点把视窗对到新跨度上，落点得先是新的那个。
   */
  const drillInto = (v: string, next: CalendarView): void => {
    focusInGrid(calendarDrillAnchor(focusedValue, v, next))
    zoomTo(next)
  }

  /** 选中一格：五种粒度都只把周期首日交给同一台选择状态机。 */
  const selectAt = (v: string): void => {
    const period = periodAt(v)
    // 值解析不出周期（脏值）就不发选中
    if (period)
      send({ type: 'CELL.SELECT', value: period.start } as S['event'])
  }

  const dateLabel = (date: PlainDate | null, fallback: CalendarPeriod | null): string | undefined =>
    (view === 'day' && date ? cellLabelFormatter.format(date) : fallback?.label)

  return {
    locale,
    weekStart,
    disabled: calendarDisabled,
    readOnly,
    min,
    max,
    anchor,
    focusedValue,
    todayValue,
    granularity,
    view,
    zoomIn,
    visibleCount,
    visibleStart,
    panels,
    grid,
    weekDays,
    headingOrder: calendarHeadingPieces(visibleStart, locale).order,
    focusedCell,
    canGoPrev,
    canGoNext,
    canGoPrevYear,
    canGoNextYear,
    canZoomOutYear,
    canZoomOutMonth,
    nativeNav,
    periodAt,
    boundsBlocked,
    panelOf,
    headingId,
    dateLabel,
    // 表头那一格是占位、不带值：解析不了就给空串，让它只占住列宽
    weekNumberText: v => String(parseCalendarDate(v)?.weekOfYear ?? ''),
    focusAt,
    focusInGrid,
    stepMonth,
    stepYear,
    zoomTo,
    drillInto,
    selectAt,
    cellBaseState,

    // 网格上的键盘处理：方向 / 翻页键移动聚焦格，Enter / 空格选中（还没到作者要的粒度则先往下钻），
    // 其余键交给 options.onKeyDown
    gridKeyDown: (event, options) => {
      // 整个日历禁用：键盘不响应
      if (calendarDisabled)
        return
      // 返回 null 表示这个键不归日历管，此时不得 preventDefault
      const intent = calendarNavFromKey(event)
      // 命中导航键：拦下默认行为，把聚焦移到目标格
      if (intent) {
        event.preventDefault()
        // 粗粒度视图走的是格子：一格一格、一行一行，不是一天一天
        focusInGrid(calendarNavTarget(focusedValue, intent, weekStart, view))
        return
      }
      // 确认键：要么往下钻一层，要么交给调用方提交选中
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        // 还没钻到作者要的那一档：确认键的意思是「进这一格看看」，不是选中它
        if (zoomIn) {
          drillInto(focusedCell, zoomIn)
          return
        }
        options.onCommit()
        return
      }
      options.onKeyDown?.(event)
    },

    // 点格子：先看是不是在下钻，再把聚焦日挪到这一格，可选且非只读时才交给调用方选中
    cellClick: (item, state, options) => {
      // 整个日历禁用：点击不响应
      if (calendarDisabled)
        return
      // 指针那一路已在按下 / 松开时落定，click 只剩键盘与读屏合成的那一下
      if (options.beforeClick?.())
        return
      // 还没钻到作者要的那一档：这一下是导航，往下钻一层。
      // 不看 disabled——粗粒度格子的可用性按「那一段的第一天」判，7 月 1 日界外
      // 不等于整个 7 月都挑不了，拦住就再也钻不进去了
      if (zoomIn) {
        drillInto(item.value, zoomIn)
        return
      }
      // 焦点锚点无条件跟着点击走（点了邻月的日子就翻到那个月），选中另过只读与可用性两道
      focusInGrid(item.value)
      // 只读或这一格不可用：只移动聚焦，不选中
      if (readOnly || state.disabled)
        return
      options.onSelect()
    },
  }
}
