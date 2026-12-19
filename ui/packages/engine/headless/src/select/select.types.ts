/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, ControlVariant, Direction, Layer, MachineSchema, OverlayCloseReason, Placement, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Size, Tone, Typeahead } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { SelectionValueKey } from '../shared/collection/value-codec'
import type { CollectionVirtualizer } from '../virtualizer'

/**
 * 展开时高亮的落点：
 * - selected 停在当前选中项（该项禁用时回退为首个可停留条目；无选中则不落锚点，
 *   焦点停在 content 上：指针打开走这条，打开时不能有条目看似被选中）
 * - first / last 从集合两端进入（键盘确认键在无选中时走 first）
 * - next / prev 从当前选中项起步移动一步（收起态的上下键即走这条）
 */
export type SelectFocusIntent = 'selected' | 'first' | 'last' | 'next' | 'prev'

// 适配器挂载前填入；保持缺省时副作用短路，机器状态照常转移但不定位、不挂消解层与焦点域。
export interface SelectRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 定位锚点，取字段盒（control）：列表面板与它等宽、左缘对齐。 */
  getAnchorEl: () => HTMLElement | null
  /** 触发按钮：收起与清空后焦点归还到这里。 */
  getTriggerEl: () => HTMLElement | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 焦点域容器、消解层节点，同时是条目集合的查询容器。 */
  getContentEl: () => HTMLElement | null
  /** 连打检索缓冲。随服务存活，收起时清空，收起态与展开态共用同一份。 */
  typeahead: Typeahead
}

export interface SelectOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * 用于区分用户主动取消与选完自动收起，前者常需要回滚草稿。
   */
  reason?: OverlayCloseReason
}

/** V 是选中值的类型，缺省 string；数字、对象都行，见 SelectSchema 的 valueKey。 */
export interface SelectValueChangeDetails<V = string> {
  value: V[]
}

/** 条目数据。提供 collection 时，显示文本与禁用以它为准。 */
export interface SelectNode<V = string> {
  value: V
  /** 展示文本，也是连打检索的取字来源；默认回退为值（不是字符串的值退回它的键）。 */
  label?: string
  /** 条目禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。 */
  disabled?: boolean
  /**
   * 该条选项自身的性质：危险选项写 danger、需要留意的写 warning。不写即与其余条目同档。
   * 只换字色与悬停 / 按下的面，不表达选中与校验；选中的标记与禁用都压过它。
   * 彩字不是唯一通道，要紧的差别仍要配图标或文案。整个选择器的 tone 不下发给条目。
   */
  tone?: Tone
  /**
   * 副文本，写入 item-description 部件；未提供时本条不铺该部件。
   * 它是第 2 行的说明，跟着条目走 muted 档，不跟语气；放不下一行的解释才用它，
   * 一句话能说清的写进 label。
   */
  description?: string
}

/** 读屏文案，默认英文。 */
export interface SelectTranslations {
  /** 清空按钮的可及名。 */
  clearTrigger: string
  /** 标签删除按钮的可及名，接收标签文本；经 tag 的 translations.close 写到该按钮上。 */
  deleteItem: (label: string) => string
  /** 被折叠的标签（overflow-tag）显示的文字，接收折叠的个数；默认 +N。 */
  overflowTag: (count: number) => string
  /** 列表框容器的兜底名字，作者两个名字部件（label / value-text）都未渲染时才使用。 */
  content: string
  /** 没有选项时 empty 部件里的文字。 */
  empty: string
  /** 取数在途时 loading 部件里的文字。 */
  loading: string
  /** 整表取数失败时 error 部件里的提示。 */
  loadError: string
  /** 整表取数失败后的重试按钮文字与可及名。 */
  retry: string
}

/** 标签声明的身份：代表哪个选中值。 */
export interface SelectTagProps<V = string> {
  value: V
}

/** 可见标签的数据：值与显示文本。 */
export interface SelectTagMeta<V = string> {
  value: V
  /** 值的键：字符串值即它本身，别的值是编出来的键。标签的 data-value 与列表里的 key 用它。 */
  key: string
  label: string
}

/** 单个条目的元信息，由 collection 推导，不含选中态与高亮态。 */
export interface SelectNodeMeta<V = string> {
  value: V
  /** 值的键：字符串值即它本身，别的值是编出来的键。条目的 data-value 与列表里的 key 用它。 */
  key: string
  /** node.label，没写时退回值（不是字符串的值退回它的键），恒为字符串。 */
  label: string
  disabled: boolean
  /** 该条自己写的语气；未提供时为 null。 */
  tone: Tone | null
  /** 副文本；未提供时为 null。 */
  description: string | null
}

/**
 * 条目声明的身份：值必须声明，禁用可由 collection 代为声明。
 * connect 在 Vue 的 render 期求值，此时 DOM 尚不存在，不得反查 DOM。
 */
export interface SelectItemProps<V = string> {
  value: V
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

/** 分组声明的身份：分组标题的 id 由它派生，group 与 group-label 依靠该值互相关联。 */
export interface SelectGroupProps {
  value: string
}

/**
 * V 是选中值的类型，缺省 string。机器与 DOM 只认字符串键：值进来时编成键（字符串原样，数字转字符串，
 * 对象按 valueKey），onValueChange 与 api 交出去时解回原值，选中值、条目、标签与 v-model 都是 V。
 */
export interface SelectSchema<V = string> extends MachineSchema {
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
     * 条目数据，显示文本与禁用的事实源。提供后条目部件只需声明 value，
     * 显示文本也不再从 DOM 查询。未提供时回到文本写在条目中、从 DOM 查询的方式。
     */
    collection?: SelectNode<V>[]
    /**
     * 对象值怎样取键：字段名或取值函数。同一个选项每次都是新对象（接口刚取回来）时给它；
     * 不给时按对象身份认。值不是对象时用不着。键也是条目的 data-value 与随表单提交的值。
     */
    valueKey?: SelectionValueKey<V>
    /** 完整 collection 与 Virtualizer 的焦点桥；count 必须与 collection.length 一致。 */
    virtualizer?: CollectionVirtualizer
    /**
     * 列表内容第一次展开时才挂载，默认 false（随组件一起挂载、收起时只隐藏）。挂过之后一直留着，来回开合不重建。
     * 页面上 Select 很多（表格每行一个、长表单）时打开它：收起态每个实例都背着一整份条目，挂载开销大半在这里。
     * 打开前的选中文字与收起态连打按 collection 计算；没给 collection 时，打开前选中文字退回值本身、连打不生效。
     */
    lazyMount?: boolean
    /**
     * 收起动画播完后卸载列表内容，默认 false；下次展开重新挂载。收起之后的连打按 collection 计算；
     * 没给 collection 时，收起期间换了值，选中文字退回值本身，连打不生效。
     */
    unmountOnExit?: boolean
    /**
     * 选中值。裸串是单选的简写，null 是受控且无选中，未提供（undefined）才是非受控；内部一律按数组处理。
     * 受控时 cell 直读 prop，写入只发 onValueChange 不落内部值。
     */
    value?: V | V[] | null
    /** 非受控初始选中值。与 value 同样接受裸值与 null。 */
    defaultValue?: V | V[] | null
    /** 允许选中多项。单选时选完即收起，多选时保持展开继续选。 */
    multiple?: boolean
    /** 展开态。提供即受控：内部不再自行修改，只发 onOpenChange。 */
    open?: boolean
    defaultOpen?: boolean
    /** 整个控件禁用：trigger 使用原生 disabled，隐藏 select 不参与提交。 */
    disabled?: boolean
    /** 只读：浮层照常展开与浏览，但选中值不可修改、也不可清空。 */
    readOnly?: boolean
    /** 校验错误态：trigger 标红并输出 aria-invalid。 */
    invalid?: boolean
    /** 条目加载中：列表报告 aria-busy，显示在途占位、隐藏空态占位。 */
    loading?: boolean
    /**
     * 整表取数失败：浮层里露出 error 部件（role=alert）与 retry-trigger，空态占位让位；loading 同时为真时在途占位优先。
     * 点重试钮、或浮层里没有高亮条目时按 Enter / Space，派发 onRetry；宿主重新取数时撤掉 error、置上 loading。
     */
    error?: boolean
    /** 读屏文案，默认英文。 */
    translations?: Partial<SelectTranslations>
    /** 多选标签最多显示的数量，其余折叠进 overflowCount、合成 +N 标签；默认 3（SELECT_DEFAULT_MAX_TAG_COUNT）。 */
    maxTagCount?: number
    /**
     * 多选下最多选几项。选满后没选中的条目按禁用处理：转 aria-disabled，方向键与连打检索跳过，点击与确认键都加不进去；
     * 已选的照旧可以点掉，点掉一个即腾出名额。只拦用户这一路的加选，setValue 与受控 value 原样收下。
     * 非整数向下取整，小于 1 或不是有限数时不设上限；单选下不生效。
     */
    maxSelected?: number
    /** 原生表单校验：无选中值时提交被拦截。 */
    required?: boolean
    /** 表单字段名。提供后隐藏 select 才带 name，选中值随表单一并提交。 */
    name?: string
    /** 无选中时 value-text 显示的占位文字。 */
    placeholder?: string
    /** 浮层相对锚点的首选落点，默认 bottom-start（起始缘与锚点对齐），空间不足时由定位引擎避让。 */
    placement?: Placement
    /** 浮层与锚点的间距（px），默认 8。 */
    offset?: number
    /** 方向键到达末尾是否回绕，默认 true。 */
    loop?: boolean
    /** 文字方向，默认 ltr。 */
    dir?: Direction
    /** 形态：outline / subtle / ghost，决定触发器的描边与底色使用方式。默认 outline。 */
    variant?: ControlVariant
    /** 语气：brand / neutral / success / warning / danger / info，决定聚焦与选中强调使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg，决定触发器高度、内边距与字号档位。 */
    size?: Size
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: SelectValueChangeDetails<V>) => void
    /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
    onClear?: () => void
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: SelectOpenChangeDetails) => void
    /** 整表取数失败后请求重试：点了 retry-trigger，或浮层里没有高亮条目时按了 Enter / Space。 */
    onRetry?: () => void
    /**
     * 浮层里的列表滚到末端时请求下一页：只在跨进末端的那一下派发，停在末端不重复；内容不溢出、滚不动时不派发，第一页要多到能填满浮层。
     * loading、error 或 disabled 为真时不派发，宿主收到后置上 loading、把新一页接到 collection 末尾再撤掉。取数期间照旧只报 aria-busy、已有候选原样留着；新一页接到 collection 末尾后再滚到底才派发下一次。没有下一页时不给它。
     */
    onLoadMore?: () => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，content 投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 挂载之后展开过没有（含首帧即展开）。lazyMount 下列表内容从第一次展开起才挂载，收起态连打也看它。 */
    opened: boolean
    /** 定位引擎回填的最新结果；connect 只读取它，不涉及 DOM 也不调用引擎。 */
    position: PositionResult | null
    /** 选中值。受控（value 提供）时 cell 直读 prop。单选恒为长度 ≤ 1。 */
    value: string[]
    /** 选中项的显示文本，与 value 逐项对应。由动作从 DOM 查询后回填，connect 只读取。 */
    valueText: string[]
    /** roving tabindex 的锚点，同时是方向键与确认键的起点；收起即清空。 */
    highlightedValue: string | null
    /** 本次展开的落点意图；受控回写经 CONTROLLED.OPEN 时也可读取。 */
    focusIntent: SelectFocusIntent
    /** 关闭时是否把焦点归还 trigger；Tab 与层外交互关闭时为 false。 */
    returnFocus: boolean
    /** 按压通道：Space / Enter 或触屏按住的是条目还是清空按钮。 */
    pressedPart: 'item' | 'clear-trigger' | null
    /** 按压通道：按住的条目 value；clear-trigger 没有 value，记 null。抬起、失焦或浮层收起即清空。 */
    pressedValue: string | null
    /** 标签行的列表动效已经接上；接上之前 tag-list 带 data-instant，首帧的标签一律不播进场。 */
    tagListTracked: boolean
  }
  computed: Record<string, never>
  refs: SelectRefs
  state: 'open' | 'closed'
  event:
    | { type: 'OPEN', focus?: SelectFocusIntent }
    | { type: 'TOGGLE', focus?: SelectFocusIntent }
    | { type: 'CLOSE', src?: 'esc' | 'tab' | 'interact-outside' }
    // 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    | { type: 'ITEM.HIGHLIGHT', value: string }
    | { type: 'HIGHLIGHT.CLEAR' }
    /** 持有焦点的条目离开了 DOM：浏览器不派发 focusout，由适配器如实上报。 */
    | { type: 'ITEM.LOST' }
    /** 选中条目。单选选完即收起，多选保持展开并在集合中增删该项。 */
    | { type: 'ITEM.SELECT', value: string }
    /** 整体改写选中集合（收起态连打检索、外部 setValue 都经过它）。裸串与 props 一样按单选简写处理。 */
    | { type: 'VALUE.SET', value: string | string[] }
    /** 清空全部选中（清空按钮、键盘 Delete 与 api.clear 都经过它）。 */
    | { type: 'VALUE.CLEAR' }
    | { type: 'FORM.RESET' }
    /** 条目或清空按钮被 Space / Enter 或触屏按住；disabled 是条目自身的禁用事实，由 connect 判定后随事件带入。 */
    | { type: 'PRESS.START', part: 'item' | 'clear-trigger', value?: string, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只松开 part + value 对应的那一个。 */
    | { type: 'PRESS.END', part: 'item' | 'clear-trigger', value?: string }
    /** 标签行的列表动效已接上：之后到达的标签才播进场。 */
    | { type: 'TAG_LIST.TRACKED' }
  tag: never
  guard: 'isOpenControlled' | 'isMultiple' | 'isReadOnly' | 'canPress'
  action:
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'syncOpen'
    | 'syncValueText'
    | 'markOpened'
    | 'setValue'
    | 'clearValue'
    | 'normalizeValue'
    | 'setFocusIntent'
    | 'setReturnFocus'
    | 'setHighlightedValue'
    | 'setInitialHighlightedValue'
    | 'reclaimLostFocus'
    | 'adoptVirtualizer'
    | 'clearHighlightedValue'
    | 'clearTypeahead'
    | 'resetToDefault'
    | 'startPress'
    | 'endPress'
    | 'releasePress'
    | 'releaseWhenInert'
    | 'markTagListTracked'
    | 'clearOpenedAtMount'
  effect: 'trackPosition' | 'trackLoadMore' | 'trackLayer' | 'trackTagListMotion' | 'trackPointerRest'
}

/** V 是选中值的类型：value、tags、collection 与高亮交出原值，收值的 getter 与动作也收原值。 */
export interface SelectApi<T extends PropTypes = PropTypes, V = string> {
  open: boolean
  /** 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 */
  collection: readonly SelectNodeMeta<V>[]
  /** 选中集合，按选中先后排列而非文档顺序。单选恒为长度 ≤ 1。 */
  value: V[]
  /** 选中值的键，与 value 逐项对应：字符串值即它本身，别的值是编出来的键。条目的 data-value 与随表单提交的都是它。 */
  valueKeys: string[]
  /** 选中项的文本，与 value 逐项等长对应；某项在 DOM 中查询不到条目时该项回退为值本身。 */
  valueText: string[]
  /** value-text 实际显示的文字：有选中时取其文本（多选按半角逗号加空格连接），否则取 placeholder。 */
  displayText: string
  /** 是否允许多选。 */
  multiple: boolean
  /** 校验错误态。 */
  invalid: boolean
  /** 整表取数失败。 */
  error: boolean
  /** 解析后的读屏文案；error 与 retry-trigger 没写内容时显示其中的 loadError 与 retry。 */
  translations: SelectTranslations
  /** 只读态。 */
  readOnly: boolean
  /** 当前能否清空：有选中且既不禁用也不只读。 */
  canClear: boolean
  /** 可见标签（受 maxTagCount 截断），与 value / valueText 同序。 */
  tags: SelectTagMeta<V>[]
  /** 被 maxTagCount 折叠的标签数。 */
  overflowCount: number
  /** 生效的多选上限；单选或没设上限时为 null。 */
  maxSelected: number | null
  /** +N 标签显示的文字（由 translations.overflowTag 计算）；没有折叠的标签时为空串。 */
  overflowText: string
  /** 高亮锚点；收起时为 null。 */
  highlightedValue: V | null
  setOpen: (next: boolean) => void
  setValue: (next: V | V[]) => void
  /** 清空全部选中。 */
  clear: () => void
  /** 移除一个选中值。 */
  deselect: (value: V) => void
  getRootProps: () => T['element']
  getLabelProps: () => T['element']
  /** 触发器与清空按钮的收纳容器：两者在其中并排，有值且指针落在盒上（触屏上有值即）时清空按钮替代展开指示符。 */
  getControlProps: () => T['element']
  getTriggerProps: () => T['button']
  getValueTextProps: () => T['element']
  getIndicatorProps: () => T['element']
  /** 清空按钮：不占 Tab 位；无法清空时整体隐藏；点击清空全部选中、不展开浮层，焦点送回 trigger。 */
  getClearTriggerProps: () => T['button']
  /** 标签行：收纳可见标签与 +N 标签，放在触发器中；无选中时整体 hidden。 */
  getTagListProps: () => T['element']
  /** 标签：一个选中值一个，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从本控件传下，形态按控件的面派生（outline / ghost / 默认使用淡底标签，subtle 使用描边标签），另带 data-value 记录代表的值。放在触发器中即纯展示（不渲染关闭按钮），放在外部配删除按钮可删除。 */
  getTagProps: (props: SelectTagProps<V>) => T['element']
  /** 标签文字所在的块（tag 的 label）：截断落在这一层；标签与 +N 共用。 */
  getTagLabelProps: () => T['element']
  /** 被折叠的标签合成的一个：同样是 tag 的 root，显示 overflowText、带 data-count；没有折叠的标签时 hidden。 */
  getOverflowTagProps: () => T['element']
  /** 标签删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem，禁用时保留位置、原生 disabled；点击移除所在标签的选中值；须放在标签中。 */
  getItemDeleteTriggerProps: (props: SelectTagProps<V>) => T['button']
  getPositionerProps: () => T['element']
  /** 浮层外壳：描边、底色、阴影与键盘收口都在它身上。 */
  getContentProps: () => T['element']
  /**
   * content 里的列表内容此刻该不该挂载。`present` 是适配器的退场闸门：展开中或收起动画还没播完为真。
   * 缺省恒为真；lazyMount 下没展开过为假；unmountOnExit 下闸门落下（退场播完）即为假。
   * content 节点本身始终在场，只有它的内容按此挂载。
   */
  isContentMounted: (present: boolean) => boolean
  /** 列表框本体，滚动在这一层；role=listbox 与条目的拥有关系都归它。 */
  getListProps: () => T['element']
  /** 浮层底部的操作区，是 list 的兄弟；不在列表框的拥有关系中，也不参与方向键与连打检索。 */
  getFooterProps: () => T['element']
  /**
   * 空态占位：放在 content 中、list 的兄弟。
   * 提供 collection 时由连接层按条数收放；条目手写时不写 hidden，是否显示由作者决定。
   */
  getEmptyProps: () => T['element']
  /**
   * 在途占位：与空态占位同一位置，两者不同时显示：加载期间显示它，空态让位。
   * 提供 collection 时由连接层按条数收放；条目手写时只按 loading 收放。
   */
  getLoadingProps: () => T['element']
  /** 整表取数失败的提示：与空态、在途占位同一位置，role=alert；error 为真且不在途时露出。 */
  getErrorProps: () => T['element']
  /** 整表取数失败后的重试按钮：不占 Tab 位，键盘从浮层里按 Enter / Space 重试；点击派发 onRetry。 */
  getRetryTriggerProps: () => T['button']
  /** 分组容器：role=group，条目挂在其中；分组标题经 aria-labelledby 关联。 */
  getGroupProps: (props: SelectGroupProps) => T['element']
  /** 分组标题：不是选项、不进入导航，只作为本组的可及名。 */
  getGroupLabelProps: (props: SelectGroupProps) => T['element']
  getItemProps: (props: SelectItemProps<V>) => T['element']
  getItemPrefixProps: (props: SelectItemProps<V>) => T['element']
  getItemTextProps: (props: SelectItemProps<V>) => T['element']
  getItemDescriptionProps: (props: SelectItemProps<V>) => T['element']
  getItemSuffixProps: (props: SelectItemProps<V>) => T['element']
  getItemIndicatorProps: (props: SelectItemProps<V>) => T['element']
  /**
   * 表单出口：一份视觉隐藏的原生 select，由根部件自行渲染（作者不必手写）。
   * 选项由适配器按当前值补齐，原生提交与 required 校验据此获取值。
   */
  getHiddenSelectProps: () => T['select']
}
