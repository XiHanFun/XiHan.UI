/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Direction, HoverPoint, Layer, MachineSchema, Orientation, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { IndicatorPresence, LiquidIndicator } from '../shared/indicator'
import type { OverlayRelease } from '../shared/overlay/overlay-shell'

/** 读屏文案，默认英文。 */
export interface NavigationMenuTranslations {
  /** 根节点的 aria-label，用于区分同页的多个 nav 地标。 */
  root: string
}

export interface NavigationMenuValueChangeDetails {
  /** 当前展开的项；全部收起时为 null。 */
  value: string | null
}

/**
 * 入口数据。提供 collection 时，入口文本、禁用与直达目标以它为准。
 *
 * 顶层是入口；入口的 children 是面板里的条目；面板条目的 children 是它下面的一枝子级，子级里的条目同样
 * 可以再带一枝，层数不限。子级原地展开在这一条之后，或开了 branchPopout 时贴着这一条侧向弹出。value 全树唯一。
 */
export interface NavigationMenuNode {
  value: string
  /** 入口文本；默认回退为 value。 */
  label?: string
  /** 入口禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。面板与子级里带子级的条目禁用即展不开。 */
  disabled?: boolean
  /** 直达目标。提供后该项即为一条链接：顶层没有面板，面板与子级里没有下一层。与 children 互斥。 */
  href?: string
  /** 指向当前页面的链接：输出 aria-current="page"。 */
  current?: boolean
  /**
   * 下一层条目。顶层入口给了它，缺省结构就按它铺开面板（面板插槽 / renderPanel 仍优先）；
   * 面板与子级里的条目给了它即为一枝可展开的子级，里面的条目同样要么是链接、要么再带一枝。
   */
  children?: NavigationMenuNode[]
}

/** 单个入口的元信息，由 collection 推导，不含展开态。 */
export interface NavigationMenuNodeMeta {
  value: string
  /** node.label ?? node.value，恒为字符串。 */
  label: string
  disabled: boolean
  /** 直达目标；未提供时该项带面板（顶层）或子级（面板条目）。 */
  href?: string
  current: boolean
  /** 下一层条目的元信息，按数据顺序排列；没有下一层时为空数组。 */
  children: readonly NavigationMenuNodeMeta[]
}

/**
 * 触发器属性：身份必须声明，禁用可由 collection 代为声明。
 * connect 据此产出属性，不反查 DOM：它在 Vue 的 render 期求值，此时 DOM 尚不存在。
 */
export interface NavigationMenuTriggerProps {
  value: string
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

export interface NavigationMenuContentProps {
  /** 与同一项的 trigger 依靠该值配对。 */
  value: string
}

export interface NavigationMenuLinkProps {
  /**
   * 链接身份：按压通道按它记按住的那一条（同一个面板里可以有多条链接）。
   * 适配器按实例生成，作者不必提供；直接消费 connect 时给每条链接一个稳定且不重复的串。
   */
  value: string
  /** 指向当前页面的条目：输出 aria-current="page"。 */
  current?: boolean
}

/** 接了按压通道的三个部件：入口、面板里的子级开关与链接都按各自的 value 记，同一个值在不同部件上分开认。 */
export type NavigationMenuPressedPart = 'trigger' | 'branch-trigger' | 'link'

/** 指示条相对 list 的位置与尺寸（px）；起始缘按逻辑方向计算，RTL 从右边缘测量。 */
export interface NavigationMenuIndicatorRect {
  blockStart: number
  blockSize: number
  inlineStart: number
  inlineSize: number
}

/** 适配器在挂载前填入 DOM 侧的取值器，未提供时无法测量指示条的位置、也不进入层栈。 */
export interface NavigationMenuRefs {
  /** 上一次落定的展开项：展开项变化时据它分辨换张与首开末收。 */
  shownValue: string | null
  /** trigger 集合的查询容器，同时是指示条定位的参照系。 */
  getListEl: () => HTMLElement | null
  /** 液态档的双沿指示器：由效应建好放进来，量到的落点交给它。 */
  liquidIndicator?: LiquidIndicator | null
  /** 指示条的出没：落点经它写进 context，从有到无时先淡出、播完才清。首次写落点时建好。 */
  indicatorPresence?: IndicatorPresence<NavigationMenuIndicatorRect> | null
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄，只在有面板展开期间调用。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 在场的层的撤销句柄，由 syncLayer 自行记录；没有层时为 null。 */
  layerDispose: OverlayRelease | null
  /** 每个面板各自的视觉 presence；按 value 精确配对，切换项时不混用退场信号。 */
  presences: Map<string, PresenceHandle>
  /** 已明确卸载的面板；区别于适配器首帧尚未登记 Presence。 */
  detachedValues: Set<string>
  /** 当前行为层归属的面板；逻辑关闭后保留到该面板真实退场完成。 */
  layerValue: string | null
  /** 定位引擎，由适配器注入；侧向弹出的子级经它贴着开关落位。没有时弹出的子级不现身。 */
  position: PositionEnginePort | null
  /** 侧向弹出时每一枝展开着的子级各一份定位跟踪，按 value 记；收起即撤。 */
  branchTrackers: Map<string, Cleanup>
  /** 侧向弹出时悬停意图的那一次等待（连同赶路途中盯指针的监听）；换了悬停落点、收起面板或停机时撤销。 */
  branchHoverCancel: Cleanup | null
  /**
   * 侧向弹出时指针最近一次离开的那一行弹出着的开关与离开点：指针随后落到别处，据它与那块子级围出的安全三角
   * 判断是不是正斜着赶往子级。进了这块子级或回到它的开关即作废
   */
  branchExit: { value: string, point: HoverPoint } | null
  /** 正在等待的退出完成订阅；重开或停机时先撤销，避免旧退出误拆新会话。 */
  exitDispose: Cleanup | null
  /** 正在等浮层按需块（消解层在里面）的那一次排队；到了重走 syncLayer，收起或停机时撤销。 */
  layerKitWait: Cleanup | null
  /** 面板的退场已经播完、正在等开在面板里的层先退栈的那一次订阅；重开或停机时撤销。 */
  layerReleaseWait: Cleanup | null
}

export interface NavigationMenuSchema extends MachineSchema {
  props: {
    /**
     * 入口数据，入口文本与禁用的事实源。提供后 trigger / branch-trigger 部件只需声明 value；
     * 没写结构时按它铺开整套导航：入口的 children 铺成面板，面板条目的 children 铺成一枝子级。
     * 未提供时回到文本与禁用都写在部件上的方式。
     */
    collection?: NavigationMenuNode[]
    /** 当前展开项，提供即受控；null 表示全部收起。 */
    value?: string | null
    defaultValue?: string | null
    /** 方向键轴向，默认 horizontal。 */
    orientation?: Orientation
    /**
     * 子级的展开方式。缺省 false：原地展开在开关之后，靠缩进表出层级（竖向）；true：贴着开关侧向弹出一块浮面，
     * 悬停即开（横向），适合顶栏这类面板里还要往下分好几层的导航。两种都可以多级嵌套，每一层同时只展开一枝。
     */
    branchPopout?: boolean
    /** 悬停 / 聚焦到 trigger 后等待多久才展开，默认 200ms。 */
    openDelay?: number
    /**
     * 指针离开整套导航后等待多久才收起，默认 300ms；期间指针回到入口、面板或外壳里即撤销。
     * 入口与面板之间隔着一段空隙，指针从入口划向面板时会先离开导航
     */
    closeDelay?: number
    /** 收起之后的静默窗口，默认 300ms；窗口内再次触及任意 trigger 直接展开。 */
    skipDelay?: number
    /** 文字方向，默认 ltr。 */
    dir?: Direction
    /** 方向键到达末尾是否回绕，默认 true。 */
    loop?: boolean
    /** 整套导航禁用：所有入口都为 aria-disabled，面板不再展开。 */
    disabled?: boolean
    translations?: Partial<NavigationMenuTranslations>
    /** 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg。 */
    size?: Size
    /** value 变化回调。 */
    onValueChange?: (details: NavigationMenuValueChangeDetails) => void
  }
  context: {
    /** 当前展开项，受控时 cell 直读 prop。 */
    value: string | null
    /**
     * 挂载时就有一项展开着、还没全部收起过：展开着的 content 与共享外壳投影 data-instant 直接呈现、不播进场。
     * 全部收起时清掉，之后的每一次展开照常进场。
     */
    openedAtMount: boolean
    /** 换张进行中：展开项在两张之间换，两侧的 content 都投影 data-instant，不播进退场。 */
    switching: boolean
    /** 等待展开的项，延时结束后才落到 value 上。 */
    pendingValue: string | null
    /** 最近一次由悬停 / 聚焦自动展开的项，用于判定紧随其后的激活是保持展开还是收起。 */
    autoValue: string | null
    /** 指示条的测量结果；全部收起或无法测量时为 null。 */
    indicator: NavigationMenuIndicatorRect | null
    /** 液态档下指示器沿主轴比目标长出的比例，皮肤据它在另一个方向上压扁；标准档与停稳时为 0。 */
    indicatorStretch: number
    /**
     * 指示器这一落点直接到位、不走皮肤的过渡：首次落位、同一项重量挪动了落点（尺寸变化、换上正式字体）、
     * 液态档逐帧推着走时为 true；标准档换项时为 false，交给皮肤滑过去。投影为指示器的 data-instant。
     */
    indicatorInstant: boolean
    /** 逻辑已经关闭，但最后一个面板仍在视觉退场。 */
    exitPending: boolean
    /** 按压通道：Space / Enter 或触屏按住的是入口、子级开关还是面板链接。 */
    pressedPart: NavigationMenuPressedPart | null
    /**
     * 按压通道：按住的那一个的 value。抬起、失焦或指针取消即清空；子级开关与链接住在面板里，随面板收起一并清空。
     */
    pressedValue: string | null
    /**
     * 展开着的子级，由外到内一层一枝（branch-trigger 的 value）；都收着时为空。每一层同时只展开一枝，
     * 展开另一枝即把同层这一枝连同它里面的都收起。每次展开一张面板都重新落定：原地展开时当前页链接所在的
     * 那几层展开，其余收起；侧向弹出时全部收着。面板收起时不动它，退场途中的面板才不会先塌下去一截。
     */
    branchPath: string[]
    /** 侧向弹出时由悬停弹出的那一枝：紧随其后的点击保持展开，不当成收起。 */
    branchAuto: string | null
    /** 侧向弹出的子级的落点，按 value 记；收起后保留到下一次展开，退场时原地淡出。 */
    branchPlacements: Record<string, PositionResult>
  }
  computed: Record<string, never>
  refs: NavigationMenuRefs
  /**
   * 四个状态只负责计时，是否展开参考 context.value：
   * - idle 没有计时器在运行
   * - opening 展开延时进行中，落点记在 pendingValue 上
   * - closing 指针离开了整套导航，收起延时进行中，面板仍开着
   * - skipping 刚收起，静默窗口进行中
   */
  state: 'idle' | 'opening' | 'closing' | 'skipping'
  event:
    /** 指针进入某个 trigger。 */
    | { type: 'TRIGGER.POINTER', value: string }
    /** 某个 trigger 获得焦点；静默窗口内不响应这一路径。 */
    | { type: 'TRIGGER.FOCUS', value: string }
    /** 显式激活：点击、Enter、Space。不经延时。 */
    | { type: 'TRIGGER.TOGGLE', value: string }
    /** 指针离开整个导航，焦点不在导航里：展开着的等满 closeDelay 才收起，等待展开的当场撤销。 */
    | { type: 'POINTER.LEAVE' }
    /** 指针回到导航里（入口、面板或外壳）：撤销等待中的收起。 */
    | { type: 'POINTER.ENTER' }
    /** 当场收起：焦点不在展开的子级里时按 Escape、焦点离场、选中面板里的链接。 */
    | { type: 'DISMISS' }
    /** 程序化改写。 */
    | { type: 'VALUE.SET', value: string | null }
    /** 适配器按面板 value 注册或精确注销其视觉 Presence。 */
    | { type: 'PRESENCE.SET', value: string, presence: PresenceHandle, connected: boolean }
    // 定时器到点，名称与对应的 delay prop 同名
    | { type: 'after.openDelay' }
    | { type: 'after.closeDelay' }
    | { type: 'after.skipDelay' }
    /** 入口、子级开关或面板链接被 Space / Enter 或触屏按住；disabled 是条目自身的禁用事实，由 connect 判定后随事件带入。 */
    | { type: 'PRESS.START', part: NavigationMenuPressedPart, value: string, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只松开 part + value 对应的那一个。 */
    | { type: 'PRESS.END', part: NavigationMenuPressedPart, value: string }
    /** 点击或 Enter / Space 激活子级开关：收着的展开（同时收起同层另一枝），展开着的收起。 */
    | { type: 'BRANCH.TOGGLE', value: string }
    /** 焦点在展开的子级里按 Escape：只收焦点所在的那一枝（连同它里面的），面板仍开着。 */
    | { type: 'BRANCH.DISMISS', value: string }
    /**
     * 侧向弹出时指针进入一行或一块子级：path 是这一处要展开的整条路径，等满悬停意图再落定。
     * point 是指针落点，据它判断是不是正赶往刚离开的那块子级，是就等停滞上限、不当场收
     */
    | { type: 'BRANCH.HOVER', path: string[], point?: HoverPoint }
    /** 侧向弹出时指针离开一行弹出着的开关：记下离开点，供随后的悬停判断赶路。 */
    | { type: 'BRANCH.EXIT', value: string, point: HoverPoint }
    /** 侧向弹出时焦点落到一行：path 是这一行所在的路径，不在路上的子级当场收起。 */
    | { type: 'BRANCH.FOCUS', path: string[] }
  tag: never
  guard: 'hasValue' | 'isCurrent' | 'shouldKeepOpen' | 'canPress'
  action:
    | 'syncSwitching'
    | 'setValue'
    | 'clearValue'
    | 'setPendingValue'
    | 'commitPendingValue'
    | 'clearPendingValue'
    | 'clearAutoValue'
    | 'measureIndicator'
    | 'setPresence'
    | 'syncLayer'
    | 'dropLayer'
    | 'releaseLayer'
    | 'startPress'
    | 'endPress'
    | 'releasePanelPress'
    | 'releaseWhenInert'
    | 'syncBranch'
    | 'toggleBranch'
    | 'dismissBranch'
    | 'scheduleBranchHover'
    | 'recordBranchExit'
    | 'focusBranch'
    | 'syncBranchPopouts'
    | 'dropBranchPopouts'
  effect: 'waitForOpenDelay' | 'waitForCloseDelay' | 'waitForSkipDelay' | 'trackResize' | 'trackIndicatorLayout' | 'trackLiquidIndicator'
}

export interface NavigationMenuApi<T extends PropTypes = PropTypes> {
  /** 当前展开的项；全部收起时为 null。 */
  value: string | null
  /** 由 collection 推导的入口元信息，按数据顺序排列；未提供 collection 时为空数组。 */
  collection: readonly NavigationMenuNodeMeta[]
  /** 是否有面板展开。 */
  open: boolean
  isOpen: (value: string) => boolean
  /** 最里层展开着的那一枝子级；都收着时为 null。 */
  branchValue: string | null
  /** 展开着的子级，由外到内一层一枝；都收着时为空。 */
  branchPath: readonly string[]
  /** 这一枝是否展开着（在展开路径上）。 */
  isBranchOpen: (value: string) => boolean
  setValue: (next: string | null) => void
  getRootProps: () => T['element']
  getListProps: () => T['element']
  getItemProps: () => T['element']
  getTriggerProps: (props: NavigationMenuTriggerProps) => T['button']
  getTriggerIndicatorProps: (props: NavigationMenuTriggerProps) => T['element']
  getContentProps: (props: NavigationMenuContentProps) => T['element']
  /** 面板里一枝子级的开关：身份与禁用的声明同入口。 */
  getBranchTriggerProps: (props: NavigationMenuTriggerProps) => T['button']
  /** 子级开关里的展开方向标记，按 value 与所在的开关配对。 */
  getBranchIndicatorProps: (props: NavigationMenuContentProps) => T['element']
  /** 一枝子级的容器，按 value 与它的开关配对。原地展开时收着即 hidden；侧向弹出时收着淡出、撤出交互与可访问树。 */
  getBranchContentProps: (props: NavigationMenuContentProps) => T['element']
  getLinkProps: (props: NavigationMenuLinkProps) => T['element']
  getIndicatorProps: () => T['element']
  getViewportProps: () => T['element']
}
