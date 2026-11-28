/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 mention 类型契约。

import type { Cleanup, ControlVariant, Direction, Layer, MachineSchema, OverlayCloseReason, Placement, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'

/** 输入宿主元素。状态机只使用 value、selectionStart / selectionEnd 与 setSelectionRange，两种标签都提供。 */
export type MentionInputEl = HTMLInputElement | HTMLTextAreaElement

/** 输入框渲染的标签：单行 input（默认）或多行 textarea。 */
export type MentionInputHost = 'input' | 'textarea'

/** 输入部件声明宿主标签，connect 据此决定是否写入 type 与组合框角色。 */
export interface MentionInputProps {
  /** 默认 input。 */
  as?: MentionInputHost
}

/**
 * 一条插入正文的提及：选中候选时记下，正文改动时跟着挪位置。
 * 改动碰到它的内部（在中间插字、删掉其中几个字）即不再算提及，退回普通文字。
 */
export interface MentionRange {
  /** 候选的值。 */
  value: string
  /** 插入的文本（不含前缀）。 */
  label: string
  /** 该条提及使用的前缀。 */
  prefix: string
  /** 前缀首字符在正文中的下标。 */
  start: number
  /** 提及文本之后的下标；插入时附带的那个空格不算在内。 */
  end: number
}

/**
 * 光标处的一次触发。
 * index 是前缀首字符在正文中的下标，query 是前缀之后到光标之间的片段（不含空白）。
 */
export interface MentionTrigger {
  /** 命中的前缀串。 */
  prefix: string
  /** 前缀在正文中的起始下标。 */
  index: number
  /** 前缀到光标之间的查询串，宿主据此过滤候选。 */
  query: string
}

/** 候选数据。提供 collection 时，显示文本与禁用以它为准。 */
export interface MentionNode {
  value: string
  /** 展示文本，也是插回正文的文字；默认回退为 value。 */
  label?: string
  /** 候选禁用：方向键跳过它，点击与回车都不选中它。 */
  disabled?: boolean
  /**
   * 该条候选自身的性质：需要留意的写 warning、已停用的写 danger。不写即与其余候选同档。
   * 只换字色与悬停 / 按下的面，不表达选中与校验；禁用压过它。
   * 彩字不是唯一通道，要紧的差别仍要配图标或文案。整个提及框的 tone 不下发给候选。
   */
  tone?: Tone
  /**
   * 副文本，写入 item-description 部件；未提供时本条不铺该部件。
   * 它是第 2 行的说明，跟着条目走 muted 档，不跟语气；放不下一行的解释才用它，
   * 一句话能说清的写进 label。
   */
  description?: string
}

/** 单个候选的元信息，由 collection 推导。 */
export interface MentionNodeMeta {
  value: string
  /** node.label ?? node.value，恒为字符串。 */
  label: string
  disabled: boolean
  /** 该条自己写的语气；未提供时为 null。 */
  tone: Tone | null
  /** 副文本；未提供时为 null。 */
  description: string | null
}

/** 条目声明的身份：值必须声明，禁用可由 collection 代为声明。 */
export interface MentionItemProps {
  value: string
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

/** 组件自带的固定文案，作者按自己的语言提供。 */
export interface MentionTranslations {
  /** 候选浮层的可及名，默认 'Mentions'。role=listbox 必须有名字。 */
  content?: string
  /**
   * 输入框的可及名。未提供时整条不输出：作者自行编写 `<label for>` 或直接在 input 部件上
   * 标注 aria-label 时，输出一条空的 aria-label 会覆盖作者的声明。
   */
  input?: string
  /** 没有候选时空态的缺省文字。 */
  empty?: string
  /** 候选取数在途时在途占位的缺省文字。 */
  loading?: string
}

export interface MentionValueChangeDetails {
  /** 整段正文。提及不是独立的值，直接写在正文中。 */
  value: string
}

export interface MentionQueryChangeDetails {
  /** 当前查询串；没有触发时为 null。 */
  query: string | null
  /** 触发本次查询的前缀；没有触发时为 null。 */
  prefix: string | null
}

export interface MentionItemSelectDetails {
  /** 被选中候选的值。 */
  value: string
  /** 实际插入正文的文本。 */
  label: string
  /** 该条提及使用的前缀。 */
  prefix: string
}

export interface MentionOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * Escape 报 esc；点在候选外、焦点离开输入框报 interact-outside；Tab 报 tab；没有可提交的候选时按 Enter 报 close-trigger；
   * 选中候选报 selection。候选随正文与光标自动收起（打了空格、删掉触发符、光标挪出、改写正文）不是一次关闭手势，
   * 与代码调用（close()）一样报 programmatic。
   */
  reason?: OverlayCloseReason
}

// 适配器在挂载前填入 DOM 环境、定位引擎与元素 getter；缺省时副作用一律短路。
export interface MentionRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 消解层节点，同时是候选集合的查询容器。 */
  getContentEl: () => HTMLElement | null
  /** 输入框本体，同时是浮层的定位锚点：插入后的光标落位也写在它身上。 */
  getInputEl: () => MentionInputEl | null
}

export interface MentionSchema extends MachineSchema {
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
     * 打开候选的前缀字符，默认 '@'。提供数组即多种前缀并存，宿主按 onQueryChange 报回的 prefix 分流。
     * 前缀必须紧跟在行首或空白之后，邮箱地址中的 @ 因此不会误触发。
     */
    triggerPrefix?: string | string[]
    /**
     * 候选数据，显示文本与禁用的事实源。过滤仍由调用方完成：传入的即当前应显示的候选。
     * 组件不负责筛选，只负责交出查询串。
     */
    collection?: MentionNode[]
    /** 整段正文。提供即受控：cell 直读 prop，写入只发 onValueChange 不落内部值。 */
    value?: string
    defaultValue?: string
    /** 整个控件禁用：输入框使用原生 disabled，候选一概不打开。 */
    disabled?: boolean
    /** 只读：正文仍可聚焦与复制，不可修改，候选也不打开。 */
    readOnly?: boolean
    /** 必填：输入框带原生 required 与 aria-required，随表单校验；星号由外层的字段壳绘制。 */
    required?: boolean
    /** 校验失败标注：描边与聚焦环换为失败色，同时经 aria-invalid 上报。 */
    invalid?: boolean
    /** 候选加载中：候选面板报告 aria-busy，显示在途占位、隐藏空态占位。 */
    loading?: boolean
    /** 输入框占位文字。未提供时整条不输出，作者写在 input 部件上的声明因此得以保留。 */
    placeholder?: string
    /** 表单字段名；提供后输入框才带 name，整段正文随表单一并提交。 */
    name?: string
    /** 方向键到达末尾是否回绕，默认 true。 */
    loop?: boolean
    /** 浮层相对锚点的首选落点，默认 bottom-start（起始缘与锚点对齐），空间不足时由定位引擎避让。 */
    placement?: Placement
    /** 文字方向，默认 ltr。只改写浮层在行内轴上 start 与 end 的落点。 */
    dir?: Direction
    /** 浮层与锚点的间距（px），默认 8。 */
    offset?: number
    translations?: MentionTranslations
    /** 形态：outline / subtle / ghost，决定输入框的描边与底色使用方式。默认 outline。 */
    variant?: ControlVariant
    /** 语气：brand / neutral / success / warning / danger / info，决定聚焦与高亮使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg，决定输入框内边距与字号档位。 */
    size?: Size
    /** 正文变化回调；受控时是唯一出口。 */
    onValueChange?: (details: MentionValueChangeDetails) => void
    /** 查询串变化回调：调用方据此重新过滤候选。收起时报告 null。 */
    onQueryChange?: (details: MentionQueryChangeDetails) => void
    /** 候选被插入正文时回调，附带是哪一条。 */
    onItemSelect?: (details: MentionItemSelectDetails) => void
    /** 浮层开合回调。 */
    onOpenChange?: (details: MentionOpenChangeDetails) => void
  }
  context: {
    /** 定位引擎回填的最新结果；connect 只读取它，不涉及 DOM 也不调用引擎。 */
    position: PositionResult | null
    /** 整段正文。受控（value 提供）时 cell 直读 prop。 */
    value: string
    /** 光标处的触发；null 即当前没有触发。 */
    trigger: MentionTrigger | null
    /** 被 Escape 关闭过的触发点下标：光标不离开该位置就不再自动展开。 */
    dismissedIndex: number | null
    /** 高亮候选，经 aria-activedescendant 上报给读屏；收起即清空。焦点始终不在它身上。 */
    highlightedValue: string | null
    /** 当前候选条数；null 表示尚未结算。 */
    itemCount: number | null
    /**
     * 正文里插入过的提及，按出现先后排列。正文每改一次就按改动挪一次位置，被改到内部的那几条撤掉。
     * 光标紧贴其中一条时，Backspace / Delete 整条删掉，不逐字退格。
     */
    mentions: MentionRange[]
    /** mentions 里的位置对应的是哪一版正文；与当前正文不同时先按两者的差挪位置。 */
    mentionsSource: string
    /**
     * 按压通道：触屏按住的候选 value；抬起、指针取消或浮层收起即清空。
     * 焦点恒在输入框，Enter 在同一次 keydown 里插入并收起，键盘那一路没有可见的按住帧，只有触屏进这条通道。
     */
    pressedValue: string | null
  }
  computed: Record<string, never>
  refs: MentionRefs
  state: 'open' | 'closed'
  event:
    | { type: 'OPEN' }
    /** src 记收起的手势：层外按下与失焦、Tab、没有可提交候选时的 Enter；随正文自动收起与代码调用不带。 */
    | { type: 'CLOSE', src?: 'interact-outside' | 'tab' | 'close-trigger' }
    /** 消解层收到 Escape：收起并记录该位置，光标不移开就不再自动展开。 */
    | { type: 'ESCAPE' }
    /** 用户修改了正文。caret 是修改完成时的光标位置。 */
    | { type: 'INPUT.CHANGE', value: string, caret: number }
    /** 正文未变、光标移动（点击、左右方向键、Home/End）。value 用于识别 DOM 是否已同步。 */
    | { type: 'CARET.SYNC', value: string, caret: number }
    /** 程序化改写整段正文：落值并收起浮层。 */
    | { type: 'VALUE.SET', value: string }
    | { type: 'ITEM.HIGHLIGHT', value: string }
    /** 把候选插入正文。label 是条目当前的显示文本，由调用方在事件发生时从 DOM 获取。 */
    | { type: 'ITEM.SELECT', value: string, label?: string }
    /**
     * 候选集合可能已变化，重新结算条数并检查高亮是否悬空。
     * 适配器每次提交完 DOM 都要发一次：过滤由调用方完成，状态机无法预知何时变化。
     */
    | { type: 'ITEMS.SYNC' }
    | { type: 'FORM.RESET' }
    /** 把起点在 start 的那条提及整条删掉，光标落到 start。 */
    | { type: 'MENTION.DELETE', start: number }
    /** 候选被触屏按住；disabled 是候选自身的禁用事实，由 connect 判定后随事件带入。 */
    | { type: 'PRESS.START', value: string, disabled?: boolean }
    /** 按住的候选抬起或指针取消；只松开 value 对应的那一个。 */
    | { type: 'PRESS.END', value: string }
  tag: never
  guard: 'canPress'
  action:
    | 'resetToDefault'
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'setValue'
    | 'replaceValue'
    | 'syncTrigger'
    | 'refreshCandidates'
    | 'syncItems'
    | 'highlightFirst'
    | 'ensureHighlight'
    | 'setHighlightedValue'
    | 'clearHighlightedValue'
    | 'dismissHere'
    | 'selectItem'
    | 'remapMentions'
    | 'deleteMention'
    | 'startPress'
    | 'endPress'
    | 'releasePress'
    | 'releaseWhenInert'
  effect: 'trackPosition' | 'trackLayer'
}

export interface MentionApi<T extends PropTypes = PropTypes> {
  open: boolean
  /** 由 collection 推导的候选元信息，按数据顺序排列；未提供 collection 时为空数组。 */
  collection: readonly MentionNodeMeta[]
  /** 整段正文。 */
  value: string
  /** 当前查询串；没有触发时为 null。 */
  query: string | null
  /** 触发本次查询的前缀；没有触发时为 null。 */
  activePrefix: string | null
  /** 高亮候选；收起时为 null。焦点不在它身上，只经 aria-activedescendant 上报。 */
  highlightedValue: string | null
  /** 正文里插入过、仍然完整的提及，按出现先后排列；宿主据此取出被 @ 到的是哪几条。 */
  mentions: readonly MentionRange[]
  disabled: boolean
  /** 没有候选可显示：提供了 collection 且没有剩余条目。作者据此显示空态部件。 */
  empty: boolean
  /** 空态部件的缺省文字，取自 translations.empty；作者自己往空态里写了内容就不用它。 */
  emptyText: string
  /** 在途占位的缺省文字，取自 translations.loading；作者自己往在途占位里写了内容就不用它。 */
  loadingText: string
  isHighlighted: (value: string) => boolean
  /** 整段改写正文，浮层随之收起。 */
  setValue: (next: string) => void
  close: () => void
  getRootProps: () => T['element']
  /** 标题；`for` 恒指向 input，因此须是原生 `<label>`。 */
  getLabelProps: () => T['label']
  /** 输入框；正文写在它身上。不传参即单行 input，写 textarea 即多行宿主。 */
  getInputProps: (props?: MentionInputProps) => T['input']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  /** 没有任何候选时显示的空态；有候选时带 hidden 收起。 */
  getEmptyProps: () => T['element']
  /**
   * 在途占位：与空态占位同一位置，两者不同时显示：加载期间显示它，空态让位。
   * 同样是 content 的兄弟，不进入 role=listbox。
   */
  getLoadingProps: () => T['element']
  getItemProps: (props: MentionItemProps) => T['element']
  getItemPrefixProps: (props: MentionItemProps) => T['element']
  getItemTextProps: (props: MentionItemProps) => T['element']
  getItemDescriptionProps: (props: MentionItemProps) => T['element']
  getItemSuffixProps: (props: MentionItemProps) => T['element']
}
