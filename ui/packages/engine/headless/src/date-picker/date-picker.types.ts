/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 date picker 类型契约。

import type { Cleanup, ControlVariant, Direction, Layer, MachineSchema, OverlayCloseReason, Placement, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Service, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { CalendarPickerApi, CalendarPickerSchema, CalendarPickerTranslations } from '../calendar-picker/calendar-picker.types'
import type { DateFieldSchema, DateFieldSegmentProps, DateFieldSegmentState, DateSegmentPlaceholders, DateSegmentSet } from '../date-field/date-field.types'
import type { CalendarGranularity, CalendarPeriodValue, CalendarView, CalendarViewChangeDetails } from '../shared/calendar'
import type { ResolvedTimeStep, TimeStep, TimeUnavailablePredicate } from '../shared/time/time-constraint'
import type { TimeHourCycle } from '../time-field/time-field.types'
import type { TimePickerColumn, TimePickerColumnUnit } from '../time-picker/time-picker.types'
import type { DatePickerTimeGranularity } from './date-picker.time'

/** 值的来源；calendar 与 preset 两路参与选完即收起的判定，field 是段位输入。 */
export type DatePickerValueSource = 'calendar' | 'preset' | 'field' | 'api'

/**
 * 读屏文案，默认英文。内嵌日历的文案（今天）原样转交给日历。
 */
export interface DatePickerTranslations extends CalendarPickerTranslations {
  /** 快捷选项列的名字。 */
  presets: string
  /** 清空按钮的名字。 */
  clearTrigger: string
  /** 带时间时浮层底部确认钮的文字，标准结构铺这颗钮时用它。 */
  confirmTrigger: string
  /** 小时列的名字。 */
  hour: string
  /** 分钟列的名字。 */
  minute: string
  /** 秒列的名字。 */
  second: string
  /** 上下午列的名字（12 小时制下才有这一列）。 */
  dayPeriod: string
  /** 多选标签删除按钮的可及名，接收标签文本；默认 `Delete <label>`。 */
  deleteItem: (label: string) => string
  /** 被折叠的标签（+N）显示的文字，接收折叠的个数；默认 +N。 */
  overflowTag: (count: number) => string
}

/** 多选时一枚标签：value 是它代表的选中值（ISO 串），label 是按粒度与 locale 排出来的显示文本。 */
export interface DatePickerTagMeta {
  value: string
  label: string
}

export interface DatePickerTagProps {
  /** 它代表哪个选中值。 */
  value: string
}

export interface DatePickerHiddenInputProps {
  /** 多选时一个选中值一份原生输入：传这个值，产出的就是它那一份。 */
  value: string
}

/**
 * 一条快捷选项。
 *
 * value 同时是写入的日期与该项的身份：单日是一条 ISO 日期串，多选用 `/` 拼接多天
 * （`2026-08-15/2026-08-21`）。日期由作者计算后传入，`date-picker.presets` 中提供
 * `datePickerPresetDay`。
 */
export interface DatePickerPreset {
  value: string
  /** 显示文案，同时是该项的可及名。 */
  label: string
  /** 禁用该项：方向键仍可停留，但按下不写值。 */
  disabled?: boolean
}

/** 一条快捷选项的当前状态，连接层计算后透出，各适配器按它渲染。 */
export interface DatePickerPresetState extends DatePickerPreset {
  /** 拆开的日期，单选恒为一条，多选可以多条。 */
  dates: string[]
  /**
   * 不可按下：作者标记了 disabled、日期数与选择模式不匹配（单选提供了多条）、
   * 或有日期落在 min / max 之外 / 被 isDateUnavailable 判定不可用。
   */
  disabled: boolean
  /** 当前选中集合的日期段与它逐位相同；showTime 下不比较时间段。 */
  selected: boolean
}

/** 选项声明自身是哪一条（值即身份）。 */
export interface DatePickerPresetProps {
  value: string
}

/** 内嵌时间面板的列单位：上下午列只在 12 小时制下出现，恒排末位。 */
export type DatePickerTimeUnit = TimePickerColumnUnit

/**
 * 接了按压通道的部件，按 key 记住正被按住的那一个：
 * 清空钮、触发钮、确认钮各一，快捷选项按其值、时间格按「列:值」。日历里的部件由 calendar-picker 自己的机器记。
 */
export type DatePickerPressedKey = 'clear' | 'trigger' | 'confirm' | `preset:${string}` | `time-item:${DatePickerTimeUnit}:${string}`

/** 时间列声明自身的单位。 */
export interface DatePickerTimeColumnProps {
  unit: DatePickerTimeUnit
}

/** 时间选项声明所属的列与自身的值（两位补零的显示串；上下午列写 '00' / '01'）。 */
export interface DatePickerTimeItemProps {
  unit: DatePickerTimeUnit
  value: string
}

export interface DatePickerOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * Escape 报 esc，点在浮层外或焦点移出浮层报 interact-outside；再点一次日历钮或输入行、
   * 在段位上按 Enter、按确认钮报 close-trigger；选中日期或快捷选项随之收起报 selection；代码调用报 programmatic。
   */
  reason?: OverlayCloseReason
}

export interface DatePickerValueChangeDetails {
  /** 选中日期集合，ISO 串。单选模式下也是数组（长度 ≤ 1）。 */
  value: string[]
}

export interface DatePickerFocusChangeDetails {
  /** 新的聚焦日，ISO 串。它同时决定日历展示哪个月。 */
  focusedValue: string
}

// 适配器挂载前填入；保持缺省时副作用一律短路，机器状态照常转移。
export interface DatePickerRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 定位锚点，取整个输入行（control）。 */
  getAnchorEl: () => HTMLElement | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 焦点域容器与消解层节点，同时是查找聚焦日格子的查询容器。 */
  getContentEl: () => HTMLElement | null
}

export interface DatePickerSchema extends MachineSchema {
  props: {
    /**
     * 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。
     * 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。
     */
    labelled?: boolean
    /**
     * 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。
     * 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。
     */
    ariaLabel?: string
    /**
     * 选中值，ISO 串。提供即受控：读取直取 prop，写入只发 onValueChange 不落内部值。
     * 单选可写裸串，内部一律归一为数组。
     */
    value?: string | string[]
    defaultValue?: string | string[]
    /** 展开态。提供即受控：内部不再自行修改，只发 onOpenChange。 */
    open?: boolean
    defaultOpen?: boolean
    /** 可选范围下界（含当天），ISO 串。日历与分段输入共用这一条。 */
    min?: string
    /** 可选范围上界（含当天），ISO 串。 */
    max?: string
    /**
     * 决定周首日、月份文案与段位先后（zh-CN 年月日、en-US 月日年）。
     * 未提供时按宿主语言，宿主也没有时按 en-US。
     */
    locale?: string
    /** 判定今天与格式化文案使用的时区，默认取宿主本地时区。 */
    timeZone?: string
    /**
     * 周首日，0 = 星期日 … 6 = 星期六（与日历选择器同一套写法）；不给按 locale。
     * 只改浮层日历的表头、每一行的行首与 Home / End，月份名、星期名与段位先后仍按 locale。
     */
    firstDayOfWeek?: number
    /** 选择模式，默认 single。区间选择是另一个组件（日期范围选择器）。 */
    /** 多选：选中的周期在输入行里排成标签；缺省单选。 */
    multiple?: boolean
    /**
     * multiple 下最多选几个周期，交给内嵌日历：选满后没选中的格子不可再加选，已选的仍可点掉。
     * 带的日期比它多的快捷选项不可按下。非整数向下取整，小于 1 或不是有限数时不设上限。
     */
    maxSelected?: number
    /** 多选时输入行最多摆几枚标签，其余折进 +N 那一枚；默认 3。 */
    maxTagCount?: number
    /** 不可用判定，接收 ISO 串。界外与判定为真的日期同等处理。 */
    isDateUnavailable?: (value: string) => boolean
    /** 整个控件禁用：trigger 为原生 disabled，段位退出 Tab 序列，日历格子全部为 aria-disabled。 */
    disabled?: boolean
    /** 只读：浮层照常展开、日历照常翻月浏览，但选中值不可修改。 */
    readOnly?: boolean
    /**
     * 清空能力，默认开启：有值且改得动时露出清空按钮。
     * 写 false 即关掉：清空按钮恒带 hidden 收起、标准结构不再铺它，api.clear() 也被拦下；段位上按退格逐段清值照旧。
     */
    clearable?: boolean
    /**
     * 校验失败：段位报告 aria-invalid，各角色节点带 data-invalid。
     * 未提供时也会自行判定：已填齐但越界。
     */
    invalid?: boolean
    /** 必填标注，写入每一段的 aria-required。 */
    required?: boolean
    /** 表单字段名；提供后隐藏输入才带 name，ISO 串随表单一并提交。 */
    name?: string
    /** 选择粒度；与 multiple 正交。输入行与周期网格都由它决定。 */
    granularity?: CalendarGranularity
    /**
     * 面板当前所在的层级。提供即受控；未提供时跟随 granularity，每次展开都回到目标粒度。
     * 点击标题中的年 / 月会修改它。
     *
     * 没有配套的 defaultActiveView：面板每次展开都会重置该档，非受控初值没有生效时刻，
     * 提供后也观察不到任何效果。修改初始层级使用 granularity。
     */
    activeView?: CalendarView
    /**
     * 输入行铺设的段。未提供时按 granularity 推导：按周为「2026-33」、按月为「2026-05」、
     * 按季度为「2026-Q2」、按年为「2026」，按天则按 locale 排列年月日。
     */
    segments?: DateSegmentSet
    /**
     * 占位。给字符串是整条占位：一段都没填、焦点也不在段上时，输入行显示这句文字（「请选择生效时间」），
     * 焦点进到段上即换回段位。给对象是逐段的占位串，覆盖内置的 yyyy / mm / dd。
     */
    placeholder?: string | DateSegmentPlaceholders
    /**
     * 快捷选项（「今天」「明天」等）。提供后浮层中多出一列，点击即整份写入选中值。
     * 日期需计算后传入：连接层每帧求值，把 `today()` 放进渲染期会跨零点得出两个结果。
     * 与 multiple 不匹配（单选提供了多条）、落在 min / max 之外或被 isDateUnavailable 判定不可用的选项
     * 自动不可按下；showTime 下写入的日期附带当前已选的时间。
     */
    presets?: DatePickerPreset[]
    /** 展示的连续日历面板数；默认 1。 */
    visibleCount?: number
    /** 日历恒渲染六行，默认开启。关闭后网格按当月实际周数收缩，翻页时浮层高度随之变化。 */
    fixedWeeks?: boolean
    /**
     * 初始聚焦日，ISO 串；同时决定展开时先落在哪一页。
     * 未提供时回退为首个选中值，再回退为今天。表单重置回到该值。
     */
    defaultFocusedValue?: string
    /** 形态：outline / subtle / ghost，决定输入行的描边与底色使用方式。默认 outline。 */
    variant?: ControlVariant
    /** 语气：brand / neutral / success / warning / danger / info，决定聚焦与选中强调使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg，输入行与浮层中的日历格一并换档。 */
    size?: Size
    /** 浮层相对锚点的首选落点，默认 bottom-start（起始缘与锚点对齐），空间不足时由定位引擎避让。 */
    placement?: Placement
    /** 文字方向，默认 ltr。只改写浮层在行内轴上 start 与 end 的落点。 */
    dir?: Direction
    /** 浮层与锚点的间距（px），默认 8。 */
    offset?: number
    translations?: Partial<DatePickerTranslations>
    /** 选完即收起，默认 true。多选不收起。 */
    closeOnSelect?: boolean
    /**
     * 第一次展开时才挂载 content 里的面板（日历、快捷选项、时间列与底栏），默认 false。页面上日期选择器很多（表格每行一个）时，
     * 收起态每个实例背着的整张日历是挂载开销的大头。positioner 与 content 节点照旧常驻；日历的状态归机器，不随面板挂卸丢掉。
     */
    lazyMount?: boolean
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。 */
    unmountOnExit?: boolean
    /**
     * 一体化时间：值升格为 'YYYY-MM-DDTHH:mm[:ss]'，面板中多出时间列，
     * 选完日期不收起、由确认按钮收口。只在 day + single 下生效。
     * 此时 min / max 可以带时间段（'2026-09-28T09:30'）：日历按日期段收，时间列在与它同一天时按时间段标不可选。
     */
    showTime?: boolean
    /** showTime 的时间段精度，默认 minute。 */
    timeGranularity?: DatePickerTimeGranularity
    /**
     * showTime 的小时制，缺省按 locale 推断（与 TimePicker 同一口径，没给 locale 时 24）。12 时时间列多出上下午列、输入行的时刻段后面多出上下午段；
     * 值仍是 24 小时制的 ISO 串。
     */
    hourCycle?: TimeHourCycle
    /** showTime 时间列按单位的步进：`{ hour?, minute?, second? }`，各单位缺省 1。只影响列里的格，不限制段位上手动输入的数。 */
    timeStep?: TimeStep
    /**
     * showTime 时间列的逐格可选性。value 是两位补零的格值，时列恒按 24 小时制给出；
     * context 带已选的时（24 小时制）与分、这份时间所属的日期（date，还没有值时是聚焦日），index 恒为 null。
     * 判定为真的格子仍可聚焦，只是按不下去，与 min / max 之外的时刻同等对待。
     */
    isTimeUnavailable?: TimeUnavailablePredicate
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: DatePickerValueChangeDetails) => void
    /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
    onClear?: () => void
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: DatePickerOpenChangeDetails) => void
    /**
     * 聚焦日变化（方向键、翻月、展开、段位输入都会发出）。
     * 网格由外部渲染，不监听该事件时日历不会换月。
     */
    onFocusedValueChange?: (details: DatePickerFocusChangeDetails) => void
    /** 面板所在层级变化（点击标题向上、点击格子向下都会发出）；受控时是唯一出口。 */
    onActiveViewChange?: (details: CalendarViewChangeDetails) => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，content 投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 挂载之后展开过没有（含首帧即展开）。lazyMount 下 content 里的面板从第一次展开起才挂载。 */
    opened: boolean
    /** 定位引擎回填的最新结果；connect 只读取它，不涉及 DOM 也不调用引擎。 */
    position: PositionResult | null
    /** 选中集合，恒为数组。受控（value 提供）时直读 prop。 */
    value: string[]
    /**
     * 聚焦日，ISO 串；同时决定日历展示哪个月。内嵌日历的聚焦日恒由这里受控。
     * null 表示尚未确定，由连接层回退为选中值或今天。
     */
    focusedValue: string | null
    /** 面板当前所在的层级。受控（activeView 提供）时 cell 直读 prop。 */
    activeView: CalendarView
    /** 收起时是否把焦点归还给展开前的控件；Tab 与层外交互关闭时为 false。 */
    returnFocus: boolean
    /**
     * 本轮展开是否把焦点移入浮层。
     * 点击输入行展开时为假：该操作的意图是编辑段位，移走焦点后无法输入。
     */
    moveFocusIn: boolean
    /**
     * 按压通道：Space / Enter 或触屏手指按下到松开之间正被按住的那一个，该部件投影 data-pressed；
     * 没有按住时为 null。抬起、失焦、指针取消或浮层收起时即撤下。
     */
    pressed: DatePickerPressedKey | null
    /** 标签行的列表动效接上了：此前首帧就在的标签直接呈现，之后到达的才播进场。 */
    tagListTracked: boolean
  }
  computed: Record<string, never>
  refs: DatePickerRefs
  state: 'open' | 'closed'
  event:
    // src 记下这次是从哪儿展开的：点输入行那一路不把焦点搬进浮层（用户点段位是为了打字）
    | { type: 'OPEN', src?: 'trigger' | 'control' }
    | { type: 'TOGGLE', src?: 'trigger' | 'control' }
    | { type: 'CLOSE', src?: 'esc' | 'tab' | 'interact-outside' | 'close-trigger' }
    // 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    /** 整体改写选中集合。src 决定是否一并收起浮层。 */
    | { type: 'VALUE.SET', value: string[], src?: DatePickerValueSource }
    | { type: 'VALUE.CLEAR' }
    /** 多选时摘掉一个选中值：标签的删除钮与触发钮上的退格都经它。 */
    | { type: 'VALUE.REMOVE', value: string }
    | { type: 'TAG_LIST.TRACKED' }
    /** 聚焦日改写：日历中移动焦点、翻月都经它回到编排状态机。 */
    | { type: 'FOCUSED.SET', value: string }
    /** 切换到另一层级：点击标题向上、点击格子向下，都由日历经它回到编排状态机。 */
    | { type: 'VIEW.SET', activeView: CalendarView }
    | { type: 'FORM.RESET' }
    /**
     * 按压通道（shared/press）：某个部件被 Space / Enter 或触屏按住，key 说的是哪一个；
     * disabled 是 connect 按该部件自己的可按性（快捷选项的逐条禁用、清空钮的可清、确认钮的显隐）带来的事实。
     */
    | { type: 'PRESS.START', key: DatePickerPressedKey, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只收自己那一下。 */
    | { type: 'PRESS.END', key: DatePickerPressedKey }
  tag: never
  guard: 'isOpenControlled' | 'closesOnSelect' | 'canPress'
  action:
    | 'followColumnSelection'
    | 'startPress'
    | 'endPress'
    | 'releasePress'
    | 'releaseWhenInert'
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'syncOpen'
    | 'setReturnFocus'
    | 'setMoveFocusIn'
    | 'setValue'
    | 'clearValue'
    | 'setFocusedValue'
    | 'syncFocusedValue'
    | 'setActiveView'
    | 'resetActiveView'
    | 'focusSelectedDay'
    | 'resetToDefault'
    | 'clearOpenedAtMount'
    | 'markOpened'
    | 'removeValue'
    | 'markTagListTracked'
  effect: 'trackPosition' | 'trackLayer' | 'trackColumnScroll' | 'trackTagListMotion'
}

/**
 * 各状态机的句柄。编排状态机负责开合与两侧值同步，
 * 选日期 / 翻月 / 键盘导航归 calendar，分段输入归 date-field。
 */
export interface DatePickerServices {
  root: Service<DatePickerSchema>
  calendar: Service<CalendarPickerSchema>
  /** 分段输入。 */
  field: Service<DateFieldSchema>
}

/**
 * 内嵌分段输入对外暴露的部分。
 *
 * 不含 DateFieldApi 的 root / label / control：这三个部件由日期选择器自身的角色节点承担
 * （input 即 role=group 的分段容器）。
 */
export interface DatePickerFieldApi<T extends PropTypes = PropTypes> {
  /** ISO 串；段位未填齐时为 null。 */
  value: string | null
  /** 分段输入解析后的语言标记：段序与段间分隔符跟着它走。 */
  locale: string
  /** 逐段投影，文档序即 locale 决定的段序。 */
  segments: DateFieldSegmentState[]
  /** 段位已填齐。 */
  complete: boolean
  /** 没有任何段已填。 */
  empty: boolean
  /** 已填齐但落在 min / max 之外。 */
  outOfRange: boolean
  /** 作者的声明（按下标或按段名）落在哪一段上；没有落点时缺席。 */
  segmentOf: (props: DateFieldSegmentProps) => DateFieldSegmentState | undefined
  getSegmentProps: (props: DateFieldSegmentProps) => T['element']
  /**
   * 表单出口：一份 type=hidden 的原生输入，值是 ISO 串。
   * 多选时一个选中值一份同名输入：传 `{ value }` 产出那一份，不传仍是首个选中值那一份。
   */
  getHiddenInputProps: (props?: DatePickerHiddenInputProps) => T['input']
}

export interface DatePickerApi<T extends PropTypes = PropTypes> {
  open: boolean
  /** 选中集合，ISO 串；形状不随模式变化。 */
  value: string[]
  /** 首个选中值；无选中时为 null。 */
  valueAsString: string | null
  multiple: boolean
  /** single 的规范化周期值；multiple 没有连续区间语义，返回 null。 */
  periodValue: CalendarPeriodValue | null
  /** 生效聚焦日（三路收口后的结果），恒非空。日历展示哪个月由它决定。 */
  focusedValue: string
  /** 作者选择的粒度。 */
  granularity: CalendarGranularity
  /** 面板当前所在的层级。 */
  activeView: CalendarView
  disabled: boolean
  readOnly: boolean
  /** 校验失败：作者标记的或越界。 */
  invalid: boolean
  /** 清空按钮当前是否可按。 */
  canClear: boolean
  /** 清空能力是否开启（clearable 没写成 false）。 */
  clearable: boolean
  /** 多选时可见的标签（受 maxTagCount 截断），与 value 同序；单选恒为空数组。 */
  tags: DatePickerTagMeta[]
  /** 被 maxTagCount 折叠的标签数。 */
  overflowCount: number
  /** +N 标签显示的文字（由 translations.overflowTag 计算）；没有折叠的标签时为空串。 */
  overflowText: string
  /** 多选时摘掉一个选中值。 */
  deselect: (value: string) => void
  setOpen: (next: boolean) => void
  setValue: (next: string[]) => void
  /** 发起清空；关掉 clearable 时不生效，无条件清空用 setValue([])。 */
  clear: () => void
  /** 直接切换到某一层级。 */
  setActiveView: (next: CalendarView) => void
  /** 快捷选项逐条的状态，数据顺序。未提供 presets 时为空数组。 */
  presets: readonly DatePickerPresetState[]
  /** showTime 生效（已开启且为单选模式）。 */
  showTime: boolean
  /** 时间列（时 / 分[/ 秒][/ 上下午]），格按步进取样；未开启 showTime 时为空数组。 */
  timeColumns: readonly TimePickerColumn<DatePickerTimeUnit>[]
  /** 当前时间段（'HH:mm[:ss]'）；尚无值时为 null。 */
  timeValue: string | null
  /** 时间列与时刻段实际生效的小时制。 */
  hourCycle: TimeHourCycle
  /** 实际生效的按单位步进。 */
  timeStep: ResolvedTimeStep
  /** 某一格显示的文字：数字列即格值，上下午列按 locale 给出「上午 / 下午」。各适配器都用它填字。 */
  getTimeItemText: (props: DatePickerTimeItemProps) => string
  /** 某一格按不下去：落在 min / max 之外、被 isTimeUnavailable 判为不可用，或整个控件禁用。 */
  isTimeItemDisabled: (props: DatePickerTimeItemProps) => boolean
  /** 内嵌日历：选日期、翻月、键盘导航都在它身上。 */
  calendar: CalendarPickerApi<T>
  /** 解析后的文案：作者给的 translations 盖在当前语言包上。 */
  translations: DatePickerTranslations
  /** 内嵌分段输入。 */
  field: DatePickerFieldApi<T>
  getRootProps: () => T['element']
  getLabelProps: () => T['element']
  getControlProps: () => T['element']
  /**
   * 标签行：多选时放在盒里，收纳可见标签与 +N 标签；没有选中时承载整条占位。单选时整体 hidden。
   */
  getTagListProps: () => T['element']
  /** 标签：一个选中值一个，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从本控件传下，形态按盒的面派生，另带 data-value。 */
  getTagProps: (props: DatePickerTagProps) => T['element']
  /** 标签文字所在的块（tag 的 label）：截断落在这一层；标签与 +N 共用。 */
  getTagLabelProps: () => T['element']
  /** 被折叠的标签合成的一个：同样是 tag 的 root，显示 overflowText、带 data-count；没有折叠的标签时 hidden。 */
  getOverflowTagProps: () => T['element']
  /**
   * 标签删除按钮：即所在标签那份 tag 的 close-trigger，可及名使用 translations.deleteItem。
   * 不占 Tab 位、按下不夺焦；键盘在触发钮上按退格删掉最后一个。
   */
  getItemDeleteTriggerProps: (props: DatePickerTagProps) => T['button']
  /** role=group 的分段容器，段位挂在其中；多选时整体 hidden，选中值改由标签行呈现。 */
  getSegmentGroupProps: () => T['element']
  getTriggerProps: () => T['button']
  getClearTriggerProps: () => T['button']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  /** 快捷选项列（role=listbox）；未提供 presets 时带 hidden。 */
  getPresetGroupProps: () => T['element']
  /** 一条快捷选项（role=option）：点击把整份日期写入选中值。 */
  getPresetProps: (props: DatePickerPresetProps) => T['element']
  /** 内嵌日历的挂载点，同时充当日历的根节点。 */
  getCalendarProps: () => T['element']
  /** 时间列容器（时 / 分[/ 秒]各一列）；未开启 showTime 时带 hidden。 */
  getTimeColumnProps: (props: DatePickerTimeColumnProps) => T['element']
  /** 时间选项：点击把该单位写入值（没有日期时以聚焦日作为日期段起值）。 */
  getTimeItemProps: (props: DatePickerTimeItemProps) => T['element']
  /** 浮层底部的操作区：放在 content 中、排在面板主体之后，确认按钮通常写在这里；不进入任何集合的拥有关系，方向键也无法到达。 */
  getFooterProps: () => T['element']
  /** 确认按钮：showTime 的收口；未开启 showTime 时带 hidden。 */
  getConfirmTriggerProps: () => T['button']
  /**
   * content 里的面板此刻该不该挂载。`present` 是适配器的退场闸门：展开中或收起动画还没播完为真。
   * 缺省恒为真；lazyMount 下没展开过为假；unmountOnExit 下闸门落下（退场播完）即为假。
   * positioner 与 content 节点不受它管，一向常驻。
   */
  isContentMounted: (present: boolean) => boolean
}
