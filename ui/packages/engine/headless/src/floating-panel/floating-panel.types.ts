/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 floating panel 类型契约。

import type { MachineSchema, OverlayCloseReason, PropTypes } from '@xihan-ui/core'
import type { TitleDescriptionParts } from '../shared/overlay/title-description'

/**
 * 面板的三种形态：常规（作者设置的位置与尺寸）、收拢（只保留标题栏）、铺满（占满视口）。
 * 取值与 floating-panel.css 的 [data-window-state] 选择器一一对应。
 */
export type FloatingPanelWindowState = 'default' | 'maximized' | 'minimized'

/**
 * 正被按住的按钮：开合触发器、关闭钮，或指向某一形态的形态钮（`window-state:<形态>`）。
 * 标题栏上排着两三颗形态钮，只记一个布尔分不清按住的是哪颗。
 */
export type FloatingPanelPressedPart = 'trigger' | 'close-trigger' | `window-state:${FloatingPanelWindowState}`

/**
 * 八个改尺把手对应的边，取值为罗盘方位：n 上 / e 右 / s 下 / w 左，两两组合即四角。
 * 这是屏幕方位而不是逻辑方位：推动量来自指针与方向键，两者都是屏幕坐标。
 */
export type FloatingPanelResizeEdge = 'e' | 'n' | 'ne' | 'nw' | 's' | 'se' | 'sw' | 'w'

/** 面板左上角相对视口的像素坐标。 */
export interface FloatingPanelPosition {
  x: number
  y: number
}

/**
 * 面板的像素尺寸：`dimensions` 与 `minSize` / `maxSize` 三处都使用它。
 * 本组件不带视觉三轴的 size，皮肤中也没有 [data-size] 选择器。
 */
export interface FloatingPanelSize {
  width: number
  height: number
}

/** 指针在视口中的落点。 */
export interface FloatingPanelPoint {
  clientX: number
  clientY: number
}

/**
 * 一次拖动或改尺从按下时刻起冻结的全部依据。
 * 每帧从按下时的矩形加指针总位移重新计算，不累加每帧增量：
 * 累加在顶到尺寸下限之后无法恢复。
 */
export interface FloatingPanelDragSession {
  /** 移动整块面板，或推动某一条边。 */
  kind: 'move' | 'resize'
  /** kind 为 move 时没有边。 */
  edge: FloatingPanelResizeEdge | null
  origin: FloatingPanelPoint
  position: FloatingPanelPosition
  size: FloatingPanelSize
}

export interface FloatingPanelOpenChangeDetails {
  open: boolean
  /**
   * 本次关闭的原因；展开时不带。
   * Esc 报 esc，关闭钮与再点一次触发器报 close-trigger，代码调用（setOpen(false)）报 programmatic。
   * 面板不随层外交互收起，不会报 interact-outside。
   */
  reason?: OverlayCloseReason
}

export interface FloatingPanelPositionChangeDetails {
  position: FloatingPanelPosition
}

export interface FloatingPanelDimensionsChangeDetails {
  dimensions: FloatingPanelSize
}

export interface FloatingPanelWindowStateChangeDetails {
  windowState: FloatingPanelWindowState
}

/** 指针按住拖拽把手、开始移动面板的那一刻，坐标是按下处。 */
export interface FloatingPanelDragStartDetails {
  clientX: number
  clientY: number
}

/**
 * 这一场移动收尾。手松开时坐标是松手处；系统收回指针或拖动途中面板被收起时 canceled 为 true，
 * 坐标是最后跟到的那一点。
 */
export interface FloatingPanelDragEndDetails {
  clientX: number
  clientY: number
  canceled: boolean
}

/** 改尺把手的声明：对应哪条边。 */
export interface FloatingPanelResizeTriggerProps {
  edge: FloatingPanelResizeEdge
}

/** 形态按钮的声明：按下它切换到哪个形态。 */
export interface FloatingPanelWindowStateTriggerProps {
  windowState: FloatingPanelWindowState
}

/** 读屏文案，默认英文。 */
export interface FloatingPanelTranslations {
  /** 拖拽把手的 aria-label：把手通常只是一小片纹理，读屏无法朗读其用途。 */
  dragTrigger: string
  /** 改尺把手的 aria-label：八个把手在读屏中完全相同，不报方位就无法区分按下的是哪一个。 */
  resizeTrigger: (edge: FloatingPanelResizeEdge) => string
  /** 改尺把手的 aria-valuetext：把当前尺寸朗读为可理解的文字，两根轴一并报出。 */
  resizeValueText: (size: FloatingPanelSize) => string
  /** 形态按钮的 aria-label：三个按钮通常只有图标。 */
  windowStateTrigger: (windowState: FloatingPanelWindowState) => string
  close: string
}

// 适配器在挂载前填入元素 getter；纯逻辑测试下保持缺省（拖动时取不到文档，副作用空跑）。
export interface FloatingPanelRefs {
  getContentEl: () => HTMLElement | null
  /** 当前这场拖动 / 改尺的依据；不在拖动中时为 null。 */
  session: FloatingPanelDragSession | null
  /** 这一场移动最后跟到的指针位置；报过拖动开始、还没报结束时才有值。 */
  dragPoint: FloatingPanelPoint | null
  /** 这一扇窗在页面窗口叠放序里的身份；展开期间在栈里。 */
  stackKey: object
}

export interface FloatingPanelSchema extends MachineSchema {
  props: {
    /** 展开态。提供即受控：内部不再自行修改，只发 onOpenChange。 */
    open?: boolean
    defaultOpen?: boolean
    /** 面板左上角坐标（px，相对视口）。提供即受控。 */
    position?: FloatingPanelPosition
    defaultPosition?: FloatingPanelPosition
    /** 面板尺寸（px）。提供即受控。 */
    dimensions?: FloatingPanelSize
    defaultDimensions?: FloatingPanelSize
    /** 尺寸下限，默认 160×120。 */
    minSize?: FloatingPanelSize
    /** 尺寸上限，未提供时不封顶。与 minSize 冲突时以 minSize 为准。 */
    maxSize?: FloatingPanelSize
    /** 形态。提供即受控。 */
    windowState?: FloatingPanelWindowState
    defaultWindowState?: FloatingPanelWindowState
    /** 是否允许移动面板，默认 true；铺满形态下恒不可移动。 */
    draggable?: boolean
    /** 是否允许改尺寸，默认 true；只有常规形态下可以改尺寸。 */
    resizable?: boolean
    /** 禁用：不可移动、不可改尺寸、不可切换形态；开合与关闭不受影响。 */
    disabled?: boolean
    /**
     * 作者实际渲染了哪些部件，由适配器统计；省略即按在场处理（服务端直出与挂载前）。
     * title 不在场时 content 不写 aria-labelledby，名字由作者在 content 上写 aria-label。
     */
    parts?: Pick<TitleDescriptionParts, 'title'>
    translations?: Partial<FloatingPanelTranslations>
    /** open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 */
    onOpenChange?: (details: FloatingPanelOpenChangeDetails) => void
    /** 位置变化意图回调；拖动过程中连续发出。 */
    onPositionChange?: (details: FloatingPanelPositionChangeDetails) => void
    /** 尺寸变化意图回调；改尺过程中连续发出。 */
    onDimensionsChange?: (details: FloatingPanelDimensionsChangeDetails) => void
    onWindowStateChange?: (details: FloatingPanelWindowStateChangeDetails) => void
    /** 指针开始移动面板（按下拖拽把手、进入拖动态）。改尺与键盘平移不报。 */
    onDragStart?: (details: FloatingPanelDragStartDetails) => void
    /** 这一场移动收尾，含取消；与 onDragStart 一一对应。 */
    onDragEnd?: (details: FloatingPanelDragEndDetails) => void
  }
  context: {
    /**
     * 挂载时开着、还没收起过：这一段打开属于首帧，定位层投影 data-instant 直接呈现、不播进场。
     * 第一次收起时清掉，之后的每一次打开照常进场。
     */
    openedAtMount: boolean
    /** 面板左上角坐标。受控（position 提供）时 cell 直读 prop，写入只发回调不修改内部值。 */
    position: FloatingPanelPosition
    /** 面板尺寸，恒已夹进 minSize / maxSize。 */
    dimensions: FloatingPanelSize
    windowState: FloatingPanelWindowState
    /**
     * 正被按住的按钮：Space / Enter 或触屏手指按下到松开之间，该按钮投影 data-pressed；没有按住时为 null。
     * 指针按住由 :active 表出。
     */
    pressed: FloatingPanelPressedPart | null
    /**
     * 进出最大化的那一段几何补间正在播：形态切进或切出 maximized 时为真，定位层上的过渡播完才撤。
     * 定位层投影 data-animating，皮肤只在这一档挂位置与尺寸的过渡，拖动与改尺寸照旧跟手。
     */
    windowAnimating: boolean
    /** 上一次落定的形态：与 windowState 对照，判出这一次切换有没有进出最大化。 */
    settledWindowState: FloatingPanelWindowState
    /**
     * 在页面窗口叠放序里从上往下数第几扇，最上面为 0；展开期间随别的面板提上来、收起而变。
     * 定位层的 --xh-_layer 取抽屉层减去它。
     */
    windowDepth: number
  }
  computed: Record<string, never>
  refs: FloatingPanelRefs
  state: 'closed' | 'open' | 'open.dragging' | 'open.idle' | 'open.resizing'
  event:
    | { type: 'OPEN' }
    | { type: 'CLOSE', src?: 'close-trigger' | 'esc' }
    | { type: 'TOGGLE' }
    /** 受控回写：宿主改 open prop 后由 watch 派发，无条件跳转，不再通知。 */
    | { type: 'CONTROLLED.OPEN' }
    | { type: 'CONTROLLED.CLOSE' }
    | { type: 'POSITION.SET', position: FloatingPanelPosition }
    /** 键盘平移：dx / dy 是屏幕坐标中的位移，向右、向下为正。 */
    | { type: 'POSITION.NUDGE', dx: number, dy: number }
    | { type: 'DIMENSIONS.SET', dimensions: FloatingPanelSize }
    /** 键盘改尺：推动 edge 对应的边，位移同样是屏幕坐标。 */
    | { type: 'DIMENSIONS.NUDGE', edge: FloatingPanelResizeEdge, dx: number, dy: number }
    | { type: 'WINDOW_STATE.SET', windowState: FloatingPanelWindowState }
    | { type: 'DRAG.START', point: FloatingPanelPoint }
    | { type: 'RESIZE.START', edge: FloatingPanelResizeEdge, point: FloatingPanelPoint }
    | { type: 'DRAG.MOVE', point: FloatingPanelPoint }
    /** 指针会话收尾：point 是抬起处，canceled 表示被系统收回。 */
    | { type: 'DRAG.END', point?: FloatingPanelPoint, canceled?: boolean }
    // 按压通道（shared/press）：Space / Enter 或触屏按住与松开，part 说的是哪颗按钮
    | { type: 'PRESS.START', part: FloatingPanelPressedPart }
    | { type: 'PRESS.END', part: FloatingPanelPressedPart }
    /** 进出最大化的几何过渡播完。 */
    | { type: 'WINDOW_STATE.SETTLED' }
    /** 在面板上按下或焦点进到面板里：提到窗口叠放序最上面。 */
    | { type: 'WINDOW.RAISE' }
    /** 窗口叠放序变了：depth 是从上往下数第几扇。 */
    | { type: 'WINDOW.DEPTH', depth: number }
  tag: never
  guard: 'canDrag' | 'canInteract' | 'canResize' | 'isOpenControlled' | 'canPress'
  action:
    | 'invokeOnClose'
    | 'invokeOnOpen'
    | 'syncOpen'
    | 'setPosition'
    | 'nudgePosition'
    | 'setDimensions'
    | 'nudgeDimensions'
    | 'setWindowState'
    | 'startSession'
    | 'invokeDragStart'
    | 'invokeDragEnd'
    | 'dragMove'
    | 'startPress'
    | 'endPress'
    | 'releaseWhenInert'
    | 'syncWindowAnimation'
    | 'clearWindowAnimation'
    | 'clearOpenedAtMount'
    | 'raiseWindow'
    | 'setWindowDepth'
  effect: 'trackPointer' | 'joinWindowStack' | 'trackBodyDisclosure'
}

export interface FloatingPanelApi<T extends PropTypes = PropTypes> {
  open: boolean
  windowState: FloatingPanelWindowState
  position: FloatingPanelPosition
  dimensions: FloatingPanelSize
  /** 正在被指针移动。 */
  dragging: boolean
  /** 正在被指针改尺。 */
  resizing: boolean
  disabled: boolean
  /** 当前是否可移动：作者允许、未禁用、且不是铺满形态。 */
  canDrag: boolean
  /** 当前是否可改尺寸：作者允许、未禁用、且是常规形态。 */
  canResize: boolean
  setOpen: (next: boolean) => void
  setPosition: (next: FloatingPanelPosition) => void
  /** 尺寸会被夹进 minSize / maxSize 之后才落定。 */
  setDimensions: (next: FloatingPanelSize) => void
  setWindowState: (next: FloatingPanelWindowState) => void
  getRootProps: () => T['element']
  getTriggerProps: () => T['button']
  getPositionerProps: () => T['element']
  getContentProps: () => T['element']
  getHeaderProps: () => T['element']
  getTitleProps: () => T['element']
  getDragTriggerProps: () => T['button']
  /** 把手是 role=separator 的元素而不是按钮：方向键推动边，激活键在这里没有语义。 */
  getResizeTriggerProps: (props: FloatingPanelResizeTriggerProps) => T['element']
  getWindowStateTriggerProps: (props: FloatingPanelWindowStateTriggerProps) => T['button']
  getCloseTriggerProps: () => T['button']
  getBodyProps: () => T['element']
}
