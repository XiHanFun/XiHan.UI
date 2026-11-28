/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 heatmap 类型契约。

import type { Direction, MachineSchema, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { NumberFormatSpec } from '@xihan-ui/viz'
import type { HeatmapCellMeta, HeatmapGrid } from './heatmap.calendar'
import type { HeatmapCellRef, HeatmapDatumDetails } from './heatmap.grid'
import type { HeatmapMatrixGrid } from './heatmap.matrix'
import type { HeatmapMonthGrid } from './heatmap.month'
import type { HeatmapAxisInput, HeatmapScaleMode, HeatmapValue, HeatmapVariant } from './heatmap.options'
import type { HeatmapLegendEntry, HeatmapPolarity } from './heatmap.scale'
import type { HeatmapTipRect } from './heatmap.tip'

/** 激活的键变化时报告的内容；收起时为 null。 */
export interface HeatmapActiveKeyChangeDetails {
  activeKey: string | null
}

/**
 * 色板：直接按颜色命名，决定色阶满档一端的实心底色，取基础色板里同名色相的那一档。
 * 它是装饰性的一条轴，不是第四条语义轴：取值即颜色本身，
 * 与 tone 的六个语气词不同源，也不参与语气层的悬停 / 淡底 / 前景派生。
 * 两者都提供时以色板为准：色板指定了具体颜色，语气只能推导出一个颜色。
 */
export type HeatmapPalette
  = | 'red'
    | 'orange'
    | 'amber'
    | 'yellow'
    | 'lime'
    | 'green'
    | 'teal'
    | 'cyan'
    | 'blue'
    | 'indigo'
    | 'purple'
    | 'pink'
    | 'gray'

/**
 * 格子的声明：日期形态提供 date，矩阵形态提供 row 与 column。
 * connect 据此产出属性，不反查 DOM：它在 Vue 的 render 期求值，此时 DOM 尚不存在。
 */
export interface HeatmapCellProps {
  /** ISO 日期串 YYYY-MM-DD。 */
  date?: string
  /** 矩阵形态：行身份。 */
  row?: string
  /** 矩阵形态：列身份。 */
  column?: string
}

/** 一行的声明；三种形态各用其中一组，都不提供即坐标轴行。 */
export interface HeatmapRowProps {
  /** 日历形态：行序 0-6，相对周首日。 */
  weekDay?: number
  /** 月历形态：所属月份 YYYY-MM。 */
  month?: string
  /** 月历形态：月内第几周，0 起。 */
  week?: number
  /** 矩阵形态：行身份。 */
  row?: string
}

/** 一个月块的声明。 */
export interface HeatmapMonthBlockProps {
  /** 月份身份 YYYY-MM。 */
  value: string
}

/** 星期名的声明。 */
export interface HeatmapWeekDayProps {
  /** 行序 0-6；未提供时是坐标轴行行首的占位，只负责使月份与格子对齐。 */
  weekDay?: number
}

/** 月份名的声明。 */
export interface HeatmapMonthLabelProps {
  /** 月份身份 YYYY-MM，与网格给出的月份段对应。 */
  value: string
}

/** 矩阵行名的声明。 */
export interface HeatmapRowLabelProps {
  /** 行身份；未提供时是表头行行首的角落占位。 */
  value?: string
}

/** 矩阵列名的声明。 */
export interface HeatmapColumnLabelProps {
  /** 列身份。 */
  value: string
}

/** 图例中一格的声明。 */
export interface HeatmapLegendItemProps {
  /** 该格代表第几档。 */
  level: number
  /** 发散色阶下这一格在中点的哪一侧；顺序色阶与中点那一格省略。 */
  polarity?: HeatmapPolarity | null
}

/** 对照条的哪一端：low 是色阶起点（少），high 是终点（多）。 */
export type HeatmapLegendBound = 'high' | 'low'

/** 对照条两端文字的声明。 */
export interface HeatmapLegendLabelProps {
  /** 挂在哪一端。 */
  bound: HeatmapLegendBound
}

/**
 * 文案。
 * 内建文案一律英文，与其余组件口径一致：
 * 只读给读屏的条目如此，写入界面的可见文字（对照条两端的文字）也如此。
 *
 * 两条名字不收在这里，因为它们朗读的就是坐标轴上的词，与轴上书写的必须逐字一致：
 * 星期行的可及名（`星期一` 等）与月块的可及名（`一月` 等）都由 `locale` 决定，
 * 修改 `locale` 两处一起变化，修改 `translations` 两处都不变。
 */
export interface HeatmapTranslations {
  /** 网格的可及名：一片方格无法自行表达图表含义。 */
  gridLabel: string
  /** 日期形态每格的可及名：格内没有文字，日期与数值只能从这里朗读。 */
  cellLabel: (details: HeatmapDatumDetails) => string
  /** 矩阵形态每格的可及名：行列身份与数值都需要朗读。 */
  matrixCellLabel: (details: HeatmapDatumDetails) => string
  /** 对照条整体的可及名：一排色块无法自行表达用途。 */
  legendLabel: string
  /** 顺序色阶对照条起点一端的可见文字，默认 Less。发散色阶两端恒写数值（中点减去两侧最远距离），不读这一条。 */
  legendLow: string
  /** 顺序色阶对照条终点一端的可见文字，默认 More。发散色阶两端恒写数值（中点加上两侧最远距离），不读这一条。 */
  legendHigh: string
  /** 网格里一条数据都没有时空态的文字。 */
  emptyText: string
  /** 取数中、还没有数据时空态的文字。 */
  loadingText: string
}

export interface HeatmapSchema extends MachineSchema {
  props: {
    /** 形态：calendar 连续周列、month 按自然月分块、matrix 行列由作者提供；默认 calendar。 */
    variant?: HeatmapVariant
    /** 数据。日期形态接受 { date, count }，矩阵形态接受 { row, column, value }；同一格出现多次即累加。 */
    value?: HeatmapValue[]
    /** 矩阵的行，顺序即渲染顺序；只写身份或身份与文本分开写均可。 */
    rows?: HeatmapAxisInput[]
    /** 矩阵的列，顺序即渲染顺序。 */
    columns?: HeatmapAxisInput[]
    /** 区间起点（含），ISO YYYY-MM-DD。未提供或非法时为空网格。 */
    startDate?: string
    /** 区间终点（含）。早于起点即空网格。 */
    endDate?: string
    /** 档数，默认 5；提供 thresholds 时档数由它决定。 */
    levels?: number
    /** 各档的下界，升序；提供后 levels 不再生效。发散色阶里它是离中点的距离，两侧共用。 */
    thresholds?: number[]
    /**
     * 色阶：sequential 从空格底色单向加深；diverging 以 midpoint 为界往两侧各自加深，
     * 低于中点取负向色、高于中点取正向色（相关系数、同比涨跌、盈亏）。缺省按数据定：出现负数即 diverging。
     * 发散色阶取数据色的发散三色，tone 与 palette 不再生效。
     */
    scale?: HeatmapScaleMode
    /** 发散色阶的中点，缺省 0。 */
    midpoint?: number
    /** 连续色阶：不分档，按数值在色阶上的确切位置着色；档位照常算，打印与读屏仍按档。缺省 false。 */
    continuous?: boolean
    /** 周首日，0 = 星期日，默认 1。 */
    firstDayOfWeek?: number
    /** 月份名与星期名的书写 locale，未提供时按宿主语言，宿主也没有时按 en-US。 */
    locale?: string
    /**
     * 文字方向。只作显式覆盖：未提供时方向从 DOM 读取，
     * 左右方向键的语义跟随视觉次序，上下键与它无关。
     */
    dir?: Direction
    /** 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 */
    tone?: Tone
    /** 色板：基础色板的十二个色相加 gray，直接指定色阶满档一端的颜色；同时提供 tone 时以色板为准。 */
    palette?: HeatmapPalette
    /** 尺寸：sm / md / lg。 */
    size?: Size
    /**
     * 播放过渡，默认开：首次出现时有数据的格子按先后从空格底色填到自己的档位色，
     * 之后的数据变化从旧档的颜色过渡到新档。关闭后直接画终态。
     */
    animated?: boolean
    /** 数值格式：详情、格子的可及名与发散色阶对照条两端共用；缺省按 locale 的常规数字写法。 */
    format?: NumberFormatSpec | ((value: number) => string)
    /** 数据重取中：保留上一帧，网格整体降低不透明度，根上 aria-busy。 */
    loading?: boolean
    /**
     * 激活的键（受控）：日期形态是 ISO 日期，矩阵形态是 `heatmapMatrixKey(row, column)`。
     * 指针与键盘都不在网格上时，键命中的那一格描出与悬停相同的一圈，用来与别的图联动；
     * 字符串之外的键不命中任何一格。
     */
    activeKey?: string | null
    /** 指针或键盘把激活的格子换掉时通知；收起时为 null。 */
    onActiveKeyChange?: (details: HeatmapActiveKeyChangeDetails) => void
    translations?: Partial<HeatmapTranslations>
    /**
     * 详情应显示哪一格：指针悬停或键盘聚焦都会走到这里，收起时为 null。
     * 详情条的内容由作者决定，组件只报告是哪一格、数值多少。
     */
    onDatumActive?: (details: HeatmapDatumDetails | null) => void
    /**
     * 一格被按下：指针点击，或焦点在格上按 Enter。载荷与 onDatumActive 同形，
     * 用来下钻到那一天或那一对行列。Space 不接，照常滚动页面。
     */
    onDatumPress?: (details: HeatmapDatumDetails) => void
  }
  context: {
    /**
     * roving 锚点：最后一次被聚焦的格，持续保留。
     * 焦点离开网格也不清空，Tab 回来时落回原处；从未聚焦过时为 null。
     */
    focusedCell: HeatmapCellRef | null
    /** 焦点当前是否实际落在某一格上；离开网格即为假，锚点不受影响。 */
    focusWithin: boolean
    /** 指针悬停的格；指针离开即为 null。 */
    hoveredCell: HeatmapCellRef | null
    /** Escape 收起过详情：收起状态保留到下一次进入或聚焦其他格子。 */
    dismissed: boolean
    /** 悬停格的落点，由事件处理器测量后写回；指针离开即清空。 */
    hoverTip: HeatmapTipRect | null
    /** 聚焦格的落点，由事件处理器测量后写回；未聚焦过时为 null。 */
    focusTip: HeatmapTipRect | null
    /** 激活的键：指针或键盘换格时写入，activeKey 给出即受控。 */
    activeKey: string | null
    /** 上一次通知过的详情身份与数值；只用于去重，不对外。 */
    notified: string | null
    /** 在播的过渡：entry 是首次出现的填色，update 是数据变化后的换色；没有在播时为 null。 */
    transition: 'entry' | 'update' | null
  }
  computed: Record<string, never>
  refs: {
    /** 根节点，由适配器注入：过渡的时长与减弱动效从它读；无 DOM 环境返回 null，此时不播过渡。 */
    getRootEl: () => HTMLElement | null
    /** 显示过的数据里有没有画得出来的格子（档位大于 0）：没有时数据到来按首次出现处理。 */
    drawn: boolean
    /** 撤掉在播过渡的计时器。 */
    stopTransition: VoidFunction | null
  }
  /** 焦点锚点与悬停都不编码进状态，状态机因此只有一个状态，逻辑全在 context 与 actions。 */
  state: 'idle'
  event:
    | { type: 'CELL.FOCUS', cell: HeatmapCellRef, tip: HeatmapTipRect | null }
    | { type: 'CELL.BLUR' }
    | { type: 'CELL.ENTER', cell: HeatmapCellRef, tip: HeatmapTipRect | null }
    | { type: 'CELL.LEAVE' }
    | { type: 'DETAIL.DISMISS' }
    | { type: 'FOCUS.SET', cell: HeatmapCellRef | null }
    | { type: 'TRANSITION.END' }
  tag: never
  guard: never
  action:
    | 'setFocusedCell'
    | 'clearFocusWithin'
    | 'setHoveredCell'
    | 'clearHoveredCell'
    | 'dismissDetail'
    | 'notifyActive'
    | 'syncTransition'
    | 'endTransition'
  effect: 'trackTransition'
}

export interface HeatmapApi<T extends PropTypes = PropTypes> {
  /** 当前形态。 */
  variant: HeatmapVariant
  /** 生效的色阶：显式给的，或按数据定出来的。 */
  scaleMode: HeatmapScaleMode
  /**
   * 对照条上的一排，作者按它逐个铺 legend-item：顺序色阶从第 0 档到满档，
   * 发散色阶从负向满档经中点到正向满档。
   */
  legendItems: readonly HeatmapLegendEntry[]
  /** 日历网格：行是星期几、列是周次，另带月份段、星期名与档位标尺。其余形态下是一张空网格。 */
  grid: HeatmapGrid
  /** 月历网格：按自然月分块；不是 month 形态时为 null。 */
  monthGrid: HeatmapMonthGrid | null
  /** 矩阵网格：行列由作者提供；不是 matrix 形态时为 null。 */
  matrixGrid: HeatmapMatrixGrid | null
  /** 最后一次被聚焦的格；从未聚焦过时为 null。 */
  focusedCell: HeatmapCellRef | null
  /** 最后一次被聚焦的日期；矩阵形态下恒为 null。 */
  focusedDate: string | null
  /** 当前占据 Tab 位的格：锚点仍在网格中即为它，否则回退为文档序首格。 */
  anchorCell: HeatmapCellRef | null
  /** 当前占据 Tab 位的日期；矩阵形态下恒为 null。 */
  anchorDate: string | null
  /** 详情应显示的格的数据：身份、原始值、档位与色阶位置；不显示时为 null。 */
  activeCell: HeatmapDatumDetails | null
  /**
   * 详情条里该写的那一格：显示时同 activeCell；隐去时留着上一回露面的那一格，淡出途中条里的字不先变空。
   * 往详情条里填内容取这一份，判断「此刻有没有激活的格」取 activeCell
   */
  tooltipCell: HeatmapDatumDetails | null
  /** 激活的键：指针、键盘或受控的 activeKey 给出的那一格；没有时为 null。 */
  activeKey: string | null
  /** 网格里一条数据都没有。 */
  empty: boolean
  /** 空态的文字：取数中写加载文案，否则写空态文案。 */
  emptyText: string
  /** 详情条当前是否显示。 */
  detailOpen: boolean
  /**
   * 对照条两端的文字，作者按它渲染 legend-label 部件。
   * 与 `getLegendLabelProps` 同源，修改 translations 两处一起变化。
   */
  legendText: { low: string, high: string }
  /** 按日期取一格；不在区间内时为 null。矩阵形态下恒为 null。 */
  cellAt: (date: string) => HeatmapCellMeta | null
  /**
   * 移动锚点。只改锚点不移动 DOM 焦点；需要焦点跟随时自行调用元素的 focus()。
   */
  setFocusedCell: (cell: HeatmapCellRef | null) => void
  /** 按日期移动锚点，等同于 `setFocusedCell({ date })`。 */
  setFocusedDate: (date: string | null) => void
  getRootProps: () => T['element']
  getGridProps: () => T['element']
  getMonthBlockProps: (props: HeatmapMonthBlockProps) => T['element']
  getRowProps: (props: HeatmapRowProps) => T['element']
  getWeekDayProps: (props: HeatmapWeekDayProps) => T['element']
  getMonthLabelProps: (props: HeatmapMonthLabelProps) => T['element']
  getRowLabelProps: (props: HeatmapRowLabelProps) => T['element']
  getColumnLabelProps: (props: HeatmapColumnLabelProps) => T['element']
  getCellProps: (props: HeatmapCellProps) => T['element']
  getTooltipProps: () => T['element']
  getLegendProps: () => T['element']
  getLegendLabelProps: (props: HeatmapLegendLabelProps) => T['element']
  getLegendItemProps: (props: HeatmapLegendItemProps) => T['element']
  getEmptyProps: () => T['element']
}
