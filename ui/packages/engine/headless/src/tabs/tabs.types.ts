/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IconRecord, MachineSchema, Orientation, PropTypes, Size, Tone } from '@xihan-ui/core'
import type { EasingFunction } from '@xihan-ui/motion'
import type { MultiPointerSession } from '@xihan-ui/pointer'
import type { DragRect, DragTranslations, DropTarget } from '../shared/drag/drag'
import type { LiquidIndicator } from '../shared/indicator'

/** 形态。line 是默认档，segmented 用于需要浮起选中面的主导航。 */
export type TabsVariant = 'line' | 'card' | 'segmented'

/**
 * 标签带落在面板的哪一侧：start 排在面板之前，end 排在面板之后。哪条轴由 orientation 定——
 * 横排时 start 在上、end 在下；竖排时 start 在行首侧、end 在行尾侧，随书写方向镜像。
 */
export type TabsPlacement = 'start' | 'end'

export interface TabsValueChangeDetails {
  value: string | null
}

/** automatic：方向键移动焦点即切换选中；manual：焦点先走，Enter/Space 才切换。 */
export type TabsActivationMode = 'automatic' | 'manual'

/** 条目数据。提供 collection 时，标签文本、禁用与可关闭以它为准。 */
export interface TabsNode {
  value: string
  /** 标签上的文本；默认回退为 value。 */
  label?: string
  /** 条目禁用：方向键跳过它，但它仍可聚焦、仍是导航起点。 */
  disabled?: boolean
  /**
   * 这一条能不能关。写了以这一条为准，没写随整组的 closable：整组可关时也能把某一条固定住，
   * 整组不可关时也能单独放开某一条。不能关的标签收起关闭钮，Delete / Backspace 也不发关闭意图。
   */
  closable?: boolean
  /**
   * 图标：标准结构把它铺在标签文字之前。纯装饰，读屏从标签文字取名；
   * 手写结构时图标由作者自己放进 trigger，这一项不参与。
   */
  icon?: IconRecord
}

/** 单个条目的元信息，由 collection 推导，不含选中态与焦点态。 */
export interface TabsNodeMeta {
  value: string
  /** node.label ?? node.value，恒为字符串。 */
  label: string
  disabled: boolean
  /** 条目自己声明的可关闭；没写为 null，随整组的 closable。 */
  closable: boolean | null
  /** 条目的图标；没写为 null。 */
  icon: IconRecord | null
}

/**
 * 条目声明的身份：值必须声明，禁用可由 collection 代为声明。
 * connect 在 Vue 的 render 期求值，此时 DOM 尚不存在，不得反查 DOM。
 */
export interface TabsTriggerProps {
  value: string
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

export interface TabsContentProps {
  value: string
}

/** 指示条相对 list 的位置与尺寸（px）；起始缘按逻辑方向计算，RTL 从右边缘测量。 */
export interface TabsIndicatorRect {
  blockStart: number
  blockSize: number
  inlineStart: number
  inlineSize: number
}

/** 标签带放不下时的事实：前后两端各还有没有被裁掉的标签。放得下时整体为 null。 */
export interface TabsOverflow {
  /** 起始侧还有被裁掉的标签（标签带已经往后挪过） */
  start: boolean
  /** 结束侧还有被裁掉的标签 */
  end: boolean
}

/**
 * 一个列在「更多」下拉里的标签：它此刻没有整个露在标签带的可见区里。
 * 标签不因此收起，仍在标签带与 tablist 里；下拉只是一份可见区外的索引，事实在量测时从标签上读出。
 */
export interface TabsOverflowItem {
  /** 标签的身份值。 */
  value: string
  /** 下拉里的文字：标签的可及名（aria-label、aria-labelledby 指向的文字、自己的文字），都没有时取 collection 里的 label，再没有取 value。 */
  label: string
  /** 标签禁用：下拉里同样禁用、选不中。 */
  disabled: boolean
}

/** 关闭一个标签：被关闭的标签与关闭后剩余的标签。 */
export interface TabsCloseDetails {
  value: string
  /** 关闭该标签之后剩余的标签序，可直接写回数据源。 */
  values: string[]
}

export interface TabsSchema extends MachineSchema {
  props: {
    /**
     * 作者把「更多」钮或新增钮直接放在 root 里时置真（钮收着也算），由适配器统计；
     * 钮包在作者自己的盒子里时为假，由那个盒子排版。
     * 为真时 root 带 data-trailing，标签带与钮排成一行（竖排是一列）。省略时看此刻有没有钮要露面：
     * 开了 addable，或标签带放不下；服务端直出与挂载前按这条走。
     */
    trailing?: boolean
    /**
     * 条目数据，标签文本、禁用、逐条可关闭与图标的事实源。提供后 trigger 部件只需声明 value。
     * 未提供时回到文本与禁用都写在 trigger 上的方式，可关闭只有整组的 closable。
     */
    collection?: TabsNode[]
    /** 选中值。提供即受控：内部不再自行修改，只发 onValueChange。 */
    value?: string | null
    defaultValue?: string | null
    /** 方向键轴向，默认 horizontal；不同轴的方向键放行给页面滚动与读屏。 */
    orientation?: Orientation
    /**
     * 标签带落在面板的哪一侧，默认 start；轴向仍由 orientation 定（横排上 / 下，竖排行首侧 / 行尾侧）。
     * 只换版面，不改 DOM 序：标签带在读屏与 Tab 序里照旧排在面板之前。
     */
    placement?: TabsPlacement
    /**
     * 横排的标签按标签带的宽度平分，默认 false（标签只占自己的字宽）。标签带本就撑满一行，
     * 这一项让标签把它铺满；segmented 本就平分，竖排不受影响。
     */
    fullWidth?: boolean
    /** 文字方向，默认 ltr；只影响水平轴上 ArrowLeft / ArrowRight 的前后语义。 */
    dir?: Direction
    /** 方向键移动焦点时是否同时切换选中，默认 automatic。 */
    activationMode?: TabsActivationMode
    /** 方向键到达末尾是否回绕，默认 true。 */
    loop?: boolean
    /** 形态：line / card / segmented，决定选中态的绘制方式。默认 line。 */
    variant?: TabsVariant
    /** 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色。 */
    tone?: Tone
    /** 尺寸：sm / md / lg。 */
    size?: Size
    /**
     * 标签可以拖动换位。整个标签都是拖动源，不另设把手。
     *
     * 顺序不进入状态机：collection 是 prop，库没有自己的标签序可写，只发 onTabMove。
     */
    reorderable?: boolean
    onTabMove?: (details: TabsMoveDetails) => void
    /**
     * 标签可关闭：点 close-trigger，或焦点在标签上按 Delete / Backspace，即发 onTabClose。
     * 库不持有标签序，只发意图，是否删除由数据源决定。这是整组的缺省，collection 的条目可以逐条覆盖。
     */
    closable?: boolean
    /** 标签被关闭。 */
    onTabClose?: (details: TabsCloseDetails) => void
    /**
     * 显示新增钮：点 add-trigger 即发 onTabAdd，默认 false。库不建标签，只发意图：新标签由数据源追加、
     * 写回 collection，要选中它就一并写回 value。焦点留在新增钮上，不跟着挪。
     */
    addable?: boolean
    /** 新增钮被按下。 */
    onTabAdd?: () => void
    /**
     * 面板内容等到对应标签第一次被选中才渲染，默认 false（全部面板首帧即渲染）。
     * 面板节点本身常在，只推迟里面的内容。
     */
    lazyMount?: boolean
    /**
     * 标签被选走后卸掉面板内容，默认 false（选走只 hidden，内容与其状态留着）。
     * 与 lazyMount 同开时只有选中面板有内容。
     */
    unmountOnExit?: boolean
    translations?: Partial<TabsTranslations>
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: TabsValueChangeDetails) => void
  }
  context: {
    /** 选中值。受控（value 提供）时 cell 直读 prop，写入只发 onValueChange 不修改内部值。 */
    value: string | null
    /** 焦点位于组内时的瞬态锚点，焦点离开组即清空。 */
    focusedValue: string | null
    /** 标签的增删动效接上了：接上之前的首帧，标签带带 data-instant，已有的标签直接呈现。 */
    listTracked: boolean
    /** 正在拖动换位的标签；按住但尚未移动够激活距离时仍为 null。 */
    draggingTab: string | null
    /** 当前的落点；松手即落在此处。未落在任何标签上时为 null。 */
    dropTarget: DropTarget | null
    /** 读屏播报文本。写入视觉隐藏的活动区域，不进入视觉版面。 */
    announcement: string
    /** 指示条的测量结果；没有选中项或无法测量时为 null。 */
    indicator: TabsIndicatorRect | null
    /** 液态档下指示器沿主轴比目标长出的比例，皮肤据它在另一个方向上压扁；标准档与停稳时为 0。 */
    indicatorStretch: number
    /**
     * 指示器这一落点直接到位、不走皮肤的过渡：首次落位、同一项重量挪动了落点（尺寸变化、换上正式字体）、
     * 液态档逐帧推着走时为 true；标准档换项时为 false，交给皮肤滑过去。投影为指示器的 data-instant。
     */
    indicatorInstant: boolean
    /** 标签带沿主轴往起始端挪了多少（px，≥ 0）；放得下时恒为 0。 */
    scroll: number
    /** 位移上限：内容长度超出可见长度的那一截；放得下时为 0。 */
    scrollMax: number
    /** 按压通道：Space / Enter 或触屏按住的 trigger value。抬起、失焦或指针取消即清空，与选中互相独立。 */
    pressedValue: string | null
    /** 新增钮的按压通道：Space / Enter 或触屏按住为 true，抬起、失焦或指针取消即撤。 */
    addPressed: boolean
    /** 被选中过的标签，按首次选中的先后排列；lazyMount / unmountOnExit 据它判面板内容在不在。 */
    visited: string[]
    /**
     * 列在「更多」下拉里的标签，文档序：没有整个露在可见区（两端翻页钮里侧之间的那一段）里的标签。
     * 挂载后量出，标签带位移、放不放得下、标签增减或改写都会重量；放得下时为空数组。不受控、不对外通知。
     */
    overflowItems: TabsOverflowItem[]
  }
  computed: Record<string, never>
  refs: {
    /** 标签集合的查询容器（list），同时是指示条定位的参照系。 */
    getListEl: () => HTMLElement | null
    /** 液态档的双沿指示器：由效应建好放进来，量到的落点交给它。 */
    liquidIndicator?: LiquidIndicator | null
    /** 下一次量指示条是因为标签换了位：选中标签正沿同一段 move 滑过去，指示条跟着滑，不直接到位。量完即撤。 */
    indicatorGlide?: boolean
    /** 跟手的会话，整个生命周期存在。调用方在按下时把该指针传入。 */
    gesture: MultiPointerSession | null
    /**
     * 正在拖动换位的标签。activated 之前只是按住，还不是拖动：
     * 整个标签都是拖动源没有把手表明意图，需要移动够激活距离才视为拖动。
     */
    tabDrag: {
      value: string
      rects: DragRect[]
      origin: number
      activated: boolean
      /** 拖动源节点。拖动中用它测量版面整体移动的距离，见 snapshotDrift。 */
      source: HTMLElement | null
    } | null
    /**
     * 标签带位移的补间：从起步那一刻的位移走到目标位移，逐帧写进 scroll。
     * 目标改了从当前显示值接着走；减弱动效下没有补间、一步到位。
     */
    scrollTween: {
      from: number
      to: number
      startedAt: number
      /** 起步时从标签带读到的 move 时长（毫秒）与 continuous 曲线 */
      duration: number
      ease: EasingFunction
      /** 停掉帧循环 */
      stop: VoidFunction
    } | null
    /**
     * 触屏上手指正拖着标签带平移。activated 之前只是按住（那是一次点按），
     * 沿主轴走够激活距离才算平移；base 是起手那一刻的位移。
     */
    pan: {
      origin: number
      base: number
      activated: boolean
    } | null
    /**
     * 刚平移过一场：手指抬起时浏览器紧跟着派一次 click，落在指下那枚标签上，
     * 那不是要选中它。下一次按下即清掉。
     */
    panJustEnded: boolean
  }
  state: 'idle'
  event:
    | { type: 'VALUE.SET', value: string | null }
    | { type: 'LIST.TRACKED' }
    | { type: 'TRIGGER.SELECT', value: string }
    | { type: 'TRIGGER.FOCUS', value: string }
    | { type: 'TRIGGER.NAVIGATE', value: string }
    | { type: 'LIST.BLUR' }
    /**
     * 按在标签上：矩形快照与起点坐标由连接层测量后传入。此时只是按住，移动够激活距离才算拖动。
     * activate 表示从专用的拖动把手开始：按下即拖动，不再等待激活距离。
     * 把手是不占 Tab 位的独立可触区域，意图无歧义，触屏路径也只经它。
     */
    | { type: 'TAB_DRAG.START', value: string, rects: DragRect[], origin: number, activate?: boolean, source: HTMLElement | null }
    | { type: 'TAB_DRAG.MOVE', point: number }
    | { type: 'TAB_DRAG.END' }
    | { type: 'TAB_DRAG.CANCEL' }
    /** 键盘换位：按一次即一次完整提交，不进入拖动态。 */
    | { type: 'TAB.MOVE_BY', value: string, target: DropTarget }
    /** 关闭一个标签：只发意图，库不修改标签序。 */
    | { type: 'TAB.CLOSE', value: string, values: string[] }
    /** 新增一个标签：只发意图，库不建标签。 */
    | { type: 'TAB.ADD' }
    /** 新增钮被按住 / 松开。 */
    | { type: 'ADD.PRESS', pressed: boolean }
    /** trigger 被 Space / Enter 或触屏按住；disabled 是条目自身的禁用事实，由 connect 判定后随事件带入。 */
    | { type: 'PRESS.START', value: string, disabled?: boolean }
    /** 按住的 trigger 抬起、失焦或指针取消；只松开 value 对应的那一个。 */
    | { type: 'PRESS.END', value: string }
    /** 标签带往前 / 往后翻一页：翻页钮点按。 */
    | { type: 'SCROLL.PREV' }
    | { type: 'SCROLL.NEXT' }
    /** 标签带沿主轴挪一段：滚轮驱动，delta 为逻辑方向（正数朝结束端），超出两端会被夹住。 */
    | { type: 'SCROLL.BY', delta: number }
    /** 位移补间走一帧。 */
    | { type: 'SCROLL.FRAME' }
    /** 触屏手指按在标签带上：origin 是主轴上的起点坐标。此时只是按住，不视为平移。 */
    | { type: 'PAN.START', origin: number }
    /** 手指移动，point 为主轴上的当前坐标。 */
    | { type: 'PAN.MOVE', point: number }
    /** 手指抬起 / 被系统收走。 */
    | { type: 'PAN.END' }
    | { type: 'PAN.CANCEL' }
    /** 「更多」下拉里选中了一个标签：选中它，并把它挪进可见区。 */
    | { type: 'OVERFLOW.SELECT', value: string }
  tag: never
  guard: 'isAutomatic' | 'canPress'
  action:
    | 'markListTracked'
    | 'setValue'
    | 'setFocusedValue'
    | 'clearFocusedValue'
    | 'startTabDrag'
    | 'trackTabDrag'
    | 'endTabDrag'
    | 'cancelTabDrag'
    | 'moveTabBy'
    | 'invokeOnTabClose'
    | 'invokeOnTabAdd'
    | 'setAddPressed'
    | 'measureIndicator'
    | 'measureStrip'
    | 'scrollPrev'
    | 'scrollNext'
    | 'scrollBy'
    | 'stepScroll'
    | 'startPan'
    | 'trackPan'
    | 'endPan'
    | 'cancelPan'
    | 'revealSelected'
    | 'revealFocused'
    | 'startPress'
    | 'endPress'
    | 'recordVisited'
    | 'measureOverflow'
    | 'refreshOverflow'
    | 'selectOverflowItem'
  effect: 'trackPointer' | 'trackResize' | 'trackStrip' | 'trackOverflow' | 'trackLiquidIndicator' | 'trackReorder'
}

export interface TabsApi<T extends PropTypes = PropTypes> {
  value: string | null
  /** 由 collection 推导的条目元信息，按数据顺序排列；未提供 collection 时为空数组。 */
  collection: readonly TabsNodeMeta[]
  /** 焦点在组外时为 null。 */
  focusedValue: string | null
  /** 当前的落点；松手即落在此处。未落在任何标签上时为 null。 */
  dropTarget: DropTarget | null
  /** 读屏播报文本。渲染进 live-region，不进入视觉版面。 */
  announcement: string
  /** 标签带放不放得下：放得下时为 null，放不下时记两端各还有没有被裁掉的标签。 */
  overflow: TabsOverflow | null
  /** 列在「更多」下拉里的标签（此刻没有整个露在可见区里的），文档序；放得下时为空数组。 */
  overflowItems: readonly TabsOverflowItem[]
  /** 传 null 清空选中：context.value 与受控 value 都能表达无选中，写入侧同样接受。 */
  setValue: (next: string | null) => void
  getRootProps: () => T['element']
  getListProps: () => T['element']
  getTriggerProps: (props: TabsTriggerProps) => T['button']
  /**
   * 标签的关闭钮：紧跟在所属 trigger 之后、与它平级。点按发 onTabClose，与标签上按 Delete / Backspace 同一个意图。
   * 鼠标与触屏专用：对读屏隐藏、不占 Tab 位，键盘那一路在标签自己身上。这一条不能关时 hidden（条目的 closable，
   * 没写随整组），所属标签禁用时 disabled。
   */
  getCloseTriggerProps: (props: TabsTriggerProps) => T['button']
  /**
   * 新增钮：root 的孩子、排在标签带之后（不进 tablist），自占一个 Tab 位，不是方向键走位的一站。
   * 点按（键盘 Enter / Space 走原生按钮的激活）发 onTabAdd，焦点留在钮上。addable 关闭时 hidden。
   */
  getAddTriggerProps: () => T['button']
  /**
   * 该面板此刻是否渲染内容：选中的面板总是渲染；未选中的面板按 lazyMount / unmountOnExit 判——
   * 从没被选中过且开了 lazyMount 的不渲染，被选中过又被选走且开了 unmountOnExit 的不渲染，其余照常渲染（只 hidden）。
   */
  isContentMounted: (value: string) => boolean
  /** 选中标签下的滑条；位置由状态机测量后写为内联样式，没有选中项时 hidden。 */
  getIndicatorProps: () => T['element']
  /** 标签之间的细分隔线，纯装饰。 */
  getSeparatorProps: () => T['element']
  /**
   * 标签带的前后翻页钮：标签带放不下时显示，挪到尽头的那一侧禁用；不占 Tab 位、对读屏隐藏——
   * 键盘用户用方向键在标签间移动，焦点落到被裁掉的标签上时标签带自己挪过去。
   */
  getPrevTriggerProps: () => T['button']
  getNextTriggerProps: () => T['button']
  /**
   * 标签带之后的「更多」钮，也是「更多」下拉（一张 Menu）的触发器：放不下时露面，放得下时 hidden。
   * 它在 tablist 之外、自占一个 Tab 位，不是方向键走位的一站。适配器按 asChild 的规则把菜单的开合接线合进来，
   * 解剖标记归标签页。
   */
  getOverflowTriggerProps: () => T['button']
  getContentProps: (props: TabsContentProps) => T['element']
  /**
   * 标签拖动把手。触屏路径唯一的入口，不占 Tab 位。
   *
   * 常驻即可：reorderable 关闭或该标签禁用时它声明 data-disabled、也不再让出滚动，
   * 渲染不会出错。按是否可拖动决定是否渲染，会使 DOM 结构随状态变化。
   */
  getTabDragTriggerProps: (props: TabsTriggerProps) => T['element']
  /**
   * 拖动过程的读屏播报区。视觉隐藏，文本取自 announcement。
   * 它必须在拖动开始之前就在 DOM 上：读屏不播报后插入的节点。
   */
  getLiveRegionProps: () => T['element']
}

/** 读屏文案，默认英文。拖动过程在视觉上很清楚，在读屏中全部依靠这些文案。 */
export interface TabsTranslations extends Partial<DragTranslations> {
  /** 「更多」钮的可及名：可见区外的标签都列在它弹出的下拉里。 */
  overflowTrigger: string
  /** 新增钮的可及名。 */
  addTrigger: string
}

/** 标签换位：从哪一位移到哪一位，以及重排后的整份顺序。 */
export interface TabsMoveDetails {
  value: string
  from: number
  to: number
  /** 已重排的整份标签序，可直接写回数据源。 */
  values: string[]
}
