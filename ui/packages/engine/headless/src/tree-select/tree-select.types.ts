/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CascadeStrategy, Cleanup, ControlVariant, Direction, Layer, MachineSchema, OverlayCloseReason, Placement, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Size, Tone, Typeahead } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { TreeNode, TreeVisibleNode } from '../tree/tree.types'
import type { CollectionVirtualizer } from '../virtualizer'

/**
 * TreeSelect 专用节点。`hasChildren` 在未提供 `children` 时声明这是一个尚未取回子项的分支；
 * 已提供 children 时它没有额外作用。取回后的子项由 headless 暂存，不需要宿主重写整棵 collection。
 */
export interface TreeSelectNode extends Omit<TreeNode, 'children'> {
  children?: TreeSelectNode[]
  hasChildren?: boolean
}

export type TreeSelectBranchLoadStatus = 'idle' | 'loading' | 'loaded' | 'error'

/**
 * 浮层内搜索的匹配规则：节点命中即连同整棵子树留下。
 * query 传入时已 trim，且保证非空（空搜索不调用谓词）。缺省为标签大小写不敏感包含。
 */
export type TreeSelectFilter = (node: TreeSelectNode, query: string) => boolean

/** 分支异步相位；成功空结果与失败是两个独立终态，不能互相降级。 */
export type TreeSelectBranchLoadSnapshot
  = | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'loaded', empty: boolean }
    | { status: 'error', error: unknown }

/** 一次分支取数。signal 会在重试、节点从 collection 移除或组件卸载时中止。 */
export interface TreeSelectLoadChildrenRequest {
  node: TreeSelectNode
  signal: AbortSignal
}

export interface TreeSelectBranchLoadStartDetails {
  value: string
  node: TreeSelectNode
  reason: 'expand' | 'retry'
}

export interface TreeSelectBranchLoadDetails {
  value: string
  node: TreeSelectNode
  children: TreeSelectNode[]
}

export interface TreeSelectBranchLoadErrorDetails {
  value: string
  node: TreeSelectNode
  error: unknown
}

/**
 * 展开时焦点落在哪一行：
 * - selected 停在首个可见的选中节点（它藏在收起的分支中时回退为首个可停留行；无选中则
 *   不落锚点，焦点停在 content 上：指针打开走这条，不能有节点看似被选中）
 * - first / last 从可见行两端进入（键盘确认键在无选中时走 first）
 * - next / prev 从当前选中节点起步移动一步（收起态在 trigger 上按上下键即走这条）
 */
export type TreeSelectFocusIntent = 'selected' | 'first' | 'last' | 'next' | 'prev'

// 适配器挂载前填入；保持缺省时副作用短路，机器状态照常转移但不定位、不挂消解层与焦点域。
export interface TreeSelectRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 定位锚点，取字段盒（control）：面板与它等宽、左缘对齐。 */
  getAnchorEl: () => HTMLElement | null
  /** 触发按钮：收起与清空后焦点归还到这里。 */
  getTriggerEl: () => HTMLElement | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 焦点域容器、消解层节点，同时是节点集合的查询容器。 */
  getContentEl: () => HTMLElement | null
  /**
   * 连打检索缓冲，随服务存活，停顿足够久后自行重新开始。
   * 放在模块变量中会使同页两个选择器共用一个缓冲。
   */
  typeahead: Typeahead
  /** 仍在途的分支请求；只存放运行时资源，不进入可渲染 context。 */
  branchLoadControllers: Map<string, { controller: AbortController, token: number, node: TreeSelectNode }>
  /** 每次开新请求递增，用于拒绝过期回调。实例私有，不能放模块变量。 */
  branchLoadSequence: { n: number }
  /** load 状态与成功 children 所属的原始节点对象；同 value 换节点时据此作废旧结果。 */
  branchLoadOwners: Map<string, TreeSelectNode>
  /** 默认全部展开而数据还没到：等第一份非空的 collection，展开一次后置假。 */
  expandAllPending: boolean
}

export interface TreeSelectOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * 用于区分用户主动取消与选完自动收起，前者常需要回滚草稿。
   */
  reason?: OverlayCloseReason
}

export interface TreeSelectValueChangeDetails {
  /** 选中集合。单选下也是数组（长度 ≤ 1），形状不随模式变化。 */
  value: string[]
}

export interface TreeSelectExpandedValueChangeDetails {
  value: string[]
}

/**
 * 节点的声明：只声明值。层级、禁用、标签一律从 collection 查询，那是唯一事实源。
 */
export interface TreeSelectNodeProps {
  value: string
}

/** 标签声明的身份：代表哪个选中值。 */
export interface TreeSelectTagProps {
  value: string
}

/** 可见标签的数据：值与显示文本（取自 collection 的 label）。 */
export interface TreeSelectTagMeta {
  value: string
  label: string
}

/** 读屏文案，默认英文。 */
export interface TreeSelectTranslations {
  /** 树容器的兜底名字，作者两个名字部件（label / value-text）都未渲染时才使用。 */
  tree: string
  /** 清空按钮的可及名，默认 'Clear'。 */
  clearTrigger: string
  /** 整棵树没有节点时的默认文案。 */
  empty: string
  /** 外部整树或懒分支正在加载时的默认文案。 */
  loading: string
  /** 懒分支加载失败时的默认文案。 */
  branchError: string
  /** 懒分支失败后的重试按钮文案。 */
  retry: string
  /** 懒分支成功返回空数组时的默认文案。 */
  branchEmpty: string
  /** 浮层里搜索框的可及名：字段标签命名的是整个控件，浮层中的该框需要单独命名。 */
  searchInput: string
  /** 浮层里搜索框的占位文字。 */
  searchPlaceholder: string
  /** 搜索无匹配时空态的默认文案。 */
  noMatch: string
  /** 标签删除按钮的可及名，接收标签文本；默认 `Delete <label>`。 */
  deleteItem: (label: string) => string
  /** 被折叠的标签（overflow-tag）显示的文字，接收折叠的个数；默认 +N。 */
  overflowTag: (count: number) => string
}

/** 接了按压通道的三个部件：叶子行与分支行按 node.value 记（同一个值在两个部件上分开认），清空按钮只记部件。 */
export type TreeSelectPressedPart = 'item' | 'branch-control' | 'clear-trigger'

export interface TreeSelectSchema extends MachineSchema {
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
    /** 树数据，层级元信息与显示文本的唯一事实源。`hasChildren` 且未提供 children 是懒分支；已提供 children 时它优先。默认为空树。 */
    collection?: TreeSelectNode[]
    /**
     * 完整 collection 与 Virtualizer 的焦点桥：键盘、检索与展开时的锚点按可见行的数据算，DOM 只承载窗口里那几行。
     * count 必须等于当前 visibleNodes.length（展开收起后同步更新）；与 searchable 不能同开。
     */
    virtualizer?: CollectionVirtualizer
    /**
     * 取回 `hasChildren: true` 分支的直接子项。首次展开自动调用，失败后用 api.retryBranch
     * 显式重试。旧请求的兑现或拒绝不会覆盖更新的一轮，也不会写回已移除的分支。
     */
    loadChildren?: (request: TreeSelectLoadChildrenRequest) => Promise<TreeSelectNode[] | undefined | void> | TreeSelectNode[] | undefined | void
    /**
     * 选中值。提供即受控：cell 直读 prop，写入只发 onValueChange 不落内部值。
     * 单选写为裸串是简写，内部一律归一为数组。
     */
    value?: string | string[]
    defaultValue?: string | string[]
    /** 展开集合。提供即受控，语义同上。 */
    expandedValue?: string[]
    defaultExpandedValue?: string[]
    /**
     * 非受控的初始展开：展开全部已有子项的分支。挂载时 collection 还是空的（数据晚到），等第一份非空的到了再展开，
     * 之后不再跟随。还没取回子项的懒分支不在其列，不会一挂上就把每个懒分支都请求一遍。
     * 同时给了 defaultExpandedValue 时以它为准；受控（给了 expandedValue）时无效。
     */
    defaultExpandAll?: boolean
    /** 展开态。提供即受控：内部不再自行修改，只发 onOpenChange。 */
    open?: boolean
    defaultOpen?: boolean
    /** 多选：选中为集合，选中后浮层不收起、焦点留在树中以便继续选择；已选项在触发器里排成标签。 */
    multiple?: boolean
    /** 多选标签最多显示的数量，其余折叠进 overflowCount、合成 +N 标签；默认 3。 */
    maxTagCount?: number
    /**
     * 多选下最多选几项，只在不开 cascade 时生效：级联勾选一次带上整枝，对外值的条数又随收敛策略变，上限在那里没有唯一的算法。
     * 选满后没选中的节点转 aria-disabled、点击与确认键都选不进去，但方向键照样落得上去、分支照常展开——
     * 里面可能有要点掉的已选项；已选的照旧可以点掉，点掉一个即腾出名额。
     * 只拦用户这一路的加选，setValue 与受控 value 原样收下。非整数向下取整，小于 1 或不是有限数时不设上限；单选下不生效。
     */
    maxSelected?: number
    /**
     * 浮层内搜索：input 部件可用，展开时焦点先落在搜索框上，输入即按 filter 把树裁到只剩命中的那几枝，
     * 命中节点的祖先自动展开。关闭时搜索框仍在 DOM 中但带 hidden。收起浮层即清空检索词。
     */
    searchable?: boolean
    /** 自定义匹配规则；缺省为标签大小写不敏感包含。 */
    filter?: TreeSelectFilter
    /**
     * 多选下父子级联勾选：点击分支整枝传导、子全勾父勾、部分勾选半选，
     * 禁用子树整棵冻结。默认 false（朴素切换）；单选下无效。
     */
    cascade?: boolean
    /** 级联下对外值的收敛策略，默认 child（只收叶）；parent = 最高整枝，all = 全部勾选节点。 */
    checkedStrategy?: CascadeStrategy
    /** 整个控件禁用：trigger 使用原生 disabled，表单出口不参与提交。 */
    disabled?: boolean
    /**
     * 只读：浮层照常展开、树照常浏览与展开收起，但选中值不可修改、也不可清空。
     * disabled 则连键盘入口都没有。
     */
    readOnly?: boolean
    /** 校验失败：trigger 报告 aria-invalid，各角色节点带 data-invalid。 */
    invalid?: boolean
    /**
     * 必填：trigger 报告 aria-required，根与标题带 data-required（标题据此画星号）。
     * 一个选中值一份表单影子，没选值时没有影子；此时补一份空值的占位影子带原生 required，拦下空表单的提交。
     */
    required?: boolean
    /** 节点加载中：树报告 aria-busy，显示在途占位、隐藏空态占位。 */
    loading?: boolean
    /** 形态：outline / subtle / ghost，决定触发框的描边与底色使用方式。默认 outline。 */
    variant?: ControlVariant
    /** 语气：brand / neutral / success / warning / danger / info，决定聚焦与选中使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg，决定触发框与树节点行的几何档位。 */
    size?: Size
    /** 无选中时 value-text 显示的占位文字。 */
    placeholder?: string
    /** 读屏文案，默认英文。 */
    translations?: Partial<TreeSelectTranslations>
    /** 浮层相对锚点的首选落点，默认 bottom-start（起始缘与锚点对齐），空间不足时由定位引擎避让。 */
    placement?: Placement
    /** 浮层与锚点的间距（px），默认 8。 */
    offset?: number
    /** 上下键到达首尾是否回绕，默认 false。 */
    loop?: boolean
    /**
     * 第一次展开时才挂载 content 里的树与搜索框，默认 false。页面上树选择很多（表格每行一个）时，
     * 收起态每个实例背着的整棵树是挂载开销的大头。positioner、content 与空态、在途两个占位照旧常驻，触发器的 aria-controls 始终指得到它。
     */
    lazyMount?: boolean
    /** 收起动画播完后卸载 content 里的树与搜索框，默认 false；下次展开重新挂载。 */
    unmountOnExit?: boolean
    /** 文字方向，默认 ltr；只对调左右方向键的展开 / 收起语义。 */
    dir?: Direction
    /** 表单字段名。提供后表单出口才带 name，选中值随表单一并提交。 */
    name?: string
    /** 原生表单 ID；显式关联外部表单，提交与 reset 使用同一所有者。 */
    form?: string
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: TreeSelectValueChangeDetails) => void
    /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
    onClear?: () => void
    /** 展开集合变化意图回调；语义同上。 */
    onExpandedValueChange?: (details: TreeSelectExpandedValueChangeDetails) => void
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: TreeSelectOpenChangeDetails) => void
    /** 一轮有效分支请求开始；retry 与首次展开由 reason 区分。 */
    onBranchLoadStart?: (details: TreeSelectBranchLoadStartDetails) => void
    /** 一轮有效分支请求成功；children 为空仍是成功，不转换为错误或全局空态。 */
    onBranchLoad?: (details: TreeSelectBranchLoadDetails) => void
    /** 一轮有效分支请求失败；保留 loader 给出的原始 error。 */
    onBranchLoadError?: (details: TreeSelectBranchLoadErrorDetails) => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，content 投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 挂载之后展开过没有（含首帧即展开）。lazyMount 下 content 里的树与搜索框从第一次展开起才挂载。 */
    opened: boolean
    /** 定位引擎回填的最新结果；connect 只读取它，不涉及 DOM 也不调用引擎。 */
    position: PositionResult | null
    /** 选中集合，恒为数组。受控（value 提供）时 cell 直读 prop。 */
    value: string[]
    /** 展开集合，恒为数组。受控（expandedValue 提供）时 cell 直读 prop。 */
    expandedValue: string[]
    /** roving tabindex 的锚点，同时是方向键与确认键的起点；收起即清空。 */
    focusedValue: string | null
    /** 本次展开的落点意图；受控回写经 CONTROLLED.OPEN 时也可读取。 */
    focusIntent: TreeSelectFocusIntent
    /** 关闭时是否把焦点归还 trigger；Tab 与层外交互关闭时为 false。 */
    returnFocus: boolean
    /** 异步分支的当前相位；成功后的子项单独存放，避免把 transport state 混进数据树。 */
    branchLoads: Record<string, TreeSelectBranchLoadSnapshot>
    /** 已成功取回的直接子项，按父节点 value 建表。 */
    loadedChildren: Record<string, TreeSelectNode[]>
    /** 三端只上报实际挂载的 item/branch 数量；手写节点是否为空由 Headless 据此判断。 */
    renderedNodeCount: number
    /** 搜索框中的原始串；searchable 下 trim 后非空即进入搜索视图。收起浮层即清空。 */
    inputValue: string
    /**
     * 搜索视图里的展开集合：每换一次检索词重置为「因子孙命中而留下的分支」，之后的展开收起只改它，
     * 不动作者的 expandedValue，清空检索词即回到原来的展开态。
     */
    searchExpanded: string[]
    /** 按压通道：Space / Enter 或触屏按住的是叶子行、分支行还是清空按钮。 */
    pressedPart: TreeSelectPressedPart | null
    /** 按压通道：按住的节点 value；clear-trigger 没有值，记 null。抬起、失焦或浮层收起即清空。 */
    pressedValue: string | null
    /** 标签行的列表动效已经接上；接上之前 tag-list 带 data-instant，首帧的标签一律不播进场。 */
    tagListTracked: boolean
  }
  computed: Record<string, never>
  refs: TreeSelectRefs
  state: 'open' | 'closed'
  event:
    | { type: 'OPEN', focus?: TreeSelectFocusIntent }
    | { type: 'TOGGLE', focus?: TreeSelectFocusIntent }
    | { type: 'CLOSE', src?: 'esc' | 'tab' | 'interact-outside' }
    // 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    | { type: 'NODE.FOCUS', value: string }
    /** 持有焦点的节点离开了 DOM：浏览器此时不派发 focusout，由适配器如实上报。 */
    | { type: 'NODE.LOST' }
    /** 选中节点：单选替换并收起，多选切换且不收起。 */
    | { type: 'NODE.SELECT', value: string }
    /** 整体改写选中集合（外部 setValue 经过它）。 */
    | { type: 'VALUE.SET', value: string[] }
    | { type: 'VALUE.CLEAR' }
    /** 整体改写展开集合（'*' 展开同级、外部 setExpandedValue 都经过它）。 */
    | { type: 'EXPANDED.SET', value: string[] }
    | { type: 'BRANCH.EXPAND', value: string }
    | { type: 'BRANCH.COLLAPSE', value: string }
    | { type: 'BRANCH.TOGGLE', value: string }
    /** 失败后显式开始新一轮；会使仍在途的旧轮失效。 */
    | { type: 'BRANCH.RETRY', value: string }
    | { type: 'NODE.MOUNT', value: string }
    | { type: 'NODE.UNMOUNT', value: string }
    | { type: 'NODES.SYNC', values: string[] }
    /** 搜索框输入：换检索词，搜索视图的展开集合随之重置。 */
    | { type: 'INPUT.CHANGE', value: string }
    | { type: 'FORM.RESET' }
    /**
     * 叶子行、分支行或清空按钮被 Space / Enter 或触屏按住。分支行的键盘按压由 branch 代发（焦点落在 branch
     * 上，branch-control 只是它里面的一层内容）；disabled 是节点自身的禁用事实，由 connect 判定后随事件带入。
     */
    | { type: 'PRESS.START', part: TreeSelectPressedPart, value?: string, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只松开 part + value 对应的那一个。 */
    | { type: 'PRESS.END', part: TreeSelectPressedPart, value?: string }
    /** 标签行的列表动效已接上：之后到达的标签才播进场。 */
    | { type: 'TAG_LIST.TRACKED' }
  tag: never
  guard: 'isOpenControlled' | 'isMultiple' | 'canPress'
  action:
    | 'markTagListTracked'
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'syncOpen'
    | 'setFocusIntent'
    | 'setReturnFocus'
    | 'setInitialFocusedValue'
    | 'reclaimLostFocus'
    | 'setFocusedValue'
    | 'clearFocusedValue'
    | 'clearTypeahead'
    | 'selectNode'
    | 'setValue'
    | 'clearValue'
    | 'setExpanded'
    | 'expandBranch'
    | 'collapseBranch'
    | 'toggleBranch'
    | 'loadExpandedBranch'
    | 'retryBranch'
    | 'syncBranchLoads'
    | 'seedExpandAll'
    | 'loadExpandedBranches'
    | 'resumeBranchLoads'
    | 'syncRenderedNodes'
    | 'cancelBranchLoads'
    | 'resetToDefault'
    | 'setInputValue'
    | 'scrollToFirstResult'
    | 'clearInput'
    | 'startPress'
    | 'endPress'
    | 'releasePress'
    | 'releaseWhenInert'
    | 'clearOpenedAtMount'
    | 'markOpened'
  effect: 'trackPosition' | 'trackLayer' | 'trackBranchLoads' | 'trackTagListMotion' | 'trackBranchDisclosure'
}

export interface TreeSelectApi<T extends PropTypes = PropTypes> {
  open: boolean
  /** 当前有效树：含 headless 已成功取回的懒分支子项。 */
  collection: readonly TreeSelectNode[]
  /**
   * 当前可见行序列（收起分支的子树不在其中）。
   * 方向键、Home/End 与连打检索都在它上面移动，不在原始树上移动。
   */
  visibleNodes: readonly TreeVisibleNode[]
  /** 选中集合；单选下长度 ≤ 1，形状不随模式变化。 */
  value: string[]
  expandedValue: string[]
  /** 选中项的显示文本（多选用逗号加空格连接）；无选中时为 null。取自 collection 的 label。 */
  valueText: string | null
  /** value-text 实际显示的文字：有选中时取其文本，否则取 placeholder。 */
  displayText: string
  /** 焦点锚点；收起、或它已被收起而不可见时为 null。 */
  focusedValue: string | null
  /** 整树当前是否没有任何节点；collection 与手写节点统一由 Headless 判定。 */
  empty: boolean
  /** 外部整树 loading 状态。懒分支 loading 由 branchLoadState 单独表达。 */
  loading: boolean
  /** 正处于搜索视图（开启 searchable 且检索词非空）：collection 与 visibleNodes 都是裁剪后的树。 */
  searching: boolean
  /** 搜索框中的原始串。 */
  inputValue: string
  translations: TreeSelectTranslations
  multiple: boolean
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  required: boolean
  /** 清空按钮当前是否可按。 */
  canClear: boolean
  /** 可见标签（受 maxTagCount 截断），与 value 同序；文字取自 collection 的 label。 */
  tags: TreeSelectTagMeta[]
  /** 被 maxTagCount 折叠的标签数。 */
  overflowCount: number
  /** 生效的多选上限；单选、开了级联或没设上限时为 null。 */
  maxSelected: number | null
  /** +N 标签显示的文字（由 translations.overflowTag 计算）；没有折叠的标签时为空串。 */
  overflowText: string
  isSelected: (value: string) => boolean
  /** 级联模式下该分支是否半选（有效叶后代部分勾选）；非级联恒为 false。 */
  isIndeterminate: (value: string) => boolean
  isExpanded: (value: string) => boolean
  /** 非懒分支返回 null；懒分支即使尚未请求也返回 idle。 */
  branchLoadState: (value: string) => TreeSelectBranchLoadSnapshot | null
  setOpen: (next: boolean) => void
  setValue: (next: string[]) => void
  setExpandedValue: (next: string[]) => void
  /** 改写检索词，与在搜索框里输入同一语义。 */
  setInputValue: (next: string) => void
  expand: (value: string) => void
  collapse: (value: string) => void
  /** 展开全部已有子项的分支；已展开的保持不动，还没取回子项的懒分支不去取。 */
  expandAll: () => void
  /** 收起全部分支。 */
  collapseAll: () => void
  /** 失败后重新取该分支；非懒分支与未知 value 不产生副作用。 */
  retryBranch: (value: string) => void
  /** 单选替换、多选切换，与点击节点同一语义。 */
  select: (value: string) => void
  clear: () => void
  /** 移除一个选中值。 */
  deselect: (value: string) => void
  getRootProps: () => T['element']
  getLabelProps: () => T['element']
  getControlProps: () => T['element']
  getTriggerProps: () => T['button']
  getValueTextProps: () => T['element']
  /** 标签行：收纳可见标签与 +N 标签，放在触发器中；无选中时整体 hidden。 */
  getTagListProps: () => T['element']
  /** 标签：一个选中值一个，即库内 tag 的 root（data-scope="tag"）：语气、尺寸与禁用从本控件传下，形态按控件的面派生，另带 data-value 记录代表的值。放在触发器中即纯展示，放在外部配删除按钮可删除。 */
  getTagProps: (props: TreeSelectTagProps) => T['element']
  /** 标签文字所在的块（tag 的 label）：截断落在这一层；标签与 +N 共用。 */
  getTagLabelProps: () => T['element']
  /** 被折叠的标签合成的一个：同样是 tag 的 root，显示 overflowText、带 data-count；没有折叠的标签时 hidden。 */
  getOverflowTagProps: () => T['element']
  /** 标签删除按钮：即所在标签那份 tag 的 close-trigger（data-scope="tag"），可及名使用 translations.deleteItem，禁用时保留位置、原生 disabled；点击移除所在标签的选中值；须放在触发器外的标签中。 */
  getItemDeleteTriggerProps: (props: TreeSelectTagProps) => T['button']
  getIndicatorProps: () => T['element']
  getClearTriggerProps: () => T['button']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  /**
   * 搜索框：放在 content 中、tree 之前；没开 searchable 时带 hidden。输入即过滤，
   * 下方向键或 Enter 把焦点交给树，Escape 先清空检索词，Tab 收起浮层。
   */
  getInputProps: () => T['input']
  getTreeProps: () => T['element']
  getItemProps: (props: TreeSelectNodeProps) => T['element']
  getItemTextProps: (props: TreeSelectNodeProps) => T['element']
  getItemDescriptionProps: (props: TreeSelectNodeProps) => T['element']
  getItemSuffixProps: (props: TreeSelectNodeProps) => T['element']
  getItemIndicatorProps: (props: TreeSelectNodeProps) => T['element']
  getBranchProps: (props: TreeSelectNodeProps) => T['element']
  getBranchControlProps: (props: TreeSelectNodeProps) => T['element']
  getBranchTriggerProps: (props: TreeSelectNodeProps) => T['element']
  getBranchIndicatorProps: (props: TreeSelectNodeProps) => T['element']
  getBranchTextProps: (props: TreeSelectNodeProps) => T['element']
  getBranchContentProps: (props: TreeSelectNodeProps) => T['element']
  getBranchLoadingProps: (props: TreeSelectNodeProps) => T['element']
  getBranchErrorProps: (props: TreeSelectNodeProps) => T['element']
  getBranchRetryTriggerProps: (props: TreeSelectNodeProps) => T['button']
  getBranchEmptyProps: (props: TreeSelectNodeProps) => T['element']
  /**
   * 空态占位：放在 content 中、tree 的兄弟。
   * collection 与手写节点都由连接层按 Headless 空态收放；作者可更换内容，不必自行重新计算。
   */
  getEmptyProps: () => T['element']
  /**
   * 在途占位：与空态占位同一位置，两者不同时显示：加载期间显示它，空态让位。
   * collection 与手写节点都由连接层按 Headless 空态收放。
   */
  getLoadingProps: () => T['element']
  /** 浮层底部的操作区：放在 content 中、tree 的兄弟，不进入树的拥有关系，方向键也无法到达。 */
  getFooterProps: () => T['element']
  /**
   * 一个选中值的表单影子：按 api.value 逐个调用并生成同名 input，零选中不生成提交项。
   * 不给 value 是必填且没选值时的空值占位，带原生 required。
   */
  getHiddenInputProps: (props?: { value: string }) => T['input']
  /**
   * content 里的树与搜索框此刻该不该挂载。`present` 是适配器的退场闸门：展开中或收起动画还没播完为真。
   * 缺省恒为真；lazyMount 下没展开过为假；unmountOnExit 下闸门落下（退场播完）即为假。
   * positioner、content 与空态、在途两个占位不受它管，一向常驻。
   */
  isContentMounted: (present: boolean) => boolean
}
