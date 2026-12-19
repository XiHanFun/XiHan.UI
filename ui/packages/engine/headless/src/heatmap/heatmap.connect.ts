/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { HeatmapGrid } from './heatmap.calendar'
import type { HeatmapCellRef } from './heatmap.grid'
import type { HeatmapMatrixGrid } from './heatmap.matrix'
import type { HeatmapMonthGrid, HeatmapMonthWeekMeta } from './heatmap.month'
import type { HeatmapNavIntent } from './heatmap.nav'
import type { HeatmapTipRect } from './heatmap.tip'
import type { HeatmapApi, HeatmapSchema } from './heatmap.types'
import { contains, dataAttr, DIAGNOSTIC_CODES, focusItem, hasCommandModifier, ITEM_VALUE_ATTR, itemValue, queryItems, readDirection, reportDiagnostic } from '@xihan-ui/core'
import { HEATMAP_EN_US } from '../locale/en-US'
import { retainChartTooltip } from '../shared/chart'
import { resolveTranslations } from '../shared/translations'
import { heatmapAnatomy, heatmapCellQuery } from './heatmap.anatomy'
import { buildHeatmapGrid } from './heatmap.calendar'
import { parseHeatmapDate } from './heatmap.date'
import { heatmapCellKey, heatmapDatumDetails, heatmapDetailsOf, heatmapHasData } from './heatmap.grid'
import { heatmapActiveCell, heatmapActiveTip, heatmapGridOptions } from './heatmap.machine'
import { buildHeatmapMatrixGrid, heatmapMatrixKey } from './heatmap.matrix'
import { buildHeatmapMonthGrid } from './heatmap.month'
import { heatmapMatrixNavTarget, heatmapMonthNavTarget, heatmapNavIntentFromKey, heatmapNavTarget } from './heatmap.nav'
import { heatmapValueFormat } from './heatmap.options'
import { heatmapLegendEntries, normalizeHeatmapThresholds } from './heatmap.scale'
import { heatmapTipPlacement, resolveHeatmapTip } from './heatmap.tip'

const parts = heatmapAnatomy.build()

/**
 * 色阶对照条两端的缺省文字，取自 en-US 语言包。它是写进界面的可见文本，
 * 换语言经 translations 的 legendLow / legendHigh；发散色阶两端写数值，不用这两个词。
 */
export const HEATMAP_LEGEND_TEXT: { low: string, high: string } = { low: HEATMAP_EN_US.legendLow, high: HEATMAP_EN_US.legendHigh }

// 格子集合只在事件处理器里查活 DOM，顺序即文档序
const CELL_QUERY = heatmapCellQuery

/** 矩阵格子的行身份写在这个属性上：列身份占了 data-value，行身份只能另开一个。 */
const CELL_ROW_ATTR = 'data-row'

/**
 * 量出一格相对承载它的 root 的落点。
 * 只在事件处理器里调用：此刻 DOM 一定在场，而 connect 自身是在渲染期求值的。
 */
function measureTip(cell: HTMLElement, rtl: boolean): HeatmapTipRect | null {
  const host = cell.closest<HTMLElement>(parts.root.selector)
  // root 不在祖先链上（元素已脱离文档）：量不出落点
  if (!host)
    return null
  const hostRect = host.getBoundingClientRect()
  const cellRect = cell.getBoundingClientRect()
  // 绝对定位的偏移从内边距盒起算，量测起点要把 root 自己的描边刨掉
  return resolveHeatmapTip(
    {
      left: hostRect.left + host.clientLeft,
      top: hostRect.top + host.clientTop,
      width: host.clientWidth,
      height: host.clientHeight,
    },
    { left: cellRect.left, top: cellRect.top, width: cellRect.width, height: cellRect.height },
    host.scrollLeft,
    host.scrollTop,
    rtl,
  )
}

/** 按身份在活 DOM 里找那一格：日期形态认 data-value，矩阵形态还要再比一次行身份。 */
function findCell(container: HTMLElement, ref: HeatmapCellRef): HTMLElement | null {
  const items = queryItems(container, CELL_QUERY)
  // 日期形态按日期找；否则是矩阵，要列身份与行身份都对上
  if (ref.date != null)
    return items.find(el => itemValue(el) === ref.date) ?? null
  return items.find(el => itemValue(el) === ref.column && el.getAttribute(CELL_ROW_ATTR) === ref.row) ?? null
}

/** 把机器状态与网格数据翻译成各部件的属性与事件：网格按形态现算，键盘、焦点与指针事件都经 send 回到机器。 */
export function connectHeatmap<T extends PropTypes>(
  service: Service<HeatmapSchema>,
  normalize: NormalizeProps<T>,
): HeatmapApi<T> {
  const { context, prop, send, scope } = service
  // 分界值里有重复或不是有限数：剔掉并报一声，档数按剩下的算
  const declaredThresholds = prop('thresholds')
  // 去重、剔掉非有限数之后条数对不上，说明作者写的分界值有问题：发一条诊断
  if (declaredThresholds && normalizeHeatmapThresholds(declaredThresholds).length !== declaredThresholds.length) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.chartInvalidRange,
      level: 'warn',
      scope: heatmapAnatomy.name,
      message: '分界值要是互不相同的有限数：重复的与不是有限数的已剔除，档数按剩下的算',
      detail: { thresholds: declaredThresholds },
    })
  }
  const options = heatmapGridOptions(prop, scope)
  const variant = prop('variant') ?? 'calendar'

  // 只建当前形态那一张网格。日历网格在其余形态下仍给一张空的：
  // 它是默认插槽的载荷之一，作者拿到 null 得多写一道判空
  const grid: HeatmapGrid = variant === 'calendar'
    ? buildHeatmapGrid(options)
    : buildHeatmapGrid({
        levels: options.levels,
        thresholds: options.thresholds,
        scale: options.scale,
        midpoint: options.midpoint,
        continuous: options.continuous,
        firstDayOfWeek: options.firstDayOfWeek,
        locale: options.locale,
      })
  const monthGrid: HeatmapMonthGrid | null = variant === 'month' ? buildHeatmapMonthGrid(options) : null
  const matrixGrid: HeatmapMatrixGrid | null = variant === 'matrix' ? buildHeatmapMatrixGrid(options) : null

  // 当前形态那一张网格用的标尺：色阶、中点与满档一端，格子与对照条都从它取色
  const scale = monthGrid?.scale ?? matrixGrid?.scale ?? grid.scale
  const diverging = scale.mode === 'diverging'
  const legendItems = heatmapLegendEntries(scale)

  const translations = resolveTranslations(HEATMAP_EN_US, prop('translations'))
  const { gridLabel, cellLabel, matrixCellLabel, legendLabel } = translations
  const format = heatmapValueFormat(options)
  const busy = prop('loading') === true
  const empty = !heatmapHasData(options)
  const loading = busy && empty
  // 对照条两端是写进界面的可见文字，缺省跟着月份名、星期名那条 locale 的缺省走。
  // 发散色阶两端各代表中点两侧最远的那个数，「少 / 多」说不清哪端是负，两端恒写数值；
  // legendLow / legendHigh 只换顺序色阶两端的词，全局语言包里的「少 / 多」因此落不到发散色阶上
  const legendLow = diverging ? format(scale.midpoint - scale.extent) : translations.legendLow
  const legendHigh = diverging ? format(scale.midpoint + scale.extent) : translations.legendHigh

  const monthOf = new Map(grid.months.map(month => [month.value, month]))
  const monthBlockOf = new Map((monthGrid?.blocks ?? []).map(block => [block.value, block]))
  // 月历的一行由「哪个月 + 月内第几周」定位，两个坐标拼成一把钥匙
  const monthRowOf = new Map<string, HeatmapMonthWeekMeta>(
    (monthGrid?.weeks ?? []).map(row => [`${row.month}#${row.week}`, row]),
  )

  const focusedCell = context.get('focusedCell') ?? null

  /**
   * roving 锚点：锚点还落在网格里就用它，否则退回文档序头一格。
   * 判据必须现算：区间或行列换了之后，上一次聚焦的那一格可能已经不在网格里，
   * 让它继续占着 tabindex=0 就等于没有任何一格认领 Tab 位，键盘再也进不来。
   */
  const anchorCell = ((): HeatmapCellRef | null => {
    // 矩阵形态按行列两个坐标认锚点
    if (matrixGrid) {
      const row = focusedCell?.row
      const column = focusedCell?.column
      // 上次聚焦的那一格还在网格里就沿用，否则落到第一格
      if (row != null && column != null && matrixGrid.cells.has(heatmapMatrixKey(row, column)))
        return { row, column }
      const first = matrixGrid.firstCell
      return first ? { row: first.row, column: first.column } : null
    }
    const cells = monthGrid?.cells ?? grid.cells
    const date = focusedCell?.date
    // 日期形态同理：聚焦过的日期还在网格里就沿用，否则落到第一格
    if (date != null && cells.has(date))
      return { date }
    const first = monthGrid?.firstDate ?? grid.firstDate
    return first == null ? null : { date: first }
  })()

  // 详情的内容与落点都从这一份 context 里挑，且用的是同一条优先级：
  // 指针停着不动同时用键盘走格时，条上的数与条的位置说的才是同一格
  const activeContext = {
    hoveredCell: context.get('hoveredCell'),
    focusedCell,
    focusWithin: context.get('focusWithin'),
    dismissed: context.get('dismissed'),
  }
  const activeRef = heatmapActiveCell(activeContext)
  const activeCell = activeRef == null ? null : heatmapDetailsOf(options, activeRef)
  const activeKey = context.get('activeKey') ?? null
  // 指针与键盘都不在网格上时，受控的键命中的那一格描出同一圈：别的图联动过来的键
  const linkedKey = activeRef == null && !activeContext.dismissed ? activeKey : null
  const highlightedKey = activeRef == null ? linkedKey : heatmapCellKey(activeRef)
  const tip = heatmapActiveTip({
    ...activeContext,
    hoverTip: context.get('hoverTip'),
    focusTip: context.get('focusTip'),
  })

  /** 详情条摆上边还是下边：按活跃那一格在本组行里的位置定，不量像素。 */
  const tipPlacement = ((): 'block-start' | 'block-end' => {
    // 没有活跃的格子：详情条缺省摆在下边
    if (activeRef == null)
      return 'block-end'
    // 矩阵形态：按这一格的行序在全部行里的位置定
    if (matrixGrid) {
      const at = matrixGrid.cells.get(heatmapMatrixKey(activeRef.row ?? '', activeRef.column ?? ''))
      return heatmapTipPlacement(at?.rowIndex ?? 0, matrixGrid.rows.length)
    }
    // 月历形态：按这一格的周序在所属月块里的位置定
    if (monthGrid) {
      const at = monthGrid.cells.get(activeRef.date ?? '')
      const block = monthBlockOf.get(monthGrid.rowOf.get(activeRef.date ?? '')?.month ?? '')
      return heatmapTipPlacement(at?.weekIndex ?? 0, block?.weeks.length ?? 0)
    }
    // 日历形态：按星期几这一行在七行里的位置定
    const at = grid.cells.get(activeRef.date ?? '')
    return heatmapTipPlacement(at?.weekDay ?? 0, grid.rows.length)
  })()

  /** 色阶上的位置，皮肤按它兑色；分档时是档位的位置，连续色阶是数值的确切位置，档数随便改都不必再写选择器。 */
  const levelStyle = (percent: number): Record<string, string> => ({
    '--xh-_heatmap-level': `${percent}%`,
  })

  const transition = context.get('transition')

  /**
   * 首次出现时一格在扫描里的位置（0–1）：日期形态按日期先后，矩阵按列先后。
   * 样式乘上扫描的时长得到这一格开始填色的延迟，作者改了时长、系统开了减弱动效，延迟跟着缩放。
   */
  const revealAt = ((): ((cell: { date?: string, columnIndex?: number }) => number) => {
    // 矩阵形态按列的先后扫描；只有一列时都从头开始
    if (matrixGrid) {
      const last = matrixGrid.columns.length - 1
      return cell => (last > 0 ? (cell.columnIndex ?? 0) / last : 0)
    }
    // 区间的首末日，不是文档序的首末格：日历一行是一个星期几，末一行的末一格并不是最后一天
    const first = parseHeatmapDate((monthGrid ?? grid).startDate)
    const span = (parseHeatmapDate((monthGrid ?? grid).endDate) ?? 0) - (first ?? 0)
    return cell => (first == null || !(span > 0) ? 0 : ((parseHeatmapDate(cell.date) ?? first) - first) / span)
  })()

  /** 格子的颜色：档位、落在中点哪一侧，以及首次出现时有颜色的格子要等扫描扫到才填色。 */
  const cellPaint = (place: { level: number, polarity: string | null, percent: number }, at: () => number): Record<string, unknown> => {
    const drawing = transition === 'entry' && place.level > 0
    return {
      'data-level': String(place.level),
      'data-polarity': place.polarity ?? undefined,
      'data-drawing': dataAttr(drawing),
      'style': drawing ? { ...levelStyle(place.percent), '--xh-_chart-reveal-at': at().toFixed(3) } : levelStyle(place.percent),
    }
  }

  /** 一格被按下：点击与 Enter 走同一条路，载荷与详情同源。 */
  const pressCell = (ref: HeatmapCellRef): void => {
    prop('onDatumPress')?.(heatmapDetailsOf(options, ref))
  }

  /** 一步走到哪一格；走不动给 null（焦点原地不动）。 */
  const navTarget = (from: HeatmapCellRef, intent: HeatmapNavIntent): HeatmapCellRef | null => {
    // 矩阵形态用行列坐标走，其余形态用日期走
    if (matrixGrid) {
      const next = heatmapMatrixNavTarget(matrixGrid, { row: from.row ?? '', column: from.column ?? '' }, intent)
      return next == null ? null : { row: next.row, column: next.column }
    }
    const date = monthGrid
      ? heatmapMonthNavTarget(monthGrid, from.date ?? '', intent)
      : heatmapNavTarget(grid, from.date ?? '', intent)
    return date == null ? null : { date }
  }

  /** 网格该报几行几列；一格都没有时两个总数一并不写。 */
  const counts = ((): { rows: number, columns: number } => {
    // 矩阵形态
    if (matrixGrid) {
      const filled = matrixGrid.rows.length > 0 && matrixGrid.columns.length > 0
      // 表头行与行首那一列也算进总数，读屏报的行列号才对得上
      return filled
        ? { rows: matrixGrid.rows.length + 1, columns: matrixGrid.columns.length + 1 }
        : { rows: 0, columns: 0 }
    }
    // 月历形态：行数是各月块的周行总数，列固定七列
    if (monthGrid)
      return { rows: monthGrid.weeks.length, columns: 7 }
    return grid.rows.length > 0 ? { rows: grid.rows.length, columns: grid.weekCount } : { rows: 0, columns: 0 }
  })()

  /** 每格都挂的几个事件：指针进出与聚焦，几条路通向同一个详情。 */
  const cellHandlers = (ref: HeatmapCellRef): Record<string, (event: Event) => void> => {
    // 指针进入或焦点落上：量出这一格相对 root 的落点，连同格子身份一起交给机器
    const open = (event: Event, type: 'CELL.ENTER' | 'CELL.FOCUS'): void => {
      const el = event.currentTarget as HTMLElement
      const rtl = (prop('dir') ?? readDirection(el)) === 'rtl'
      send({ type, cell: ref, tip: measureTip(el, rtl) })
    }
    return {
      onPointerEnter: event => open(event, 'CELL.ENTER'),
      onPointerLeave: () => send({ type: 'CELL.LEAVE' }),
      // 指针被系统抢走（拖拽、右键菜单）时也要收起，否则详情会一直挂着
      onPointerCancel: () => send({ type: 'CELL.LEAVE' }),
      onFocus: event => open(event, 'CELL.FOCUS'),
      onClick: () => pressCell(ref),
    }
  }

  // 详情条隐去时留着上一回露面的那一格、落点与朝向：淡出途中条里的字不先变空、条不跳回原点
  const shownTooltip = retainChartTooltip(service, activeCell, activeRef == null || tip == null ? null : { box: tip, placement: tipPlacement })

  return {
    variant,
    scaleMode: scale.mode,
    legendItems,
    grid,
    monthGrid,
    matrixGrid,
    focusedCell,
    focusedDate: matrixGrid ? null : (focusedCell?.date ?? null),
    anchorCell,
    anchorDate: matrixGrid ? null : (anchorCell?.date ?? null),
    activeCell,
    tooltipCell: shownTooltip.tooltip,
    activeKey,
    empty,
    emptyText: loading ? translations.loadingText : translations.emptyText,
    detailOpen: activeRef != null,
    legendText: { low: legendLow, high: legendHigh },
    cellAt: date => (monthGrid?.cells ?? grid.cells).get(date) ?? null,
    setFocusedCell: cell => send({ type: 'FOCUS.SET', cell }),
    setFocusedDate: date => send({ type: 'FOCUS.SET', cell: date == null ? null : { date } }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 只在作者显式给了时才写：写死 ltr 会切断从 RTL 祖先继承来的方向
      'dir': prop('dir'),
      // 缺省的 calendar 档写在皮肤的基础规则里，不写时不产出这个属性
      'data-variant': prop('variant'),
      'data-tone': prop('tone'),
      // 皮肤里消费它的规则排在语气那条之后，两个都写时色板压过语气
      'data-palette': prop('palette'),
      'data-size': prop('size'),
      // 发散色阶：格子与对照条按中点两侧取负向 / 正向色，中点取中性色；顺序色阶不写
      'data-scale': diverging ? 'diverging' : undefined,
      // 数据变化后的换色进行中：格子的颜色按数据角色的时长过渡，主题与语气换色不受它拖慢
      'data-animating': dataAttr(transition === 'update'),
      // 重取数据：网格保留上一帧并淡下去
      'data-loading': dataAttr(busy),
      'aria-busy': busy ? 'true' : undefined,
    }),

    getGridProps: () => normalize.element({
      ...parts.grid.attrs,
      // 一片没有文字的方格子自己说不出这是什么图，名字只能从文案给
      'role': 'grid',
      'aria-label': gridLabel,
      // 格子只读，点不出值来
      'aria-readonly': 'true',
      // 一格都没有时两个总数一并不写：写成 0 会让读屏念出「0 行 0 列」，
      // 而这两个属性本就是用来描述「DOM 里只铺了一部分」的，没有行可描述时不该出现
      'aria-rowcount': counts.rows > 0 ? counts.rows : undefined,
      'aria-colcount': counts.rows > 0 ? counts.columns : undefined,
      // 一格都没有时容器兜底占住 Tab 位，否则 Tab 序列里整块凭空消失
      'tabindex': anchorCell == null ? 0 : -1,
      // 键盘全在网格上收口：格子只管声明自己，一次冒泡一个处理器
      'onKeyDown': (event: KeyboardEvent) => {
        const container = event.currentTarget as HTMLElement
        // 详情开着时 Escape 先收起它。不 preventDefault：外层对话框的关闭仍归它自己管
        if (event.key === 'Escape') {
          if (activeRef != null)
            send({ type: 'DETAIL.DISMISS' })
          return
        }
        // Enter 按下焦点那一格，载荷与图表家族的按下同一口径。Space 不接：网格是只读的，
        // 它照常滚动页面（热力图常常整页铺开，读者边走格边翻页）
        if (event.key === 'Enter' && anchorCell != null
          && !hasCommandModifier(event)) {
          event.preventDefault()
          // 按住不放时的重复 Enter 不重复触发按下
          if (!event.repeat)
            pressCell(anchorCell)
          return
        }
        // 横轴沿 inline 排开，视觉次序由祖先链上任意一处 dir 或 CSS direction 决定，
        // 只能在事件那一刻从 DOM 现读；prop('dir') 只作显式覆盖
        const dir = prop('dir') ?? readDirection(container)
        const intent = heatmapNavIntentFromKey(event, dir)
        // 返回 null 表示该键不归导航管，此时绝不 preventDefault（页面滚动与读屏要用）
        if (!intent)
          return
        // 一格都没有时导航无从谈起，键留给页面，别把滚动一起吞掉
        if (anchorCell == null)
          return
        // 键归网格管就先拦下：走到边界没处可去时也不该让页面跟着滚
        event.preventDefault()
        const next = navTarget(anchorCell, intent)
        // 走不动（到了边界或起点不在网格里）：焦点原地不动
        if (next == null)
          return
        const target = findCell(container, next)
        // 目标格还没挂到 DOM 上：不挪焦点
        if (!target)
          return
        focusItem(target)
        send({ type: 'CELL.FOCUS', cell: next, tip: measureTip(target, dir === 'rtl') })
      },
      // 焦点落到网格容器自己身上时转投锚点那一格
      'onFocus': (event: FocusEvent) => {
        // 焦点落在网格自己身上（点了格子之间的空隙、或被程序聚焦）就转投给锚点那一格
        if (event.target !== event.currentTarget || anchorCell == null)
          return
        const container = event.currentTarget as HTMLElement
        focusItem(findCell(container, anchorCell))
      },
      // 焦点离开整个网格：通知机器收起详情
      'onFocusOut': (event: FocusEvent) => {
        const container = event.currentTarget as HTMLElement
        // 网格内部换格子不算离场，详情要跟着焦点继续显示
        if (contains(container, event.relatedTarget as Node | null))
          return
        send({ type: 'CELL.BLUR' })
      },
    }),

    // 一个自然月一块。块里除了周行还有月份名与星期名两条坐标轴，它们都藏起来了，
    // 读屏看到的这一块就只剩合法的几行
    getMonthBlockProps: block => normalize.element({
      ...parts['month-block'].attrs,
      [ITEM_VALUE_ATTR]: block.value,
      'role': 'rowgroup',
      'aria-label': monthBlockOf.get(block.value)?.long ?? block.value,
    }),

    // 三种形态的行语义不同：矩阵有表头行与数据行，月历有周行与藏起来的星期名轴，日历有星期行与月份轴行
    getRowProps: (row) => {
      // 矩阵形态：不给行身份即表头行，它装着一排列名，是真正的一行
      if (matrixGrid) {
        // 表头行：行号固定为 1，不带行身份
        if (row.row == null) {
          return normalize.element({
            ...parts.row.attrs,
            'role': 'row',
            'aria-rowindex': 1,
          })
        }
        const meta = matrixGrid.rows.find(item => item.value === row.row)
        return normalize.element({
          ...parts.row.attrs,
          [ITEM_VALUE_ATTR]: row.row,
          'role': 'row',
          // 表头行占掉第 1 行，数据行从第 2 行起算
          'aria-rowindex': meta ? meta.index + 2 : undefined,
        })
      }

      // 月历形态：不给周序即块内那条星期名坐标轴，整条藏起来
      if (monthGrid) {
        // 星期名坐标轴行：对读屏隐藏
        if (row.week == null) {
          return normalize.element({
            ...parts.row.attrs,
            'aria-hidden': true,
          })
        }
        const meta = monthRowOf.get(`${row.month ?? ''}#${row.week}`)
        return normalize.element({
          ...parts.row.attrs,
          'role': 'row',
          'aria-rowindex': meta ? meta.rowIndex + 1 : undefined,
          'data-week': String(row.week),
          // 这一周里 1 号之前的那几个星期几空着，整行往后错这么多列
          'style': { '--xh-_heatmap-row-offset': String(meta?.offset ?? 0) },
        })
      }

      return normalize.element({
        ...parts.row.attrs,
        // 星期行进网格语义；月份行在网格之外，它只是一条对齐用的横排，不该冒充表格行
        'role': row.weekDay == null ? undefined : 'row',
        // 这一行是星期几由行自己说：行首那一列星期名是隔行画的，被跳过的那几行
        // 肉眼靠上下文补得出来，读屏补不出来。可见文字与可及名字因此各走各的。
        // 名字取的是坐标轴上那个词，跟 locale 走、不进 translations：
        // 它与轴上写的必须逐字一致，两处各有出处就会对不上（月块的名字同理）
        'aria-label': row.weekDay == null ? undefined : grid.weekDays[row.weekDay]?.long,
        'aria-rowindex': row.weekDay == null ? undefined : row.weekDay + 1,
        'data-week-day': row.weekDay == null ? undefined : String(row.weekDay),
        // 区间起点不在周首日时，排在它前面的几行没有第 0 列的格子，整行往后错一列。
        // 月份行不写这个键，而不是给 undefined：给了 undefined 的 style 在 Web Components
        // 侧会把作者写在这一行上的整条内联样式删掉
        ...(row.weekDay == null
          ? {}
          : { style: { '--xh-_heatmap-row-offset': String(grid.rows[row.weekDay]?.offset ?? 0) } }),
      })
    },

    // 星期名与月份名都是给眼睛看的坐标轴：每格自己念得出完整日期与计数，
    // 读屏再把两条轴念一遍只是噪音，一律藏起来
    getWeekDayProps: label => normalize.element({
      ...parts['week-day'].attrs,
      'aria-hidden': true,
      'data-week-day': label.weekDay == null ? undefined : String(label.weekDay),
    }),

    getMonthLabelProps: month => normalize.element({
      ...parts['month-label'].attrs,
      [ITEM_VALUE_ATTR]: month.value,
      'aria-hidden': true,
      // 日历形态里标签横跨这个月占的那几列，宽度由皮肤按列数算；
      // 月历形态里它是一块的标题，占满整块，列数写 0 让皮肤走另一条规则
      'style': {
        '--xh-_heatmap-month-weeks': String(monthGrid ? 0 : (monthOf.get(month.value)?.weeks ?? 1)),
      },
    }),

    // 矩阵的两条坐标轴是真表头：行名是 rowheader、列名是 columnheader，
    // 读屏报某一格时会连着念出它属于哪一行哪一列
    getRowLabelProps: (label) => {
      if (label.value == null) {
        // 表头行行首那个角落占位，只负责让列名与格子对齐
        return normalize.element({
          ...parts['row-label'].attrs,
          'aria-hidden': true,
        })
      }
      return normalize.element({
        ...parts['row-label'].attrs,
        [ITEM_VALUE_ATTR]: label.value,
        'role': 'rowheader',
        'aria-colindex': 1,
      })
    },

    getColumnLabelProps: (label) => {
      const meta = matrixGrid?.columns.find(item => item.value === label.value)
      return normalize.element({
        ...parts['column-label'].attrs,
        [ITEM_VALUE_ATTR]: label.value,
        'role': 'columnheader',
        // 行名占掉第 1 列，数据列从第 2 列起算
        'aria-colindex': meta ? meta.index + 2 : undefined,
      })
    },

    // 一格的属性：身份、可及名字、行列号、Tab 位、着色，以及指针与焦点事件；矩阵形态按行列定位，其余形态按日期
    getCellProps: (cell) => {
      // 矩阵形态：行身份与列身份合起来定位一格
      if (matrixGrid) {
        const row = cell.row ?? ''
        const column = cell.column ?? ''
        const meta = matrixGrid.cells.get(heatmapMatrixKey(row, column))
        const count = meta?.count ?? 0
        const place = { level: meta?.level ?? 0, polarity: meta?.polarity ?? null, percent: meta?.percent ?? 0 }
        return normalize.element({
          ...parts.cell.attrs,
          // 列身份占 data-value，行身份另开一个：两者合起来才定位得到一格
          [ITEM_VALUE_ATTR]: column,
          [CELL_ROW_ATTR]: row,
          'role': 'gridcell',
          'aria-label': matrixCellLabel(heatmapDatumDetails({ row, column }, { count, ...place }, format)),
          'aria-colindex': meta ? meta.columnIndex + 2 : undefined,
          'tabindex': anchorCell?.row === row && anchorCell.column === column ? 0 : -1,
          // 详情条正在说的那一格：指针停着或焦点落着，皮肤据此给它描一圈
          'data-highlighted': dataAttr(highlightedKey === heatmapMatrixKey(row, column)),
          ...cellPaint(place, () => revealAt({ columnIndex: meta?.columnIndex })),
          ...cellHandlers({ row, column }),
        })
      }

      const date = cell.date ?? ''
      const meta = (monthGrid?.cells ?? grid.cells).get(date)
      const count = meta?.count ?? 0
      const place = { level: meta?.level ?? 0, polarity: meta?.polarity ?? null, percent: meta?.percent ?? 0 }
      return normalize.element({
        ...parts.cell.attrs,
        // 导航与锚点都以此为格子身份
        [ITEM_VALUE_ATTR]: date,
        'role': 'gridcell',
        'aria-label': cellLabel(heatmapDatumDetails({ date }, { count, ...place }, format)),
        // 各行的格子数不一样齐（首行可能少一格），列号显式给出来才对得上
        'aria-colindex': meta ? (monthGrid ? meta.weekDay + 1 : meta.weekIndex + 1) : undefined,
        // 锚点那一格独占 Tab 序列位
        'tabindex': anchorCell?.date === date ? 0 : -1,
        // 详情条正在说的那一格：指针停着或焦点落着，皮肤据此给它描一圈
        'data-highlighted': dataAttr(highlightedKey === date),
        ...cellPaint(place, () => revealAt({ date })),
        ...cellHandlers({ date }),
      })
    },

    // 详情条不进读屏：每格的可及名字已经把日期/行列与数值念全了，
    // 再念一遍是重复。写进条里的文字必须与 cellLabel 同源，别只写在这里
    // 详情条的材质与排版走 Chart 家族配方：与其余图表的提示框同一副 frosted 外观
    getTooltipProps: () => normalize.element({
      ...parts.tooltip.attrs,
      'data-xh-chart-part': 'tooltip',
      'aria-hidden': true,
      // 露不露是从「哪一格是活的」算出来的派生显隐，皮肤按这一位把它藏掉
      'data-state': activeRef == null ? 'hidden' : 'visible',
      // 落位读留下来的那一份：隐去的淡出途中条不跳回原点
      'data-placement': shownTooltip.tip?.placement,
      // 条往格子的哪一缘长：量测那一刻定的，取格子两侧空间大的那一边。
      // 不叫 data-inline：flex 与 space 用那个名字当「横排」开关，同名一布尔一枚举，
      // 使用者写 [data-inline] 这条全局规则会同时命中两种语义
      'data-inline-anchor': shownTooltip.tip?.box.inlineAnchor,
      // 量过才给这个键：给 undefined 会把作者写在条上的整条内联样式删掉
      ...(shownTooltip.tip == null
        ? {}
        : {
            style: {
              '--xh-_heatmap-tip-x': `${shownTooltip.tip.box.inlineStart}px`,
              '--xh-_heatmap-tip-y': `${shownTooltip.tip.box.blockStart}px`,
              '--xh-_heatmap-tip-w': `${shownTooltip.tip.box.inlineSize}px`,
              '--xh-_heatmap-tip-h': `${shownTooltip.tip.box.blockSize}px`,
            },
          }),
    }),

    // 图例本身不藏：两端那两个字说明的是色阶朝哪个方向深，
    // 整块藏起来这句话对读屏用户就没了。名字自己给一份：一排色块说不出这是干什么用的
    getLegendProps: () => normalize.element({
      ...parts.legend.attrs,
      'data-xh-chart-part': 'legend',
      'role': 'group',
      'aria-label': legendLabel,
    }),

    // 两端那两个字是真文字，不藏：深色代表多还是少是约定俗成，不是自明的
    getLegendLabelProps: label => normalize.element({
      ...parts['legend-label'].attrs,
      'data-bound': label.bound,
    }),

    // 按档位与侧别在对照条里找到这一格，色阶位置取自它；找不到就按 0 的位置
    getLegendItemProps: (item) => {
      const polarity = item.polarity ?? null
      const entry = legendItems.find(candidate => candidate.level === item.level && candidate.polarity === polarity)
      return normalize.element({
        ...parts['legend-item'].attrs,
        // 色块是对照条，每格自己念得出计数，读屏再念一遍档位没有信息量
        'aria-hidden': true,
        'data-level': String(item.level),
        'data-polarity': polarity ?? undefined,
        'style': levelStyle(entry?.percent ?? 0),
      })
    },

    // 空态叠在网格上，走 Chart 家族的空态配方；取数中写加载文案并带一枚加载环
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      'data-xh-chart-part': 'empty',
      'hidden': !empty || undefined,
      'data-state': loading ? 'loading' : undefined,
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
    }),
  }
}
