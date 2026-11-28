/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 slider 类型契约。

import type { Direction, MachineSchema, Orientation, PropTypes, Size, Tone } from '@xihan-ui/core'

export interface SliderValueChangeDetails {
  value: number[]
}

export interface SliderValueChangeEndDetails {
  value: number[]
  /** 刚被推动的滑块的下标。 */
  index: number
}

export interface SliderPoint {
  clientX: number
  clientY: number
}

/** 一次拖动在推什么：一个拇指，或整段已选区间（两端拇指一起平移）。 */
export type SliderDragMode = 'range' | 'thumb'

/** 整段拖动的起点快照：按下时指针落点的值与整组值，位移一律从这里算起。 */
export interface SliderRangeDragOrigin {
  pointer: number
  values: number[]
}

export interface SliderValueTextDetails {
  value: number
  /** 第几个滑块；多滑块时用于区分起点与终点。 */
  index: number
}

export interface SliderSchema extends MachineSchema {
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
    value?: number[]
    defaultValue?: number[]
    /** 最小值，默认 0。 */
    min?: number
    /** 最大值，默认 100。 */
    max?: number
    /** 步长，默认 1；方向键每按一下移动一步。 */
    step?: number
    /** PageUp / PageDown 的步长，默认 10 倍 step。 */
    largeStep?: number
    orientation?: Orientation
    dir?: Direction
    disabled?: boolean
    readOnly?: boolean
    invalid?: boolean
    /**
     * 必填：根与标题带 data-required（标题据此画星号）。拇指是 role=slider，不收 aria-required；
     * 滑块恒有值，表单影子不带原生 required。
     */
    required?: boolean
    /** 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色 */
    tone?: Tone
    /** 尺寸：sm / md / lg，决定拇指直径与轨道厚度 */
    size?: Size
    /** 表单字段名；多滑块时逐个 append。 */
    name?: string
    /** 相邻滑块至少相隔的格数，默认 0（可以贴在一起但不能交换顺序）。 */
    minStepsBetweenThumbs?: number
    /** 刻度表：轨道上的圆点与文案，点击文案即跳到该值。 */
    marks?: SliderMark[]
    /** 只接受刻度落点：拖动、点击与键盘都吸附到最近 / 下一档刻度。 */
    snapToMarks?: boolean
    /**
     * 反向：min 落在轨道的末端（横排在行尾、竖排在顶端），已选区间从末端画起。
     * 方向键跟随屏幕方向：拇指在屏幕上往哪边挪，按的就是哪个键。默认 false。
     */
    inverted?: boolean
    /**
     * 多拇指时按住两端拇指之间的轨道拖动，整段区间一起平移、宽度不变；按在拇指上仍只推那一个。
     * 只认刻度落点（snapToMarks）时不生效：整段平移会把拇指推离刻度。默认 false。
     */
    draggableRange?: boolean
    /** 画出已选区间（range 部件）并给落进区间的刻度上色，默认 true；关掉后轨道只剩底槽与拇指。 */
    trackFill?: boolean
    /**
     * 把值转换为可读文字，产出写入拇指的 aria-valuetext。
     * 未提供时不写该属性，读屏回退为朗读 aria-valuenow。
     */
    getValueText?: (details: SliderValueTextDetails) => string
    /** 每次推动都发出；拖动过程中连续发出。 */
    onValueChange?: (details: SliderValueChangeDetails) => void
    /** 只在一次操作结束时发出一次，适合用于发起请求。 */
    onValueChangeEnd?: (details: SliderValueChangeEndDetails) => void
  }
  context: {
    value: number[]
    /** 正在被推动的滑块下标：拖动期间是被抓住的滑块，键盘操作时是聚焦的滑块。 */
    activeIndex: number
    /** 按住之后指针挪动过：拇指改为跟手、不带过渡；按下那一下点到轨道上的跳位照常滑过去。松手即清。 */
    following: boolean
    /** 这一次拖动在推什么；不在拖动时为 null。 */
    dragMode: SliderDragMode | null
    /** 整段拖动的起点快照；只推一个拇指时为 null。 */
    rangeOrigin: SliderRangeDragOrigin | null
  }
  computed: Record<string, never>
  refs: {
    getTrackEl: () => HTMLElement | null
  }
  state: 'idle' | 'dragging'
  event:
    /** 整组赋值（作者的命令式出口）；写入前逐个吸附到 step 网格并按邻居顺序归位。 */
    | { type: 'VALUE.SET', value: number[] }
    | { type: 'THUMB.STEP', index: number, direction: 1 | -1, large?: boolean }
    | { type: 'THUMB.TO_MIN', index: number }
    | { type: 'THUMB.TO_MAX', index: number }
    | { type: 'THUMB.SET', index: number, value: number }
    | { type: 'THUMB.FOCUS', index: number }
    /** onThumb：按在拇指上（只推那一个，不做整段拖动）。 */
    | { type: 'DRAG.START', point: SliderPoint, onThumb?: boolean }
    | { type: 'DRAG.MOVE', point: SliderPoint }
    | { type: 'DRAG.END' }
    | { type: 'FORM.RESET' }
  tag: never
  guard: 'canDrag'
  action:
    | 'setValue'
    | 'stepThumb'
    | 'thumbToMin'
    | 'thumbToMax'
    | 'setThumb'
    | 'setActiveIndex'
    | 'grabNearestThumb'
    | 'dragThumb'
    | 'clearDrag'
    | 'invokeChangeEnd'
    | 'resetToDefault'
  effect: 'trackPointer'
}

/** 一档刻度：落点值与可选文案。 */
export interface SliderMark {
  value: number
  label?: string
}

/** 刻度部件的声明：代表哪个落点。 */
export interface SliderTickProps {
  value: number
}

/** 刻度的呈现数据。 */
export interface SliderMarkMeta {
  value: number
  label: string | undefined
  /** 在轨道上的位置，0-1。 */
  percent: number
  /** 落在已选区间内（单滑块 = 小于等于当前值），皮肤据此分段上色。 */
  active: boolean
}

export interface SliderThumbState {
  index: number
  value: number
  /** 该滑块在轨道上的位置，0-1。作者用它定位。 */
  percent: number
  /** 它自身可到达的范围（被邻居阻挡的部分不计）。 */
  min: number
  max: number
}

export interface SliderApi<T extends PropTypes = PropTypes> {
  value: number[]
  /** 已选区间在轨道上的起止，0-1。 */
  range: { start: number, end: number }
  thumbs: SliderThumbState[]
  /** 刻度呈现数据：夹进区间、升序去重，带位置与分段上色标记。 */
  marks: SliderMarkMeta[]
  dragging: boolean
  disabled: boolean
  readOnly: boolean
  /** 某个拇指的值文本：提供 getValueText 时是其产出，否则是值本身。 */
  valueText: (index: number) => string
  setValue: (next: number[]) => void
  setThumbValue: (index: number, next: number) => void
  getRootProps: () => T['element']
  getLabelProps: () => T['label']
  getControlProps: () => T['element']
  getTrackProps: () => T['element']
  getRangeProps: () => T['element']
  getThumbProps: (index: number) => T['element']
  /** 值气泡：挂在拇指中显示该拇指的当前值；aria-hidden，读屏使用拇指自身的 aria-valuetext。 */
  getValueTextProps: (index: number) => T['element']
  /** 刻度容器。 */
  getTickGroupProps: () => T['element']
  /** 刻度点：轨道上的圆点，纯装饰。 */
  getTickProps: (props: SliderTickProps) => T['element']
  /** 刻度文案：点击把最近的滑块跳到该档。 */
  getTickLabelProps: (props: SliderTickProps) => T['element']
  getHiddenInputProps: (index: number) => T['input']
}

/** 读屏文案。本组件目前没有需要外露的文案，保留该位。 */
export interface SliderTranslations {}
