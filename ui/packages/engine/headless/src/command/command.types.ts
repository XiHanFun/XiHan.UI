/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, Direction, Layer, MachineSchema, OverlayBackdropVariant, OverlayCloseReason, PropTypes, RuntimeConfig, Size, Tone } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'

export interface CommandTranslations {
  /** 面板本身的无障碍名，写在 content 上。 */
  title: string
  /** 检索框的无障碍名。 */
  input: string
  /** 结果列表的无障碍名。 */
  list: string
}

// 适配器在挂载前填入 DOM 环境与元素 getter；纯逻辑测试下保持缺省（副作用不挂）。
export interface CommandRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与全部模态行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 展开期间 modal 改值时同步焦点约束、滚动锁与背景失活。 */
  syncModalResources: (() => void) | null
  getContentEl: () => HTMLElement | null
  getListEl: () => HTMLElement | null
  /** 私有接线：List 提交或释放后通知当前可见性效应重新绑定。 */
  syncListVisibility: (() => void) | null
  getInputEl: () => HTMLInputElement | null
  /** 检索串变过、列表还没滚回开头：一条结果都没有时列表整个藏着、滚不动，要等它重新露面。 */
  scrollToStartPending: boolean
}

/** 一条命令。 */
export interface CommandNode {
  value: string
  /** 展示文本，也是检索取字来源；默认回退为 value。 */
  label?: string
  /** 标题之外一并参与检索的别名，例如英文名、拼音、旧称。 */
  keywords?: readonly string[]
  /** 所属分组；未声明时不归组，渲染时不套分组外壳。 */
  group?: string
  /** 条目禁用：方向键跳过它，点击与确认键都不选中。 */
  disabled?: boolean
  /**
   * 该条命令自身动作的性质：删除写 danger、停用写 warning。不写即与其余命令同档。
   * 只换字色与悬停 / 按下的面，不改字重与缩进，也不表达选中或校验；禁用压过它。
   * 红字不是唯一通道，破坏性命令仍要配图标。
   */
  tone?: Tone
  /**
   * 副文本，写入 item-description 部件；未提供时本条不铺该部件。
   * 它是第 2 行的说明，跟着条目走 muted 档，不跟语气；放不下一行的解释才用它，
   * 一句话能说清的写进 label。
   */
  description?: string
  /**
   * 快捷键提示，写入 item-shortcut 部件；未提供时本条不铺该部件。
   * 纯装饰：读屏从命令文字取意，不念它；只为真正注册了的组合写提示。
   */
  shortcut?: string
}

/** 单条命令的元信息，由清单推导，不含高亮态。 */
export interface CommandNodeMeta {
  value: string
  /** node.label ?? node.value，恒为字符串。 */
  label: string
  /** 恒为数组。 */
  keywords: readonly string[]
  /** 未归组时为空串。 */
  group: string
  disabled: boolean
  /** 该条自己写的语气；未提供时为 null。 */
  tone: Tone | null
  /** 副文本；未提供时为 null。 */
  description: string | null
  /** 快捷键提示；未提供时为 null。 */
  shortcut: string | null
}

/** 分组声明：只提供组名与显示文本，成员由条目自行归属。 */
export interface CommandGroup {
  value: string
  /** 分组标题；默认回退为 value。 */
  label?: string
}

/** 过滤归组之后的一组命令；空组不出现在结果中。 */
export interface CommandGroupMeta {
  value: string
  label: string
  items: readonly CommandNodeMeta[]
}

export interface CommandOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * 用于区分选中命令后收起与用户取消。
   */
  reason?: OverlayCloseReason
}

export interface CommandInputValueChangeDetails {
  inputValue: string
}

export interface CommandItemSelectDetails {
  /** 选中命令的 value。 */
  value: string
  /** 选中时的显示文本。 */
  label: string
}

export interface CommandSchema extends MachineSchema {
  props: {
    /** 命令清单，标题、别名、归组与禁用的事实源。 */
    collection?: readonly CommandNode[]
    /** 分组声明，决定组名与组序；清单中出现而这里未声明的组排在后面。 */
    groups?: readonly CommandGroup[]
    open?: boolean
    defaultOpen?: boolean
    inputValue?: string
    defaultInputValue?: string
    /** 内置过滤，默认开启。关闭后由调用方自行筛选，传入的 collection 即当前应显示的命令。 */
    filter?: boolean
    /** 过滤区分大小写，默认不区分。 */
    caseSensitive?: boolean
    /** 选中一条命令后收起面板，默认 true。 */
    closeOnSelect?: boolean
    /** 模态（陷焦点、锁滚动、遮罩交互外关闭），默认 true。 */
    modal?: boolean
    closeOnEscape?: boolean
    closeOnInteractOutside?: boolean
    restoreFocus?: boolean
    /** 方向键到达末尾是否回绕，默认 true。 */
    loop?: boolean
    /** 命令加载中：列表报告 aria-busy，显示在途占位，隐藏空态占位。 */
    loading?: boolean
    /** 检索框的占位文字。 */
    placeholder?: string
    /** 文字方向，默认 ltr。 */
    dir?: Direction
    /** 尺寸：sm / md / lg。只影响面板宽度与条目的几何档位。 */
    size?: Size
    /** 遮罩形态：opaque / blur / transparent。写在 backdrop 上，只影响该层的底色与模糊。 */
    variant?: OverlayBackdropVariant
    translations?: Partial<CommandTranslations>
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: CommandOpenChangeDetails) => void
    /** 检索串变化意图回调。 */
    onInputValueChange?: (details: CommandInputValueChangeDetails) => void
    /** 选中一条命令：库不执行任何动作，后续行为全部由这里决定。 */
    onItemSelect?: (details: CommandItemSelectDetails) => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，content 与遮罩投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 检索串；提供 inputValue 即受控。 */
    inputValue: string
    /** 键盘锚点，不承载焦点，只经 aria-activedescendant 上报；收起时为 null。 */
    highlightedValue: string | null
    /** 已挂载条目的显式 hidden 镜像；未挂载的虚拟候选不在其中。 */
    hiddenValues: string[]
    /**
     * 按压通道：Enter 或触屏按住的命令 value；抬起、失焦或面板收起即清空。
     * 焦点恒在检索框，键盘那一路由检索框替锚点命令代发。
     */
    pressedValue: string | null
    /**
     * 这一次打开的列表是否已经接上条目到达的追踪。接上之前 list 投影 data-instant：打开时已有的结果直接呈现；
     * 接上时已在的条目各自带上 data-instant，之后因检索串换掉而新露面的一批按到达顺序错开进场。
     */
    arrivalsTracked: boolean
  }
  computed: Record<string, never>
  refs: CommandRefs
  state: 'open' | 'closed'
  event:
    | { type: 'OPEN' }
    | { type: 'TOGGLE' }
    | { type: 'CLOSE', src?: 'esc' | 'interact-outside' }
    // 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    | { type: 'INPUT.CHANGE', value: string }
    | { type: 'INPUT.SET', value: string }
    | { type: 'ITEM.HIGHLIGHT', value: string }
    | { type: 'HIGHLIGHT.CLEAR' }
    | { type: 'ITEM.SELECT', value: string, label: string }
    /** 命令被 Enter 或触屏按住；disabled 是命令自身的禁用事实，由 connect 判定后随事件带入。 */
    | { type: 'PRESS.START', value: string, disabled?: boolean }
    /** 按住的命令抬起、失焦或指针取消；只松开 value 对应的那一条。 */
    | { type: 'PRESS.END', value: string }
    /** 列表接上了条目到达的追踪：打开时已在的条目都带上了 data-instant。 */
    | { type: 'ARRIVALS.TRACKED' }
  tag: never
  guard: 'isOpenControlled' | 'keepsOpenOnSelect' | 'canPress'
  action:
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'syncOpen'
    | 'setInputValue'
    | 'resetInputValue'
    | 'setHighlightedValue'
    | 'clearHighlightedValue'
    | 'highlightFirst'
    | 'scrollToFirstResult'
    | 'cancelScrollToStart'
    | 'highlightIfDangling'
    | 'highlightVisibleIfDangling'
    | 'invokeOnItemSelect'
    | 'syncModalResources'
    | 'startPress'
    | 'endPress'
    | 'releasePress'
    | 'releaseWhenInert'
    | 'markArrivalsTracked'
    | 'resetArrivals'
    | 'clearOpenedAtMount'
  effect: 'trackOverlay' | 'trackItemVisibility' | 'trackPointerRest'
}

export interface CommandItemProps {
  value: string
  /** 逐条覆盖禁用；未提供时从 collection 查询，两处都未声明即为不禁用。 */
  disabled?: boolean
}

export interface CommandGroupProps {
  value: string
}

export interface CommandApi<T extends PropTypes = PropTypes> {
  open: boolean
  /** 当前检索串。 */
  inputValue: string
  /** 过滤归组之后当前应显示的命令，空组已移除。 */
  groups: readonly CommandGroupMeta[]
  /** 上述分组视图展平的结果，次序即方向键的移动次序。 */
  results: readonly CommandNodeMeta[]
  /** 键盘锚点；收起时为 null。 */
  highlightedValue: string | null
  /** 没有剩余条目。 */
  empty: boolean
  loading: boolean
  setOpen: (next: boolean) => void
  setInputValue: (next: string) => void
  /** 直接选中某条命令，等同于在它上面按回车。 */
  select: (value: string) => void
  getTriggerProps: () => T['button']
  getBackdropProps: () => T['element']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  getInputProps: () => T['input']
  getListProps: () => T['element']
  getGroupProps: (props: CommandGroupProps) => T['element']
  getGroupLabelProps: (props: CommandGroupProps) => T['element']
  getItemProps: (props: CommandItemProps) => T['element']
  getItemPrefixProps: (props: CommandItemProps) => T['element']
  getItemTextProps: (props: CommandItemProps) => T['element']
  getItemDescriptionProps: (props: CommandItemProps) => T['element']
  getItemShortcutProps: (props: CommandItemProps) => T['element']
  getItemSuffixProps: (props: CommandItemProps) => T['element']
  /**
   * 空态占位：放在 content 中、list 的兄弟。
   * 提供 collection 时由连接层按条数收放；条目手写时不写 hidden，是否显示由作者决定。
   */
  getEmptyProps: () => T['element']
  /** 在途占位：与空态占位同一位置，两者不同时显示。 */
  getLoadingProps: () => T['element']
  /** 面板底部的提示条：内容由作者决定，这里只提供位置与观感。 */
  getFooterProps: () => T['element']
}
