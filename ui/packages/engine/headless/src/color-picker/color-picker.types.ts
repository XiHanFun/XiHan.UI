/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup, ControlVariant, Direction, Layer, MachineSchema, OverlayCloseReason, Placement, PositionEnginePort, PositionResult, PropTypes, RuntimeConfig, Service, Size } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import type { ColorSliderApi, ColorSliderServices } from '../color-slider/color-slider.types'
import type { ColorSwatchPickerApi, ColorSwatchPickerSchema } from '../color-swatch-picker/color-swatch-picker.types'
import type { ColorAnchor, ColorFormat, ColorHsva, ColorRgba } from '../shared/color'
import type { ColorPickerChannel, ColorPickerInputChannel } from './color-picker.color'
import type { ColorPickerPoint } from './color-picker.geometry'

/**
 * 正被指针拖动的部位。
 * 只有二维取色区归取色器自身管理；两条通道滑杆的拖动位于各自内嵌的滑杆中。
 */
export type ColorPickerDragTarget = 'area'

/** 带键按压通道认得的部件：清空钮在字段盒里，取色按钮在浮层里，按住的是哪一颗由机器记。 */
export type ColorPickerPressedKey = 'clear' | 'eye-dropper'

/**
 * 选择模式：single 取一个颜色；multiple 选一组颜色——浮层里调出来的工作色是草稿，按「添加」才收进值，
 * 预设色块点一下切换选中，输入行里排成一排带色点的标签。
 */

/** 多选时一枚标签：value 是它代表的选中颜色（按 format 序列化的串），label 是显示文本。 */
export interface ColorPickerTagMeta {
  value: string
  label: string
}

export interface ColorPickerTagProps {
  /** 它代表哪个选中值。 */
  value: string
}

export interface ColorPickerHiddenInputProps {
  /** 多选时一个选中值一份原生输入：传这个值，产出的就是它那一份。 */
  value: string
}

/** 某个输入框中尚未接受的草稿。同一时刻只有一个框在编辑（即聚焦的框）。 */
export interface ColorPickerDraft {
  channel: ColorPickerInputChannel
  text: string
}

/** 读屏文案，默认英文。取色区与两条通道滑杆没有可见标题，名字只能来自这里。 */
export interface ColorPickerTranslations {
  /** 二维取色区的名字。 */
  area: string
  /** 取色区的播报文本。 */
  areaValueText: (saturation: number, brightness: number) => string
  /** 通道滑杆的名字。 */
  channel: (channel: ColorPickerChannel) => string
  /** 通道滑杆的播报文本（带单位的版本）。 */
  channelValueText: (channel: ColorPickerChannel, value: number) => string
  /** 数值输入框的名字。 */
  input: (channel: ColorPickerInputChannel) => string
  /** 预设色板中一格的名字。 */
  swatch: (value: string) => string
  /** 预设色板整组的名字。 */
  swatchGroup: string
  /** 最近使用色整组的名字。 */
  recentSwatchGroup: string
  /** 屏幕取色按钮的名字。 */
  eyeDropperTrigger: string
  /** 多选时「添加」按钮的文字：标准结构里铺这颗按钮时写进去。 */
  confirmTrigger: string
  /** 单选还没选颜色时值文字显示的提示，也是触发钮念出的值；作者给了 placeholder 时用作者的。 */
  placeholder: string
  /** 清空钮的可及名。 */
  clearTrigger: string
  /** 多选标签删除按钮的可及名，接收标签文本；默认 `Delete <label>`。 */
  deleteItem: (label: string) => string
  /** 被折叠的标签（+N）显示的文字，接收折叠的个数；默认 +N。 */
  overflowTag: (count: number) => string
}

// 适配器在挂载前填入 DOM 环境、定位引擎与元素 getter；缺省时副作用一律短路。
export interface ColorPickerRefs {
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄；只在展开期间调用，层不常驻栈。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 视觉退场与行为资源共享的 Presence；未提供时关闭立即释放。 */
  presence: PresenceHandle | null
  /** 浮层定位引擎；未提供时不产出位置结果。 */
  position: PositionEnginePort | null
  /** 定位锚点，取 trigger。 */
  getAnchorEl: () => HTMLElement | null
  /** 被定位的浮层容器，通常是 positioner。 */
  getFloatingEl: () => HTMLElement | null
  /** 焦点域容器与消解层节点。 */
  getContentEl: () => HTMLElement | null
  /** 二维取色区本体：坐标换算以它的矩形为准，矩形在事件发生时测量。 */
  getAreaEl: () => HTMLElement | null
  /** 取色区的拇指：展开时焦点先落在它上面；没有取色区的结构给 null，焦点落到浮层里第一个可聚焦的控件。 */
  getAreaThumbEl: () => HTMLElement | null
}

/**
 * 取色器运行所需的状态机：自身一台，色相与透明度各一条颜色滑块（各自再内嵌一台滑杆），预设色板一台色块选择器。
 *
 * 三个内嵌组件的值、工作色与状态都受控于取色器，推动经各自的 onValueChange 送回
 * （滑块送回 HSVA.SET，色板送回 VALUE.SET）；轨道矩形由适配器接到各条滑块的内嵌滑杆上。
 * 它们的 DOM 位于取色器的浮层中，各自保留自己的 scope（color-slider / color-swatch-picker），
 * 取色器只提供三个挂载点，挂载点同时充当各自的根节点。
 */
export interface ColorPickerServices {
  root: Service<ColorPickerSchema>
  /** 色相通道的颜色滑块（通道 hue，区间 0-360）。 */
  hueSlider: ColorSliderServices
  /** 透明度通道的颜色滑块（通道 alpha，区间 0-100）；alpha 关闭时整条禁用。 */
  alphaSlider: ColorSliderServices
  /** 预设色板：从一组固定颜色中选择一个。 */
  swatchPicker: Service<ColorSwatchPickerSchema>
  /** 最近使用色：与预设色板同一台色块选择器，格子取 recentColors。 */
  recentSwatchPicker: Service<ColorSwatchPickerSchema>
}

export interface ColorPickerValueChangeDetails {
  /** 选中的颜色，按 format 序列化的值串，恒为数组：单选恒为一项（取色器总有一个颜色），多选按加入先后。 */
  value: string[]
}

export interface ColorPickerOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * Escape 报 esc，点在浮层外或焦点移出浮层报 interact-outside，再点一次触发钮报 close-trigger，
   * 代码调用（setOpen(false)）报 programmatic。选色不收起浮层，不会报 selection。
   */
  reason?: OverlayCloseReason
}

export interface ColorPickerRecentColorsChangeDetails {
  /** 变化后的最近使用色，最新的在最前。 */
  recentColors: string[]
}

export interface ColorPickerFormatErrorDetails {
  type: 'format'
  format: string
}

export interface ColorPickerInputErrorDetails {
  type: 'input'
  channel: ColorPickerInputChannel
  value: string
}

export interface ColorPickerParseErrorDetails {
  type: 'parse'
  source: 'external' | 'api' | 'swatch' | 'eye-dropper'
  value: string
}

export interface ColorPickerEyeDropperErrorDetails {
  type: 'eye-dropper'
  cause: unknown
}

export type ColorPickerErrorDetails
  = | ColorPickerFormatErrorDetails
    | ColorPickerInputErrorDetails
    | ColorPickerParseErrorDetails
    | ColorPickerEyeDropperErrorDetails

/** 四路错误相互独立；修正一路不会清除另一路的诊断。 */
export interface ColorPickerErrors {
  format: ColorPickerFormatErrorDetails | null
  input: ColorPickerInputErrorDetails | null
  parse: ColorPickerParseErrorDetails | null
  eyeDropper: ColorPickerEyeDropperErrorDetails | null
}

/** 数值输入框声明的身份。 */
export interface ColorPickerInputProps {
  channel: ColorPickerInputChannel
}

export interface ColorPickerSchema extends MachineSchema {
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
     * 选中的颜色，值串数组。提供即受控：写入只发 onValueChange 不落内部值。
     * 单选可写裸串，内部一律归一为数组；单选给空数组时是未选：色块不画颜色、值文字显示 placeholder，
     * 取色面从 #000000 起调，选定一个颜色才有值。value 与 defaultValue 都不给时从 #000000 起、算作已选。
     */
    value?: string | string[]
    defaultValue?: string | string[]
    /** 选择模式，默认 single。 */
    /** 多选：浮层里调出的工作色是草稿，按「添加」收进值；缺省单选。 */
    multiple?: boolean
    /** multiple 下最多选几个颜色：选满后「添加」不可按、色块只能点掉已选的。非整数向下取整，小于 1 或不是有限数时不设上限。 */
    maxSelected?: number
    /** 多选时输入行最多摆几枚标签，其余折进 +N 那一枚；默认 3。 */
    maxTagCount?: number
    /** 值串的写法，默认 hex。修改它只改变对外的序列化，工作色恒为 HSVA。 */
    format?: ColorFormat
    /** 展开态。提供即受控：内部不再自行修改，只发 onOpenChange。 */
    open?: boolean
    defaultOpen?: boolean
    /** 整个控件禁用：trigger 与两个按钮使用原生 disabled，取色区与滑杆退出 Tab 序列。 */
    disabled?: boolean
    /** 只读：浮层照常展开（可查看当前颜色），但任何改值的动作都不发生。 */
    readOnly?: boolean
    /**
     * 清空能力，默认开启：单选有值且改得动时露出清空按钮。
     * 写 false 即关掉：清空按钮恒带 hidden 收起、标准结构不再铺它；setValue([]) 照旧能清回未选。
     */
    clearable?: boolean
    /** 校验失败标注：触发钮写 aria-invalid，各部件写 data-invalid，字段外壳按它描红。 */
    invalid?: boolean
    /** 必填：各部件写 data-required（标题据此画星号），表单影子写原生 required；触发钮是按钮，不收 aria-required。 */
    required?: boolean
    /** 预设色板：交给内嵌的色块选择器铺格，选中的格按颜色比较。 */
    swatches?: string[]
    /**
     * 常驻形态：取色面直接铺在页面里，不经触发钮与浮层，与浮层形态共用同一台机器与同一组部件。
     * 开着时恒为展开态，open / defaultOpen / onOpenChange 不起作用，也不接管焦点与点外关闭。
     */
    inline?: boolean
    /**
     * 最近使用色（最新的在最前）。提供即受控：内部只发 onRecentColorsChange，由宿主写回（也由宿主持久化）。
     * 一次取色结束时记一笔：浮层形态在收起那一刻，常驻形态在焦点离开取色面那一刻；
     * 这一轮里颜色没变、或只经 api.setValue 改过就不记。
     */
    recentColors?: string[]
    defaultRecentColors?: string[]
    /** 最近使用色最多留几个，默认 8；写 0 即不记。 */
    maxRecentColors?: number
    /** 表单字段名；提供后表单影子才带 name 并参与提交。 */
    name?: string
    /** 单选未选时值文字显示的提示；缺省取 translations.placeholder。 */
    placeholder?: string
    /** 带透明度，默认关闭。关闭时值串恒为不透明，透明度滑杆与输入框整条禁用。 */
    alpha?: boolean
    /** 尺寸：sm / md / lg。 */
    size?: Size
    /** 盒的形态：outline / subtle / ghost，默认 outline，与同族字段同一套字段外壳。 */
    variant?: ControlVariant
    /** 文字方向。只改写横轴（取色区的饱和度、通道滑杆）上左右两键与指针的语义。 */
    dir?: Direction
    /** 浮层相对锚点的首选落点，默认 bottom-start（起始缘与锚点对齐），空间不足时由定位引擎避让。 */
    placement?: Placement
    /** 浮层与锚点的间距（px），默认 8。 */
    offset?: number
    /**
     * 第一次展开时才挂载 content 里的面板（色域、滑块、通道输入与色板），默认 false。页面上颜色选择器很多（表格每行一个）时，
     * 收起态每个实例背着的整块面板是挂载开销的大头。positioner 与 content 节点照旧常驻；工作色与选中值归机器，不随面板挂卸丢掉。
     * inline 时面板常驻，这一项不起作用。
     */
    lazyMount?: boolean
    /** 收起动画播完后卸载 content 里的面板，默认 false；下次展开重新挂载。inline 时不起作用。 */
    unmountOnExit?: boolean
    translations?: Partial<ColorPickerTranslations>
    /** value 变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onValueChange?: (details: ColorPickerValueChangeDetails) => void
    /** 用户按清空钮清掉了值：先发 onValueChange（value 为空数组），再发它。程序化的 setValue 不发。 */
    onClear?: () => void
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: ColorPickerOpenChangeDetails) => void
    /** 最近使用色变化意图回调；受控时是唯一出口。 */
    onRecentColorsChange?: (details: ColorPickerRecentColorsChangeDetails) => void
    /** 格式、文本、颜色解析或屏幕取色失败；与 value / open 事件独立。 */
    onColorError?: (details: ColorPickerErrorDetails) => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，content 投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 挂载之后展开过没有（含首帧即展开）。lazyMount 下 content 里的面板从第一次展开起才挂载。 */
    opened: boolean
    /**
     * 工作色的值串：取色区、滑块、数值框与触发钮里的色块读的都是它。
     * 单选时它就是选中值（受控时直读 prop 的首项）；多选时它是浮层里调着的草稿，按「添加」才收进 selected。
     */
    value: string
    /** 多选的选中颜色，按加入先后。受控（value 提供）时直读 prop；单选不用它。 */
    selected: string[]
    /** 单选还没选颜色（value 或 defaultValue 是空数组、或按了清空钮）。受控时直读 prop；多选恒为 false。 */
    blank: boolean
    /** 标签行的列表动效接上了：此前首帧就在的标签直接呈现，之后到达的才播进场。 */
    tagListTracked: boolean
    /** 工作色的锚：上一次由内部操作产出的 HSVA 与对应的串，灰度处的色相依靠它保留。 */
    anchor: ColorAnchor | null
    /** 定位引擎回填的最新结果；connect 只读取它，不涉及 DOM 也不调用引擎。 */
    position: PositionResult | null
    /** 某个输入框中尚未接受的草稿；null = 无人编辑，输入框显示规范文本。 */
    draft: ColorPickerDraft | null
    /** 指针正在拖动的部位；拖动结束即清空。 */
    dragTarget: ColorPickerDragTarget | null
    /** 宿主环境是否有 EyeDropper；取色按钮据此禁用。 */
    eyeDropperSupported: boolean
    /** 格式、文本、颜色解析与屏幕取色四路错误。 */
    errors: ColorPickerErrors
    /** 最近使用色，最新的在最前。受控（recentColors 提供）时 cell 直读 prop。 */
    recentColors: string[]
    /** 这一轮取色开始前的值串：第一次由用户改色时记下，一轮结束时与当前值比较决定记不记最近使用色。 */
    sessionValue: string | null
    /**
     * 按压通道：清空钮或取色按钮被 Space / Enter 或触屏手指按住期间记下是哪一颗，该部件投影 data-pressed。
     * 抬起、失焦、指针取消时撤下；取色按钮另在屏幕取色开始（窗口随即失焦）、浮层收起时撤下，
     * 清空钮另在它收起（值清空、多选、常驻形态、clearable 为 false）时撤下。
     */
    pressed: ColorPickerPressedKey | null
  }
  computed: Record<string, never>
  refs: ColorPickerRefs
  state: 'closed' | 'open' | 'open.idle' | 'open.dragging' | 'open.picking'
  event:
    | { type: 'OPEN' }
    | { type: 'TOGGLE' }
    | { type: 'CLOSE', src?: 'esc' | 'interact-outside' }
    // 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    /** 整体改写工作色（预设色板、屏幕取色、单选的外部 setValue 都经过它）；解析失败时原值不变并报告来源。 */
    | { type: 'VALUE.SET', value: string, source?: 'api' | 'swatch' }
    /** 多选：整份替换选中的那一组（外部 setValue）。 */
    | { type: 'SELECTED.SET', value: string[] }
    /** 单选：清回未选（清空钮）。 */
    | { type: 'VALUE.CLEAR' }
    /** 多选：把工作色收进选中值。 */
    | { type: 'VALUE.ADD' }
    /** 多选：摘掉一个选中值（标签的删除钮、触发钮上的退格）。 */
    | { type: 'VALUE.REMOVE', value: string }
    /** 多选：色块点一下切换选中。 */
    | { type: 'VALUE.TOGGLE', value: string }
    | { type: 'TAG_LIST.TRACKED' }
    /** 取色区按比例落点（0-1），由拖动路径发出。 */
    | { type: 'AREA.SET', x: number, y: number }
    /** 取色区上按方向键移动一格。 */
    | { type: 'AREA.STEP', axis: 'x' | 'y', direction: 1 | -1, large?: boolean }
    /** 取色区某条轴取端点。 */
    | { type: 'AREA.TO_EDGE', axis: 'x' | 'y', edge: 'min' | 'max' }
    /** 某条内嵌颜色滑块推出了新的工作色；串是有损的，灰度处的色相只能从这里获取。 */
    | { type: 'HSVA.SET', hsva: ColorHsva }
    /** 用户在数值框中输入：保留草稿，可接受时立即接受。 */
    | { type: 'INPUT.CHANGE', channel: ColorPickerInputChannel, value: string }
    /** 接受数值框（回车或失焦）：可接受时落值，不可接受时保留草稿与错误。 */
    | { type: 'INPUT.COMMIT', channel: ColorPickerInputChannel }
    | { type: 'DRAG.START', target: ColorPickerDragTarget, point: ColorPickerPoint }
    | { type: 'DRAG.MOVE', point: ColorPickerPoint }
    | { type: 'DRAG.END' }
    /** 唤起屏幕取色。 */
    | { type: 'EYE_DROPPER.OPEN' }
    | { type: 'EYE_DROPPER.RESULT', value: string }
    /** 用户按 Esc 放弃取色。 */
    | { type: 'EYE_DROPPER.CANCEL' }
    | { type: 'EYE_DROPPER.ERROR', cause: unknown }
    | { type: 'ERROR.CLEAR' }
    /** 常驻形态下焦点离开取色面：一轮取色结束。 */
    | { type: 'SESSION.END' }
    /** 清空最近使用色。 */
    | { type: 'RECENT.CLEAR' }
    /** 常驻形态打开（watch 派发）：落展开态。 */
    | { type: 'INLINE.SYNC' }
    /** 常驻形态关掉、open 又没受控为真（watch 派发）：收起。 */
    | { type: 'INLINE.CLOSE' }
    | { type: 'FORM.RESET' }
    /** 按压通道（shared/press）：清空钮或取色按钮被 Space / Enter 或触屏按住；disabled 由连接层按那颗按钮当下能不能用带入。 */
    | { type: 'PRESS.START', key: ColorPickerPressedKey, disabled?: boolean }
    /** 那颗按钮抬起、失焦或指针取消；只松开 key 对得上的那一颗。 */
    | { type: 'PRESS.END', key: ColorPickerPressedKey }
  tag: never
  guard: 'isOpenControlled' | 'canInteract' | 'canPick' | 'canPress' | 'isInline'
  action:
    | 'invokeOnOpen'
    | 'invokeOnClose'
    | 'syncOpen'
    | 'syncValueError'
    | 'syncFormatError'
    | 'syncEyeDropperSupport'
    | 'setValue'
    | 'setArea'
    | 'stepArea'
    | 'areaToEdge'
    | 'setHsva'
    | 'setDraft'
    | 'commitDraft'
    | 'clearDraft'
    | 'startDrag'
    | 'dragMove'
    | 'endDrag'
    | 'setValueFromEyeDropper'
    | 'setEyeDropperError'
    | 'clearEyeDropperError'
    | 'clearErrors'
    | 'resetToDefault'
    | 'startPress'
    | 'endPress'
    | 'releaseEyeDropperPress'
    | 'releaseWhenInert'
    | 'recordRecent'
    | 'clearRecent'
    | 'syncInline'
    | 'clearOpenedAtMount'
    | 'markOpened'
    | 'setSelected'
    | 'clearValue'
    | 'addValue'
    | 'removeValue'
    | 'toggleValue'
    | 'markTagListTracked'
  effect: 'trackPosition' | 'trackLayer' | 'trackPointer' | 'runEyeDropper' | 'trackTagListMotion'
}

export interface ColorPickerApi<T extends PropTypes = PropTypes> {
  open: boolean
  /** 选中的颜色，值串数组（与 onValueChange 发出的是同一个）：单选是一项、未选时为空，多选按加入先后。 */
  value: string[]
  multiple: boolean
  /** 工作色的值串：取色面从它调起；单选时就是选中值，多选时是浮层里调着的草稿。单选未选时是取色面的起调色 #000000。 */
  color: string
  /** 单选还没选颜色：色块不画颜色，值文字显示 placeholder，清空钮收起。 */
  empty: boolean
  /** 值文字显示的内容：工作色的值串；单选未选时是 placeholder。 */
  valueText: string
  rgba: ColorRgba
  /** 工作色。取色区与色相滑杆读取的都是它。 */
  hsva: ColorHsva
  format: ColorFormat
  alpha: boolean
  disabled: boolean
  readOnly: boolean
  invalid: boolean
  required: boolean
  /** 指针正在拖动某一部位。 */
  dragging: boolean
  /** 屏幕取色正在进行。 */
  picking: boolean
  eyeDropperSupported: boolean
  /** 格式、文本、颜色解析与屏幕取色四路互不覆盖的错误。 */
  errors: ColorPickerErrors
  /** 预设色板（原样透传 swatches prop，默认为空数组）。 */
  swatches: string[]
  /** 常驻形态。 */
  inline: boolean
  /** 清空能力是否开启（clearable 没写成 false）。 */
  clearable: boolean
  /** 最近使用色，最新的在最前。 */
  recentColors: string[]
  /** 多选时「添加」此刻可按：工作色还没选过、也没到 maxSelected。 */
  canAdd: boolean
  /** 多选时可见的标签（受 maxTagCount 截断），与 value 同序；单选恒为空数组。 */
  tags: ColorPickerTagMeta[]
  /** 合上作者覆盖后的文案。 */
  translations: ColorPickerTranslations
  /** 被 maxTagCount 折叠的标签数。 */
  overflowCount: number
  /** +N 标签显示的文字（由 translations.overflowTag 计算）；没有折叠的标签时为空串。 */
  overflowText: string
  /** 色相颜色滑块的 api：部件属性与取值都从这里获取，DOM 带 data-scope="color-slider"。 */
  hueSlider: ColorSliderApi<T>
  /** 透明度颜色滑块的 api。 */
  alphaSlider: ColorSliderApi<T>
  /** 预设色板的 api，DOM 带 data-scope="color-swatch-picker"。 */
  swatchPicker: ColorSwatchPickerApi<T>
  /** 最近使用色那台色块选择器的 api。 */
  recentSwatchPicker: ColorSwatchPickerApi<T>
  /** 某个数值框当前应显示的文字（有草稿显示草稿，否则显示规范文本）。 */
  inputText: (channel: ColorPickerInputChannel) => string
  setOpen: (next: boolean) => void
  /** 改选中值：单选取首项改工作色、给空数组清回未选（不发 onClear），多选整份替换。 */
  setValue: (next: string[]) => void
  /** 多选：把工作色收进值（与按「添加」同一条路）。 */
  add: () => void
  /** 多选：摘掉一个选中值。 */
  deselect: (value: string) => void
  /** 清除四路显式错误；屏幕取色重试也会先清除自己那一路。 */
  clearError: () => void
  /** 清空最近使用色。 */
  clearRecentColors: () => void
  getRootProps: () => T['element']
  getLabelProps: () => T['label']
  getControlProps: () => T['element']
  /** 标签行：多选时放在盒里、触发钮之前，收纳可见标签与 +N 标签；单选时整体 hidden。 */
  getTagListProps: () => T['element']
  /** 标签：一个选中值一个，即库内 tag 的 root（data-scope="tag"），另带 data-value 与画色点用的颜色。 */
  getTagProps: (props: ColorPickerTagProps) => T['element']
  /** 标签文字所在的块（tag 的 label）；标签与 +N 共用。 */
  getTagLabelProps: () => T['element']
  /** 被折叠的标签合成的一个：同样是 tag 的 root，显示 overflowText、带 data-count；没有折叠的标签时 hidden。 */
  getOverflowTagProps: () => T['element']
  /** 标签删除按钮：即所在标签那份 tag 的 close-trigger，可及名使用 translations.deleteItem；不占 Tab 位、按下不夺焦。 */
  getItemDeleteTriggerProps: (props: ColorPickerTagProps) => T['button']
  getTriggerProps: () => T['button']
  /**
   * 清空钮：触发钮的兄弟节点（按钮不能套按钮），单选有值时才显示，按下清回未选、不碰开合；
   * 不占 Tab 位，可及名使用 translations.clearTrigger。多选与未选时 hidden。
   */
  getClearTriggerProps: () => T['button']
  getValueTextProps: () => T['element']
  getSwatchProps: () => T['element']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  getSaturationAreaProps: () => T['element']
  getAreaThumbProps: () => T['element']
  /** 色相滑块的挂载点，同时充当该滑块的根节点：滑块 root 的状态标记同步写在它身上。 */
  getHueSliderProps: () => T['element']
  /** 透明度滑块的挂载点，同上。 */
  getAlphaSliderProps: () => T['element']
  getChannelInputProps: (props: ColorPickerInputProps) => T['input']
  getEyeDropperTriggerProps: () => T['button']
  /** 预设色板的挂载点，同时充当色板的根节点（role=radiogroup 与键盘处理都在它身上）。 */
  getSwatchPickerProps: () => T['element']
  /** 最近使用色的挂载点，同上；还没有最近使用色时收起。 */
  getRecentSwatchPickerProps: () => T['element']
  /** 「添加」：多选时把工作色收进值，浮层不收；单选时 hidden。文字由作者写。 */
  getConfirmTriggerProps: () => T['button']
  /**
   * 表单影子：值随表单提交。提供 name 后才带 name，未提供时不参与提交。
   * 多选时一个选中值一份同名输入：传 `{ value }` 产出那一份，不传是首个选中值那一份。
   */
  getHiddenInputProps: (props?: ColorPickerHiddenInputProps) => T['input']
  /**
   * content 里的面板此刻该不该挂载。`present` 是适配器的退场闸门：展开中或收起动画还没播完为真。
   * 缺省与 inline 时恒为真；lazyMount 下没展开过为假；unmountOnExit 下闸门落下（退场播完）即为假。
   * positioner 与 content 节点不受它管，一向常驻。
   */
  isContentMounted: (present: boolean) => boolean
}
