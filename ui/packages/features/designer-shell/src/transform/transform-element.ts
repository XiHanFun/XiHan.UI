/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-transform>：变换覆盖层。叠在画布上方，画选中框、控制柄、旋转柄、对齐线、框选框、悬停框与度量标签，
// 并跑移动、框选与控制柄的手势会话；命中判断归设计器。坐标只认 Viewport，覆盖层左上角就是视口的屏幕原点。
// 覆盖层本身不接指针，只有控制柄接；移动与框选由设计器命中后调 startMove / startMarquee 开始。
// 多选时控制柄画在整体包围框上，拖动按包围框等比缩放全部选中项。
// 写 slot="toolbar" 的子节点是上下文工具条：浮在选中框上方，贴顶放不下时翻到下方，手势中收起；左右夹在覆盖层里，
// 最宽到覆盖层的宽减去两侧间距，里面的工具条放不下的收进自己的「更多」；
// edgeLines 给了时沿选中框（多选为整体包围框）四边画贯穿覆盖层的虚线，左、上两条带坐标，用来与远处的元素和标尺比对位置。
// focusToolbar() 把焦点交给它，在工具条里按 Esc 回到交之前的位置。画的框与控制柄都是 aria-hidden，工具条不是。
// 给了 measureOptions 时选中框下方有尺寸徽标：measure 为 gesture 时只在拖动、缩放中只读显示；为 selection 时选中即常驻，
// 单选可缩放时宽高各一个数字框，改了派发 measure-change，由设计器改模型；徽标同样左右夹在覆盖层里。工具条翻到下方时排在徽标下面；
// 工具条在徽标之前，在工具条里按 Tab 接着进到徽标。

import type { LengthUnit, MarqueeMode, Point, Rect, ResizeHandle, Size, SnapGuide, SnapOptions, Viewport } from '@xihan-ui/designer-kit'
import type { PointerEndDetails, PointerSession, PointerSessionDetails } from '@xihan-ui/pointer'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { PanRequestDetail } from '../drag/drag'
import type { DesignerTransformTranslations } from '../translations'
import {
  convertLength,
  formatLength,
  handlePoints,
  LENGTH_UNIT_SYMBOLS,
  marqueeModeFromDrag,
  marqueeRect,
  rectCenter,
  resizeWithHandle,
  rotatedBounds,
  rotateWithHandle,
  screenToWorld,
  snapRect,
  stepLength,
  unionRects,
  worldToScreen,
} from '@xihan-ui/designer-kit'
import { createPointerSession, edgeScrollDelta, resolveSessionDoc, shouldActivate } from '@xihan-ui/pointer'
import { BOOLEAN_CONVERTER, createAuthoredElement, createGeneratedElement, emitEvent, setText, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { defineTransformElements } from '../internal/ui-elements'

/** 一个选中项与它能做的变换。 */
export interface DesignerTransformItem {
  readonly id: string
  /** 世界坐标，可带旋转角。 */
  readonly rect: Rect
  /** 缩放控制柄：true 为八向（缺省），false 为不能缩放，数组为只给这些方向；多选时每一项都是八向才出整体控制柄。 */
  readonly handles?: readonly ResizeHandle[] | boolean
  /** 显示旋转柄，缺省不显示。 */
  readonly rotatable?: boolean
  /** 缩放时总是保持宽高比；没开时按住 Shift 也保持。 */
  readonly keepAspect?: boolean
  /** 缩放的最小尺寸，世界单位；多选整体缩放时任一项缩到它即停。 */
  readonly minSize?: Size
}

/** 手势的种类。 */
export type DesignerTransformKind = 'move' | 'resize' | 'rotate'

/** 手势的阶段。 */
export type DesignerGesturePhase = 'start' | 'move' | 'end' | 'cancel'

/** 吸附选项；threshold 不给时取屏幕上的固定像素除以 zoom。 */
export type DesignerSnapOptions = Omit<SnapOptions, 'threshold'> & { readonly threshold?: number }

/** 尺寸徽标何时显示：gesture 只在拖动、缩放中只读显示；selection 选中即常驻，单选可缩放时带宽高微调。 */
export type DesignerMeasureMode = 'gesture' | 'selection'

/** 贯穿画布的虚线何时画：none 不画；gesture 只在移动、缩放、旋转中画；selection 有选中就画。 */
export type DesignerEdgeLineMode = 'none' | 'gesture' | 'selection'

/** 尺寸徽标逐轴的换算：模型长度与显示值互换。按格计这类两轴换算不同、也不是长度单位的设计器给它。 */
export interface DesignerMeasureConvert {
  /** 模型长度换成显示值，如画布像素换成格数。 */
  readonly toDisplay: (value: number, axis: 'width' | 'height') => number
  /** 显示值换回模型长度。 */
  readonly toModel: (value: number, axis: 'width' | 'height') => number
}

/** 尺寸徽标的单位、精度与步长。 */
export interface DesignerMeasureOptions {
  /** 模型坐标的长度单位；不是长度的设计器不给，徽标直接显示模型数值（给了 convert 时显示它换出的值）。 */
  readonly unit?: LengthUnit
  /** 显示单位，缺省同 unit。 */
  readonly displayUnit?: LengthUnit
  /**
   * 逐轴的换算：给了时数值只按它在模型与显示之间换算，unit、displayUnit 只用来取缺省的单位文字；
   * 步进、取整与下限都在显示值上算，交出的矩形按 toModel 换回。不给时按 unit、displayUnit 换算。
   */
  readonly convert?: DesignerMeasureConvert
  /** 单位文字：缺省取显示单位的符号；没有 unit 时由设计器按自己的语言给（换了语言重交 measureOptions），不给就不写单位。 */
  readonly unitLabel?: string
  /** 显示的小数位，缺省 1。 */
  readonly fractionDigits?: number
  /** 加减钮与方向键的一步（显示单位），缺省 1。 */
  readonly step?: number
  /** Shift 加方向键与 PageUp / PageDown 的一步（显示单位），缺省 10。 */
  readonly largeStep?: number
}

/** measure-change 的内容：rect 是改后的模型矩形，左上角不动；source 为 step 是加减钮或方向键，input 是输入后确认。 */
export interface DesignerMeasureChangeDetail {
  readonly id: string
  readonly rect: Rect
  readonly axis: 'width' | 'height'
  readonly source: 'step' | 'input'
}

/** 变换覆盖层派发的事件。 */
export interface DesignerTransformEventMap {
  'transform': CustomEvent<{
    phase: DesignerGesturePhase
    kind: DesignerTransformKind
    rects: ReadonlyMap<string, Rect>
    guides: readonly SnapGuide[]
    copy?: boolean
  }>
  'marquee': CustomEvent<{ phase: DesignerGesturePhase, rect: Rect, mode: MarqueeMode, additive: boolean }>
  'pan-request': CustomEvent<PanRequestDetail>
  'measure-change': CustomEvent<DesignerMeasureChangeDetail>
}

const ALL_HANDLES: readonly ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
/** 各控制柄朝外的方向角（度），n 为 0、顺时针。 */
const HANDLE_ANGLES: Readonly<Record<ResizeHandle, number>> = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 }
/** 旋转柄离上边的屏幕距离。 */
const ROTATE_OFFSET = 24
/** 吸附的屏幕距离。 */
const SNAP_DISTANCE = 6
/** 上下文工具条离选中框与覆盖层边缘、尺寸徽标离覆盖层边缘的屏幕距离。 */
const TOOLBAR_GAP = 8
/** 贯穿虚线的坐标要的屏幕宽与高：线离覆盖层左缘、上缘不到这么远时，坐标换到线的另一侧。 */
const EDGE_LABEL_ROOM: Size = { width: 64, height: 24 }
/** 工具条里先取 roving 的当前条目，再取第一个能聚焦的。 */
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 }
const STRING_CONVERTER = { fromAttribute: (value: string | null) => value ?? undefined }
const TAG = 'xh-designer-transform'
const DEFAULT_TRANSLATIONS: DesignerTransformTranslations = {
  measure: 'Size',
  width: 'Width',
  height: 'Height',
  measureText: (width, height, unit) => (unit === '' ? `${width} × ${height}` : `${width} × ${height} ${unit}`),
}
const AXES = ['width', 'height'] as const
/** 能改宽、能改高的控制柄方向。 */
const AXIS_HANDLES: Readonly<Record<MeasureAxis, readonly ResizeHandle[]>> = {
  width: ['e', 'w', 'ne', 'nw', 'se', 'sw'],
  height: ['n', 's', 'ne', 'nw', 'se', 'sw'],
}

type MeasureAxis = (typeof AXES)[number]

/** 徽标里的数字框：库内 xh-number-field。 */
type MeasureBox = HTMLElement & {
  value?: string
  min?: number
  step?: number
  largeStep?: number
  readOnly?: boolean
  format?: (value: number) => string
  parse?: (text: string) => number
}

interface MeasureFields {
  readonly width: MeasureBox
  readonly height: MeasureBox
  readonly separator: HTMLElement
  readonly unit: HTMLElement
}

/** 徽标正在编辑的那一项。 */
interface Measured {
  readonly item: DesignerTransformItem
  readonly rect: Rect
  readonly editable: Readonly<Record<MeasureAxis, boolean>>
}

interface Gesture {
  readonly kind: DesignerTransformKind | 'marquee'
  readonly session: PointerSession
  readonly pointerId: number
  readonly startClient: Point
  /** 起点的世界坐标，按开始时的视口算。 */
  readonly startWorld: Point
  readonly startRects: ReadonlyMap<string, Rect>
  readonly snap: SnapOptions | undefined
  readonly handle?: ResizeHandle | 'rotate'
  readonly additive?: boolean
  readonly forceCopy?: boolean
  active: boolean
  client: Point
  shift: boolean
  alt: boolean
  rects: ReadonlyMap<string, Rect>
  guides: readonly SnapGuide[]
  marquee?: Rect
  frame: number
  /** 覆盖层在视口里的位置：开始时量一次，手势中沿用；滚动或覆盖层改了大小时作废，下次用到再量。 */
  box: DOMRect | undefined
}

/** 出控制柄的框与可用的方向。 */
interface HandleTarget {
  readonly rect: Rect
  readonly allowed: ReadonlySet<ResizeHandle | 'rotate'>
}

/** 贯穿画布的虚线：四条线与左、上两条的坐标。 */
interface EdgeLines {
  readonly container: HTMLElement
  readonly left: HTMLElement
  readonly right: HTMLElement
  readonly top: HTMLElement
  readonly bottom: HTMLElement
  readonly labelX: HTMLElement
  readonly labelY: HTMLElement
}

interface Parts {
  readonly edgeLines: EdgeLines
  readonly hover: HTMLElement
  readonly frames: HTMLElement
  readonly bounds: HTMLElement
  readonly guides: HTMLElement
  readonly marquee: HTMLElement
  readonly handles: ReadonlyMap<ResizeHandle | 'rotate', HTMLElement>
  readonly measure: HTMLElement
  readonly toolbar: HTMLElement
}

export class XhDesignerTransformElement extends XhReactiveElement {
  static override properties = {
    viewport: { attribute: false },
    items: { attribute: false },
    hover: { attribute: false },
    getSnap: { attribute: false },
    measure: { converter: STRING_CONVERTER },
    measureOptions: { attribute: false },
    edgeLines: { converter: STRING_CONVERTER, attribute: 'edge-lines' },
    rotateStep: { type: Number, attribute: 'rotate-step' },
    readonly: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  /** 徽标里的数字框。 */
  static defineDependencies(): void {
    defineTransformElements()
  }

  /** 画布的视口。 */
  declare viewport: Viewport | undefined
  /** 当前选中项。 */
  declare items: readonly DesignerTransformItem[] | undefined
  /** 悬停框，世界坐标。 */
  declare hover: Rect | undefined
  /** 每次手势开始时取一次吸附选项；返回 undefined 不吸附。 */
  declare getSnap: ((kind: 'move' | 'resize') => DesignerSnapOptions | undefined) | undefined
  /** 尺寸徽标何时显示，缺省 gesture。同名 attribute。 */
  declare measure: DesignerMeasureMode | undefined
  /** 尺寸徽标的单位、精度与步长；不给不显示徽标。 */
  declare measureOptions: DesignerMeasureOptions | undefined
  /** 沿选中框四边画贯穿画布的虚线，缺省 none；给了 measureOptions（且没给 convert）时左、上两条带坐标。同名 attribute 为 edge-lines。 */
  declare edgeLines: DesignerEdgeLineMode | undefined
  /** 按住 Shift 旋转时吸附的角度，缺省 15。 */
  declare rotateStep: number | undefined
  /** 只读：不画控制柄，startMove 不起作用，徽标只显示不能改；框选照常。 */
  declare readonly?: boolean
  /** 覆盖 xh-designer-transform 桶里的文案。 */
  declare translations: Partial<DesignerTransformTranslations> | undefined

  readonly #config = new XhConfigController(this)
  #parts: Parts | undefined
  #gesture: Gesture | undefined
  #childObserver: MutationObserver | undefined
  /** 覆盖层、工具条与徽标的尺寸一变就记下并重排：画布改了大小、工具条收进「更多」后变窄、徽标换了内容。 */
  #resizeObserver: ResizeObserver | undefined
  /** ResizeObserver 记下的覆盖层的尺寸；还没记下时为 undefined。 */
  #overlaySize: Size | undefined
  /** ResizeObserver 记下的工具条与徽标的尺寸；收起时（量出 0）留着上次的，还没记下时没有。 */
  readonly #sizes = new WeakMap<Element, Size>()
  /** focusToolbar、focusMeasure 之前焦点所在的元素，Esc 时还回去。 */
  #returnFocus: HTMLElement | undefined
  #measureFields: MeasureFields | undefined
  #measured: Measured | undefined
  /** 正在输入、还没确认的那一边与框里的文字。 */
  #typed: { readonly axis: MeasureAxis, readonly text: string } | undefined

  constructor() {
    super()
    this.measure = 'gesture'
    this.edgeLines = 'none'
    this.readonly = false
  }

  /** 接入文档：观察子节点（工具条内容后放进来时要重排）与自身、工具条、徽标的尺寸。 */
  override connectedCallback(): void {
    super.connectedCallback()
    // 后来放进来的工具条内容要挪进工具条部件
    this.#childObserver ??= new MutationObserver(() => this.requestUpdate())
    this.#childObserver.observe(this, { childList: true })
    // 环境有 ResizeObserver 才观察尺寸
    if (typeof ResizeObserver !== 'undefined') {
      this.#resizeObserver ??= new ResizeObserver(this.#onResize)
      this.#resizeObserver.observe(this)
      // 结构已建好：也观察工具条与徽标
      if (this.#parts) {
        this.#resizeObserver.observe(this.#parts.toolbar)
        this.#resizeObserver.observe(this.#parts.measure)
      }
    }
  }

  /** 断开：停止观察，丢掉记下的覆盖层尺寸，取消进行中的手势。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#childObserver?.disconnect()
    this.#resizeObserver?.disconnect()
    this.#overlaySize = undefined
    this.cancel()
  }

  /** 记下观察到的尺寸再重排：摆放工具条与徽标时用记下的，不在写完位置后当场量。 */
  readonly #onResize = (entries: readonly ResizeObserverEntry[]): void => {
    // 覆盖层自己：记下新尺寸；尺寸变了，手势里量过的位置就不可信
    for (const entry of entries) {
      if (entry.target === this) {
        const { width, height } = entry.contentRect
        const resized = this.#overlaySize !== undefined && (this.#overlaySize.width !== width || this.#overlaySize.height !== height)
        this.#overlaySize = { width, height }
        // 覆盖层尺寸变了：手势里量过的位置作废
        if (resized && this.#gesture)
          this.#gesture.box = undefined
        continue
      }
      const box = entry.borderBoxSize?.[0]
      // 工具条与徽标：记下边框尺寸（不可见时为 0，不记）
      if (box && (box.inlineSize > 0 || box.blockSize > 0))
        this.#sizes.set(entry.target, { width: box.inlineSize, height: box.blockSize })
    }
    this.requestUpdate()
  }

  /** 覆盖层的宽：取记下的，还没记下时当场量。 */
  #overlayWidth(): number {
    return this.#overlaySize?.width ?? this.clientWidth
  }

  /** 工具条或徽标的尺寸：取记下的，还没记下（头一回显示）时当场量。重新显示时先按上次的摆，变了由观察器重排。 */
  #sizeOf(element: HTMLElement): Size {
    const known = this.#sizes.get(element)
    // 已记下尺寸：直接用
    if (known)
      return known
    const box = element.getBoundingClientRect()
    return { width: box.width, height: box.height }
  }

  /**
   * 把焦点交给上下文工具条，各款在画布的 Alt+F10 里调用：先交给工具条里 roving 的当前条目，没有就交给第一个能聚焦的。
   * 工具条没显示或里面没有能聚焦的时什么都不做。返回是否交了。在工具条里按 Esc，焦点回到交之前的位置。
   */
  focusToolbar(): boolean {
    const toolbar = this.#parts?.toolbar
    // 工具条没显示：不交焦点
    if (!toolbar || toolbar.hidden)
      return false
    const target = toolbar.querySelector<HTMLElement>('[tabindex="0"]') ?? toolbar.querySelector<HTMLElement>(FOCUSABLE)
    // 里面没有可聚焦的
    if (!target)
      return false
    const active = this.ownerDocument.activeElement
    this.#returnFocus = active instanceof HTMLElement && !toolbar.contains(active) ? active : undefined
    target.focus()
    return true
  }

  /**
   * 把焦点交给尺寸徽标里第一个能改的数字框，与 focusToolbar 对称；徽标没显示数字框时什么都不做。
   * 返回是否交了。在徽标里按 Esc，焦点回到交之前的位置。
   */
  focusMeasure(): boolean {
    const measure = this.#parts?.measure
    const fields = this.#measureFields
    // 徽标没显示、数字框没建好或已不在徽标里：不交焦点
    if (!measure || measure.hidden || !fields || fields.width.parentElement !== measure)
      return false
    const target = AXES.map(axis => fields[axis]).find(field => field.readOnly !== true)?.querySelector('input')
    // 没有能改的数字框
    if (!target)
      return false
    const active = this.ownerDocument.activeElement
    this.#returnFocus = active instanceof HTMLElement && !measure.contains(active) ? active : undefined
    target.focus()
    return true
  }

  /** 设计器在选中项上按下后调用：越过激活距离开始移动全部选中项；按住 Alt 或 copy 为真时事件带 copy。 */
  startMove(event: PointerEvent, options: { readonly copy?: boolean } = {}): void {
    // 只读或没有选中项：不开始
    if (this.readonly || (this.items ?? []).length === 0)
      return
    this.#begin('move', event, { forceCopy: options.copy === true, snap: this.#snapOptions('move') })
  }

  /** 设计器在空白处按下后调用：越过激活距离开始框选；additive 原样带在 marquee 事件里。 */
  startMarquee(event: PointerEvent, options: { readonly additive?: boolean } = {}): void {
    this.#begin('marquee', event, { additive: options.additive === true })
  }

  /** 取消进行中的手势，派发 cancel。 */
  cancel(): void {
    const gesture = this.#gesture
    // 没有进行中的手势
    if (!gesture)
      return
    this.#end(gesture)
    // 手势还没激活（只按下没拖动）：只结束，不派发
    if (!gesture.active)
      return
    // 框选派发 marquee cancel，其余派发 transform cancel（带开始时的原矩形）
    if (gesture.kind === 'marquee')
      this.#emitMarquee(gesture, 'cancel')
    else
      this.#emitTransform(gesture, 'cancel', gesture.startRects, [])
    this.requestUpdate()
  }

  /** 渲染：校验 rotateStep，标出手势种类，再按选中项与手势中的矩形摆放贯穿虚线、悬停框、边框、包围框、辅助线、选框、控制柄、徽标与工具条。 */
  protected override update(changed: PropertyValues): void {
    const step = this.rotateStep
    // rotateStep 要是有限的正数，否则抛错
    if (changed.has('rotateStep') && step !== undefined && !(Number.isFinite(step) && step > 0))
      throw new RangeError(`[xh] xh-designer-transform 的 rotateStep 要是有限的正数，收到 ${step}`)
    super.update(changed)
    const parts = this.#ensureParts()
    const viewport = this.viewport ?? DEFAULT_VIEWPORT
    const gesture = this.#gesture?.active ? this.#gesture : undefined
    // 手势已激活：dataset.gesture 标出种类供样式用，否则去掉
    if (gesture)
      this.dataset.gesture = gesture.kind
    else
      delete this.dataset.gesture

    const items = this.items ?? []
    const rects = gesture && gesture.kind !== 'marquee' ? items.map(item => gesture.rects.get(item.id) ?? item.rect) : items.map(item => item.rect)
    this.#placeEdgeLines(parts.edgeLines, rects, gesture, viewport)
    this.#placeBox(parts.hover, gesture ? undefined : this.hover, viewport)
    this.#placeFrames(parts.frames, rects, viewport)
    this.#placeBox(parts.bounds, rects.length > 1 ? unionRects(rects.map(rotatedBounds)) : undefined, viewport)
    this.#placeGuides(parts.guides, gesture?.guides ?? [], viewport)
    this.#placeBox(parts.marquee, gesture?.marquee, viewport)
    const target = this.readonly ? undefined : handleTargetOf(items, rects)
    this.#placeHandles(parts.handles, target, viewport, gesture)
    const measureBottom = this.#placeMeasure(parts.measure, items, rects, gesture, viewport)
    this.#adoptToolbar(parts.toolbar)
    const toolbarFor = gesture || this.readonly || rects.length === 0 ? undefined : unionRects(rects.map(rotatedBounds))
    this.#placeToolbar(parts.toolbar, toolbarFor, viewport, target?.allowed.has('rotate') === true, measureBottom)
  }

  /** 内部结构已建好且还挂在本元素下就复用，否则建出贯穿虚线、悬停框、边框、包围框、辅助线、选框、八个缩放柄与旋转柄、工具条与徽标。 */
  #ensureParts(): Parts {
    if (this.#parts?.frames.parentElement === this)
      return this.#parts
    const doc = this.ownerDocument
    const edgeLines = createEdgeLines(doc)
    const hover = createGeneratedElement(doc, 'div', { 'data-part': 'hover', 'hidden': true })
    const frames = createGeneratedElement(doc, 'div', { 'data-part': 'frames' })
    const bounds = createGeneratedElement(doc, 'div', { 'data-part': 'bounds', 'hidden': true })
    const guides = createGeneratedElement(doc, 'div', { 'data-part': 'guides' })
    const marquee = createGeneratedElement(doc, 'div', { 'data-part': 'marquee', 'hidden': true })
    const handles = new Map<ResizeHandle | 'rotate', HTMLElement>()
    // 缩放柄与旋转柄各建一个节点，按下即开始缩放或旋转
    for (const handle of [...ALL_HANDLES, 'rotate'] as const) {
      const element = createGeneratedElement(doc, 'div', { 'data-part': 'handle', 'data-handle': handle, 'hidden': true })
      element.addEventListener('pointerdown', this.#onHandleDown)
      handles.set(handle, element)
    }
    const measure = createGeneratedElement(doc, 'div', { 'data-part': 'measure', 'hidden': true })
    measure.addEventListener('keydown', this.#onMeasureLargeStep, true)
    measure.addEventListener('keydown', this.#onMeasureKey)
    measure.addEventListener('pointerdown', this.#onMeasurePointer)
    // 这些都是装饰，对辅助技术隐藏；徽标出现数字框时再放开
    for (const decorative of [edgeLines.container, hover, frames, bounds, guides, marquee, ...handles.values(), measure])
      decorative.setAttribute('aria-hidden', 'true')
    const toolbar = createGeneratedElement(doc, 'div', { 'data-part': 'toolbar', 'hidden': true })
    toolbar.addEventListener('keydown', this.#onToolbarKey)
    this.#adoptToolbar(toolbar)
    this.replaceChildren(edgeLines.container, hover, frames, bounds, guides, marquee, ...handles.values(), toolbar, measure)
    this.#resizeObserver?.observe(toolbar)
    this.#resizeObserver?.observe(measure)
    this.#parts = { edgeLines, hover, frames, bounds, guides, marquee, handles, measure, toolbar }
    return this.#parts
  }

  /** 把写 slot="toolbar" 的子节点挪进工具条部件。 */
  #adoptToolbar(toolbar: HTMLElement): void {
    for (const child of Array.from(this.children)) {
      if (child.getAttribute('slot') === 'toolbar')
        toolbar.append(child)
    }
  }

  /**
   * 上下文工具条：在选中框（整体包围框）上方居中，有旋转柄时让开它；上方放不下时翻到下方，徽标显示着就排在徽标下面；
   * 最宽到覆盖层的宽减去两侧间距，左右夹在覆盖层里。没有选中、只读、手势中或没有内容时收起。落在哪一侧写在 data-placement 上。
   */
  #placeToolbar(element: HTMLElement, bounds: Rect | undefined, viewport: Viewport, rotate: boolean, measureBottom: number | undefined): void {
    const shown = bounds !== undefined && element.childElementCount > 0
    setHidden(element, !shown)
    // 没有选中、只读、手势中或没有内容：收起
    if (!shown) {
      delete element.dataset.placement
      return
    }
    const start = worldToScreen(viewport, { x: bounds.x, y: bounds.y })
    const end = worldToScreen(viewport, { x: bounds.x + bounds.width, y: bounds.y + bounds.height })
    element.style.maxInlineSize = this.#maxInline()
    const box = this.#sizeOf(element)
    const above = start.y - (rotate ? ROTATE_OFFSET : 0) - TOOLBAR_GAP - box.height
    const placement = above >= TOOLBAR_GAP ? 'top' : 'bottom'
    const below = measureBottom === undefined ? end.y : Math.max(end.y, measureBottom)
    const y = placement === 'top' ? above : below + TOOLBAR_GAP
    const x = this.#clampInline((start.x + end.x - box.width) / 2, box.width)
    element.dataset.placement = placement
    element.style.transform = `translate(${x}px, ${y}px)`
  }

  /** 工具条与徽标的最大宽：覆盖层的宽减去两侧间距；覆盖层没有排版（宽为 0）时不限。 */
  #maxInline(): string {
    const width = this.#overlayWidth()
    return width > 0 ? `${Math.max(0, width - 2 * TOOLBAR_GAP)}px` : ''
  }

  /** 宽 width 的一块从 left 起放：左右夹进覆盖层、两侧留出间距，比覆盖层还宽时贴左边的间距；覆盖层没有排版时原样返回。 */
  #clampInline(left: number, width: number): number {
    const overlay = this.#overlayWidth()
    // 覆盖层还没有排版：不夹
    if (overlay === 0)
      return left
    return Math.min(Math.max(left, TOOLBAR_GAP), Math.max(TOOLBAR_GAP, overlay - width - TOOLBAR_GAP))
  }

  /** 工具条里按 Esc：焦点回到 focusToolbar 之前的位置。 */
  readonly #onToolbarKey = (event: KeyboardEvent): void => {
    // 不是 Esc，或没有可回的位置：不处理
    if (event.key !== 'Escape' || !this.#returnFocus?.isConnected)
      return
    event.preventDefault()
    event.stopPropagation()
    const back = this.#returnFocus
    this.#returnFocus = undefined
    back.focus()
  }

  /** 按世界矩形（可带旋转）摆放一块：尺寸按 zoom 换成屏幕像素，绕中心旋转。 */
  #placeBox(element: HTMLElement, rect: Rect | undefined, viewport: Viewport): void {
    setHidden(element, rect === undefined)
    // 没有矩形：已隐藏，不摆放
    if (!rect)
      return
    const width = rect.width * viewport.zoom
    const height = rect.height * viewport.zoom
    const center = worldToScreen(viewport, rectCenter(rect))
    element.style.inlineSize = `${width}px`
    element.style.blockSize = `${height}px`
    element.style.transform = `translate(${center.x - width / 2}px, ${center.y - height / 2}px) rotate(${rect.rotation ?? 0}deg)`
  }

  /** 每个选中项一个边框：多退少补，再逐个摆放。 */
  #placeFrames(container: HTMLElement, rects: readonly Rect[], viewport: Viewport): void {
    // 边框节点池：多余的摘掉，不够的补上
    while (container.children.length > rects.length)
      container.lastElementChild!.remove()
    while (container.children.length < rects.length)
      container.append(createGeneratedElement(this.ownerDocument, 'div', { 'data-part': 'frame' }))
    rects.forEach((rect, index) => this.#placeBox(container.children[index] as HTMLElement, rect, viewport))
  }

  /**
   * 贯穿画布的虚线：落在选中框（多选为整体包围框，旋转的按旋转后的包围）的左、右、上、下四边，长度由样式铺满覆盖层。
   * edgeLines 为 none、没有选中、框选中，或 gesture 档下没在变换时收起。
   */
  #placeEdgeLines(lines: EdgeLines, rects: readonly Rect[], gesture: Gesture | undefined, viewport: Viewport): void {
    const mode = this.edgeLines ?? 'none'
    const transforming = gesture !== undefined && gesture.kind !== 'marquee'
    const shown = rects.length > 0 && (mode === 'selection' ? gesture?.kind !== 'marquee' : mode === 'gesture' && transforming)
    setHidden(lines.container, !shown)
    // 不画：位置不用算
    if (!shown)
      return
    const bounds = unionRects(rects.map(rotatedBounds))!
    const start = worldToScreen(viewport, { x: bounds.x, y: bounds.y })
    const end = worldToScreen(viewport, { x: bounds.x + bounds.width, y: bounds.y + bounds.height })
    lines.left.style.transform = `translateX(${start.x}px)`
    lines.right.style.transform = `translateX(${end.x}px)`
    lines.top.style.transform = `translateY(${start.y}px)`
    lines.bottom.style.transform = `translateY(${end.y}px)`
    // 坐标按徽标的单位与精度写；按格计（给了 convert）的只会换算长度，坐标不写
    const labelled = this.measureOptions !== undefined && this.measureOptions.convert === undefined
    setHidden(lines.labelX, !labelled)
    setHidden(lines.labelY, !labelled)
    // 没有单位可写：只画线
    if (!labelled)
      return
    setText(lines.labelX, this.#formatSide(bounds.x, 'width'))
    setText(lines.labelY, this.#formatSide(bounds.y, 'height'))
    // 竖线的坐标贴在顶端、写在线外侧，离左缘太近时换到右边；横线的坐标贴在左缘、写在线上方，离上缘太近时换到下方
    lines.labelX.style.transform = `translateX(${start.x}px)${start.x < EDGE_LABEL_ROOM.width ? '' : ' translateX(-100%)'}`
    lines.labelY.style.transform = `translateY(${start.y}px)${start.y < EDGE_LABEL_ROOM.height ? '' : ' translateY(-100%)'}`
  }

  /** 吸附辅助线：多退少补；x 轴的是竖线、y 轴的是横线，长度由 from 到 to。 */
  #placeGuides(container: HTMLElement, guides: readonly SnapGuide[], viewport: Viewport): void {
    // 辅助线节点池：多余的摘掉，不够的补上
    while (container.children.length > guides.length)
      container.lastElementChild!.remove()
    while (container.children.length < guides.length)
      container.append(createGeneratedElement(this.ownerDocument, 'div', { 'data-part': 'guide' }))
    guides.forEach((guide, index) => {
      const element = container.children[index] as HTMLElement
      element.dataset.axis = guide.axis
      const start = worldToScreen(viewport, guide.axis === 'x' ? { x: guide.position, y: guide.from } : { x: guide.from, y: guide.position })
      const length = (guide.to - guide.from) * viewport.zoom
      element.style.inlineSize = guide.axis === 'x' ? '' : `${length}px`
      element.style.blockSize = guide.axis === 'x' ? `${length}px` : ''
      element.style.transform = `translate(${start.x}px, ${start.y}px)`
    })
  }

  /** 摆放控制柄：目标能做的才显示；手势中只留正在拖的那一个（移动手势时全部保留）；缩放柄的光标随朝向设。 */
  #placeHandles(handles: ReadonlyMap<ResizeHandle | 'rotate', HTMLElement>, target: HandleTarget | undefined, viewport: Viewport, gesture: Gesture | undefined): void {
    const points = target ? handlePoints(target.rect, ROTATE_OFFSET / viewport.zoom) : undefined
    const rotation = target?.rect.rotation ?? 0
    for (const [handle, element] of handles) {
      const shown = points !== undefined && target!.allowed.has(handle) && (!gesture || gesture.handle === handle || gesture.kind === 'move')
      setHidden(element, !shown)
      // 不显示：跳过
      if (!shown)
        continue
      const at = worldToScreen(viewport, points[handle])
      element.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) rotate(${rotation}deg)`
      // 旋转柄没有缩放光标
      if (handle !== 'rotate')
        element.dataset.cursor = cursorOf(HANDLE_ANGLES[handle] + rotation)
    }
  }

  /**
   * 尺寸徽标：在选中框（整体包围框）底边下方居中，左右夹在覆盖层里。拖动、缩放中只读显示实时尺寸；measure 为 selection 时空闲也显示，
   * 单选、可编辑、能缩放时是宽高两个数字框，否则只读显示（多选写整体包围框的尺寸，单选写元素自己的宽高）。
   * 返回徽标下沿在覆盖层里的纵坐标，没显示时为 undefined。
   */
  #placeMeasure(element: HTMLElement, items: readonly DesignerTransformItem[], rects: readonly Rect[], gesture: Gesture | undefined, viewport: Viewport): number | undefined {
    const options = this.measureOptions
    const moving = gesture !== undefined && gesture.kind !== 'marquee'
    const shown = options !== undefined && rects.length > 0 && (moving || (gesture === undefined && this.measure === 'selection'))
    setHidden(element, !shown)
    // 不显示：清掉记下的当前项
    if (!shown) {
      this.#measured = undefined
      return undefined
    }
    const t = this.#translations()
    const bounds = unionRects(rects.map(rotatedBounds))!
    const editable = moving || this.readonly || rects.length !== 1 ? undefined : editableAxes(items[0]!)
    // 选中项换了：丢掉没提交的输入
    if (this.#typed && this.#measured?.item.id !== items[0]?.id)
      this.#typed = undefined
    // 不可编辑（多选、手势中、只读、元素不可缩放）：只读显示文字
    if (editable === undefined) {
      this.#measured = undefined
      const size = rects.length === 1 ? rects[0]! : bounds
      this.#showMeasureText(element, t.measureText(this.#formatSide(size.width, 'width'), this.#formatSide(size.height, 'height'), this.#unitLabel()))
    }
    else {
      this.#measured = { item: items[0]!, rect: rects[0]!, editable }
      this.#showMeasureFields(element, t)
    }
    const at = worldToScreen(viewport, { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height })
    element.style.maxInlineSize = this.#maxInline()
    const size = this.#sizeOf(element)
    element.style.transform = `translate(${this.#clampInline(at.x - size.width / 2, size.width)}px, ${at.y}px)`
    return at.y + size.height
  }

  /** 当前语言的文案。 */
  #translations(): DesignerTransformTranslations {
    return this.#config.translations<DesignerTransformTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
  }

  /** 只读显示：一句文字，对读屏隐藏，不接指针。 */
  #showMeasureText(element: HTMLElement, text: string): void {
    setText(element, text)
    element.setAttribute('aria-hidden', 'true')
    element.removeAttribute('role')
    element.removeAttribute('aria-label')
    delete element.dataset.editable
  }

  /** 编辑：宽、乘号、高、单位；数字框跟着当前项刷新，正在输入的那一边不动。 */
  #showMeasureFields(element: HTMLElement, t: DesignerTransformTranslations): void {
    const measured = this.#measured!
    const fields = this.#measureFields ?? this.#createMeasureFields()
    // 数字框还没放进徽标（刚从只读文字切过来）：换进去
    if (fields.width.parentElement !== element)
      element.replaceChildren(fields.width, fields.separator, fields.height, fields.unit)
    element.removeAttribute('aria-hidden')
    element.setAttribute('role', 'group')
    element.setAttribute('aria-label', t.measure)
    element.dataset.editable = ''
    const options = this.measureOptions!
    // 刷新每个数字框：名字、最小值、步进、只读与显示格式；正在输入的那一边不覆盖文字
    for (const axis of AXES) {
      const field = fields[axis]
      field.setAttribute('aria-label', axis === 'width' ? t.width : t.height)
      field.min = this.#toDisplay(measured.item.minSize?.[axis] ?? 0, axis)
      field.step = options.step ?? 1
      field.largeStep = options.largeStep ?? 10
      field.readOnly = !measured.editable[axis]
      field.format = this.#formatDisplay
      field.parse = this.#parseDisplay
      // 这一边正在输入：不覆盖
      if (this.#typed?.axis !== axis)
        field.value = this.#formatSide(measured.rect[axis], axis)
    }
    const unit = this.#unitLabel()
    setText(fields.unit, unit)
    fields.unit.hidden = unit === ''
  }

  /** 建宽、高两个数字框与乘号、单位，只建一次。 */
  #createMeasureFields(): MeasureFields {
    const doc = this.ownerDocument
    // 建一个轴的数字框：接输入、变值与失焦
    const field = (axis: MeasureAxis): MeasureBox => {
      const input = createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' })
      const box: MeasureBox = createAuthoredElement(doc, 'xh-number-field', { 'data-part': 'measure-field', 'data-axis': axis, 'size': 'sm' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [
            createAuthoredElement(doc, 'button', { 'data-xh-part': 'decrement-trigger', 'type': 'button' }),
            input,
            createAuthoredElement(doc, 'button', { 'data-xh-part': 'increment-trigger', 'type': 'button' }),
          ]),
        ]),
      ])
      // 先于数字框自己的处理记下输入：随后的 value-change 与它一致就是输入，不一致就是步进
      box.addEventListener('input', (event) => {
        // 只记数字框自己输入框里的输入
        if (event.target === input)
          this.#typed = { axis, text: input.value }
      }, true)
      box.addEventListener('value-change', event => this.#onMeasureValue(axis, event as CustomEvent<{ value: string, valueAsNumber: number }>))
      box.addEventListener('focusout', (event) => {
        // 焦点移到框外（不是在框内换位）才确认输入
        if (!box.contains(event.relatedTarget as Node | null))
          this.#commitTyped(axis)
      })
      return box
    }
    const fields: MeasureFields = {
      width: field('width'),
      height: field('height'),
      separator: createGeneratedElement(doc, 'span', { 'data-part': 'measure-separator', 'aria-hidden': 'true' }, ['×']),
      unit: createGeneratedElement(doc, 'span', { 'data-part': 'measure-unit' }),
    }
    this.#measureFields = fields
    return fields
  }

  /** 徽标显示的单位文字：给了 unitLabel 用它，否则按显示单位取符号，都没有为空。 */
  #unitLabel(): string {
    const options = this.measureOptions
    if (options?.unitLabel !== undefined)
      return options.unitLabel
    return options?.unit === undefined ? '' : LENGTH_UNIT_SYMBOLS[options.displayUnit ?? options.unit]
  }

  /** 一边的模型长度换成显示值：给了 convert 按它逐轴换，否则按 unit、displayUnit 换。 */
  #toDisplay(value: number, axis: MeasureAxis): number {
    const { unit, displayUnit, convert } = this.measureOptions ?? {}
    // 给了 convert 就按它换
    if (convert)
      return convert.toDisplay(value, axis)
    return unit === undefined ? value : convertLength(value, unit, displayUnit ?? unit)
  }

  /** 一边的显示值换回模型长度。 */
  #toModel(value: number, axis: MeasureAxis): number {
    const { unit, displayUnit, convert } = this.measureOptions ?? {}
    // 给了 convert 就按它换
    if (convert)
      return convert.toModel(value, axis)
    return unit === undefined ? value : convertLength(value, displayUnit ?? unit, unit)
  }

  /** 显示精度（小数位），缺省 1 位。 */
  #fractionDigits(): number {
    return this.measureOptions?.fractionDigits ?? 1
  }

  /** 一边的模型长度写成显示文字。 */
  #formatSide(value: number, axis: MeasureAxis): string {
    return this.#formatDisplay(this.#toDisplay(value, axis))
  }

  readonly #formatDisplay = (value: number): string => formatLength(value, { fractionDigits: this.#fractionDigits(), locale: this.#config.locale })

  /** 显示文字读回数：认这个 locale 的小数点，读不出时为 NaN。 */
  readonly #parseDisplay = (text: string): number => {
    const decimal = new Intl.NumberFormat(this.#config.locale).formatToParts(1.5).find(part => part.type === 'decimal')?.value ?? '.'
    const normalized = text.trim().replace(decimal, '.')
    return normalized === '' ? Number.NaN : Number(normalized)
  }

  /** 数字框的值变了：与刚输入的文字一致是输入途中，等确认；否则是加减钮或方向键，马上提交。 */
  #onMeasureValue(axis: MeasureAxis, event: CustomEvent<{ value: string, valueAsNumber: number }>): void {
    event.stopPropagation()
    const { value, valueAsNumber } = event.detail
    this.#measureFields![axis].value = value
    // 与刚输入的文字一致：还在输入途中，等失焦或回车确认
    if (this.#typed?.axis === axis && this.#typed.text === value)
      return
    this.#typed = undefined
    this.#commitMeasure(axis, valueAsNumber, 'step')
  }

  /** 确认输入：读不成数时框里回到当前值。 */
  #commitTyped(axis: MeasureAxis): void {
    const typed = this.#typed
    // 没有这一边的输入：不处理
    if (typed?.axis !== axis)
      return
    this.#typed = undefined
    const value = this.#parseDisplay(typed.text)
    // 读成数就提交，读不成就把框里放回当前值
    if (Number.isFinite(value))
      this.#commitMeasure(axis, value, 'input')
    else
      this.#restoreMeasure(axis)
  }

  /** 把这一边的数字框放回当前尺寸。 */
  #restoreMeasure(axis: MeasureAxis): void {
    const measured = this.#measured
    const field = this.#measureFields?.[axis]
    if (measured && field)
      field.value = this.#formatSide(measured.rect[axis], axis)
  }

  /** 按显示单位的新值改这一边：按精度取整、不小于 minSize，换回模型单位；keepAspect 时另一边按比例跟着变。值没变不派发。 */
  #commitMeasure(axis: MeasureAxis, display: number, source: DesignerMeasureChangeDetail['source']): void {
    const measured = this.#measured
    // 没有当前项、这一边不可改或不是数：忽略
    if (!measured || !measured.editable[axis] || !Number.isFinite(display))
      return
    const rounded = stepLength(display, 0, { min: this.#toDisplay(measured.item.minSize?.[axis] ?? 0, axis), fractionDigits: this.#fractionDigits() })
    const current = measured.rect[axis]
    // 取整后与现在显示的一样：不派发，框里放回当前值
    if (this.#formatDisplay(rounded) === this.#formatSide(current, axis)) {
      this.#restoreMeasure(axis)
      return
    }
    const value = this.#toModel(rounded, axis)
    const other = axis === 'width' ? 'height' : 'width'
    const rect: Rect = { ...measured.rect, [axis]: value }
    const scaled: Rect = measured.item.keepAspect === true && current > 0 ? { ...rect, [other]: measured.rect[other] * value / current } : rect
    emitEvent(this, 'measure-change', { id: measured.item.id, rect: scaled, axis, source } satisfies DesignerMeasureChangeDetail)
  }

  /** 徽标里按住 Shift 加上下方向键：先于数字框自己的方向键，按 largeStep 步进。 */
  readonly #onMeasureLargeStep = (event: KeyboardEvent): void => {
    // 只接 Shift + 上 / 下
    if (!event.shiftKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown'))
      return
    const axis = this.#measureAxisOf(event.target)
    const measured = this.#measured
    // 焦点不在可改的数字框上：忽略
    if (!axis || !measured?.editable[axis])
      return
    event.preventDefault()
    event.stopPropagation()
    this.#typed = undefined
    const delta = (this.measureOptions?.largeStep ?? 10) * (event.key === 'ArrowUp' ? 1 : -1)
    this.#commitMeasure(axis, this.#toDisplay(measured.rect[axis], axis) + delta, 'step')
  }

  /** 徽标里的按键不交给画布：Enter 确认输入，Esc 放弃输入并把焦点还回去。 */
  readonly #onMeasureKey = (event: KeyboardEvent): void => {
    event.stopPropagation()
    const axis = this.#measureAxisOf(event.target)
    // Enter：确认这一边的输入
    if (event.key === 'Enter' && axis) {
      event.preventDefault()
      this.#commitTyped(axis)
      return
    }
    // 只处理 Esc
    if (event.key !== 'Escape')
      return
    event.preventDefault()
    // 放弃正在输入的内容，框里还原
    if (axis && this.#typed?.axis === axis) {
      this.#typed = undefined
      this.#restoreMeasure(axis)
    }
    const back = this.#returnFocus
    this.#returnFocus = undefined
    // 把焦点还回 focusMeasure 之前的位置
    if (back?.isConnected)
      back.focus()
  }

  /** 徽标上的按下不交给画布，免得设计器当成点在画布上。 */
  readonly #onMeasurePointer = (event: PointerEvent): void => {
    // 徽标有内容时才拦住，不让画布收到
    if (this.#measured !== undefined)
      event.stopPropagation()
  }

  /** 事件目标落在哪个数字框里：返回轴，不在任何数字框里为 undefined。 */
  #measureAxisOf(target: EventTarget | null): MeasureAxis | undefined {
    const field = target instanceof Element ? target.closest<HTMLElement>('[data-part="measure-field"]') : null
    const axis = field?.dataset.axis
    return axis === 'width' || axis === 'height' ? axis : undefined
  }

  /** 取吸附选项并补上缺省阈值（屏幕像素距离换成世界单位）；没有提供就不吸附。 */
  #snapOptions(kind: 'move' | 'resize'): SnapOptions | undefined {
    const options = this.getSnap?.(kind)
    if (!options)
      return undefined
    return { ...options, threshold: options.threshold ?? SNAP_DISTANCE / (this.viewport ?? DEFAULT_VIEWPORT).zoom }
  }

  /** 视口坐标换成覆盖层内的局部坐标。 */
  #local(client: Point): Point {
    const box = this.#box()
    return { x: client.x - box.left, y: client.y - box.top }
  }

  /** 覆盖层在视口里的位置：手势中沿用开始时量的，作废了再量；不在手势中时当场量。 */
  #box(): DOMRect {
    const gesture = this.#gesture
    // 不在手势中：当场量
    if (!gesture)
      return this.getBoundingClientRect()
    gesture.box ??= this.getBoundingClientRect()
    return gesture.box
  }

  /** 手势中页面或外层滚动了：覆盖层换了位置，下次用到时重新量。 */
  readonly #onScroll = (): void => {
    // 手势中：作废已量的位置，下次用到时重新量
    if (this.#gesture)
      this.#gesture.box = undefined
  }

  /** 视口坐标换成世界坐标。 */
  #world(client: Point): Point {
    return screenToWorld(this.viewport ?? DEFAULT_VIEWPORT, this.#local(client))
  }

  /** 开始一个手势：先取消旧的；建指针会话（移动与结束分别交给 #onMove、#onEnd）；记下起点与各选中项的原矩形；捕获阶段监听键盘（Esc 取消、Shift 与 Alt 即时生效）与滚动。 */
  #begin(kind: Gesture['kind'], event: PointerEvent, options: { snap?: SnapOptions, handle?: ResizeHandle | 'rotate', additive?: boolean, forceCopy?: boolean }): void {
    this.cancel()
    const doc = resolveSessionDoc(this)
    const client = { x: event.clientX, y: event.clientY }
    const startRects = new Map((this.items ?? []).map(item => [item.id, item.rect]))
    const box = this.getBoundingClientRect()
    const gesture: Gesture = {
      kind,
      session: createPointerSession({ doc, pointerId: event.pointerId, onMove: this.#onMove, onEnd: this.#onEnd }),
      pointerId: event.pointerId,
      startClient: client,
      startWorld: screenToWorld(this.viewport ?? DEFAULT_VIEWPORT, { x: client.x - box.left, y: client.y - box.top }),
      startRects,
      snap: options.snap,
      handle: options.handle,
      additive: options.additive,
      forceCopy: options.forceCopy,
      active: false,
      client,
      shift: event.shiftKey,
      alt: event.altKey,
      rects: startRects,
      guides: [],
      frame: 0,
      box,
    }
    this.#gesture = gesture
    doc?.addEventListener('keydown', this.#onKey, true)
    doc?.addEventListener('keyup', this.#onKey, true)
    doc?.addEventListener('scroll', this.#onScroll, { capture: true, passive: true })
  }

  /** 结束手势：释放指针会话，取消排队的边缘滚动，移除键盘与滚动监听，并清掉当前手势。 */
  #end(gesture: Gesture): void {
    gesture.session.dispose()
    const view = this.ownerDocument.defaultView
    // 有排队的边缘滚动帧：取消
    if (gesture.frame !== 0)
      view?.cancelAnimationFrame(gesture.frame)
    this.ownerDocument.removeEventListener('keydown', this.#onKey, true)
    this.ownerDocument.removeEventListener('keyup', this.#onKey, true)
    this.ownerDocument.removeEventListener('scroll', this.#onScroll, { capture: true })
    // 当前手势还是它才清，免得清掉后来新开的
    if (this.#gesture === gesture)
      this.#gesture = undefined
  }

  /** 按指针当前位置与修饰键算一帧，派发 move。 */
  #step(gesture: Gesture): void {
    const world = this.#world(gesture.client)
    // 按手势种类分路：框选更新选框；移动按位移（可吸附、Shift 锁轴）；旋转按指针角度（Shift 时取整步）；其余是缩放
    if (gesture.kind === 'marquee') {
      gesture.marquee = marqueeRect(gesture.startWorld, world)
      this.#emitMarquee(gesture, 'move')
    }
    else if (gesture.kind === 'move') {
      this.#stepMove(gesture, world)
      this.#emitTransform(gesture, 'move', gesture.rects, gesture.guides)
    }
    else if (gesture.kind === 'rotate') {
      const [id, start] = [...gesture.startRects][0]!
      const rotation = rotateWithHandle(start, world, { step: gesture.shift ? (this.rotateStep ?? 15) : undefined })
      gesture.rects = new Map([[id, { ...start, rotation }]])
      this.#emitTransform(gesture, 'move', gesture.rects, [])
    }
    else {
      this.#stepResize(gesture, world)
      this.#emitTransform(gesture, 'move', gesture.rects, gesture.guides)
    }
    this.requestUpdate()
    this.#schedulePan(gesture)
  }

  /** 移动一帧：按指针位移平移所有选中项；Shift 锁在位移较大的那一轴；有吸附时按整体包围框吸附并带出辅助线。 */
  #stepMove(gesture: Gesture, world: Point): void {
    let dx = world.x - gesture.startWorld.x
    let dy = world.y - gesture.startWorld.y
    // Shift：只保留位移较大的那一轴
    if (gesture.shift) {
      if (Math.abs(dx) >= Math.abs(dy))
        dy = 0
      else
        dx = 0
    }
    let guides: readonly SnapGuide[] = []
    const bounds = unionRects([...gesture.startRects.values()].map(rotatedBounds))
    // 要吸附且有选中项：按整体包围框吸附；已被 Shift 锁死的轴不吸附
    if (gesture.snap && bounds) {
      const snapped = snapRect({ ...bounds, x: bounds.x + dx, y: bounds.y + dy }, {
        ...gesture.snap,
        x: gesture.snap.x !== false && !(gesture.shift && dx === 0),
        y: gesture.snap.y !== false && !(gesture.shift && dy === 0),
      })
      dx += snapped.dx
      dy += snapped.dy
      guides = snapped.guides
    }
    gesture.rects = new Map([...gesture.startRects].map(([id, rect]) => [id, { ...rect, x: rect.x + dx, y: rect.y + dy }]))
    gesture.guides = guides
  }

  /** 单选按该项缩放；多选按整体包围框等比缩放，再把每一项按同一比例换算。 */
  #stepResize(gesture: Gesture, world: Point): void {
    const starts = [...gesture.startRects]
    const group = starts.length > 1
    const [id, first] = starts[0]!
    const item = group ? undefined : (this.items ?? []).find(entry => entry.id === id)
    const start = group ? unionRects(starts.map(([, rect]) => rotatedBounds(rect)))! : first
    const handle = gesture.handle as ResizeHandle
    let pointer = world
    let guides: readonly SnapGuide[] = []
    // 要吸附且没有旋转：只对被拖的那条边所在的轴吸附，先吸附指针点再算缩放
    if (gesture.snap && !(start.rotation ?? 0)) {
      const horizontal = handle.includes('e') || handle.includes('w')
      const vertical = handle.includes('n') || handle.includes('s')
      const snapped = snapRect({ x: pointer.x, y: pointer.y, width: 0, height: 0 }, {
        ...gesture.snap,
        x: gesture.snap.x !== false && horizontal,
        y: gesture.snap.y !== false && vertical,
      })
      pointer = { x: pointer.x + snapped.dx, y: pointer.y + snapped.dy }
      guides = snapped.guides
    }
    const floor = group ? scaleFloorOf(this.items ?? [], gesture.startRects) : 0
    const rect = resizeWithHandle(start, handle, pointer, group
      ? { keepAspect: true, fromCenter: gesture.alt, minWidth: start.width * floor, minHeight: start.height * floor }
      : { keepAspect: item?.keepAspect === true || gesture.shift, fromCenter: gesture.alt, minWidth: item?.minSize?.width, minHeight: item?.minSize?.height })
    gesture.rects = group ? scaleRects(gesture.startRects, start, rect) : new Map([[id, rect]])
    gesture.guides = guides.map(guide => guide.axis === 'x'
      ? { ...guide, from: Math.min(guide.from, rect.y), to: Math.max(guide.to, rect.y + rect.height) }
      : { ...guide, from: Math.min(guide.from, rect.x), to: Math.max(guide.to, rect.x + rect.width) })
  }

  /** 指针贴近覆盖层边缘时排一帧：请求外面平移视口，并按新位置再算一帧。同一时刻只排一帧。 */
  #schedulePan(gesture: Gesture): void {
    const view = this.ownerDocument.defaultView
    // 没有窗口、已排过帧或手势未激活：不排
    if (!view || gesture.frame !== 0 || !gesture.active)
      return
    const delta = this.#panDelta(gesture)
    // 指针不在边缘：不用平移
    if (delta.x === 0 && delta.y === 0)
      return
    gesture.frame = view.requestAnimationFrame(() => {
      gesture.frame = 0
      // 排队期间手势已结束、换了或失活：作废
      if (this.#gesture !== gesture || !gesture.active)
        return
      const next = this.#panDelta(gesture)
      // 此刻不在边缘了
      if (next.x === 0 && next.y === 0)
        return
      emitEvent(this, 'pan-request', { dx: next.x, dy: next.y } satisfies PanRequestDetail)
      this.#step(gesture)
    })
  }

  /** 按指针离覆盖层边缘的距离算边缘滚动的位移；不在边缘为 0。 */
  #panDelta(gesture: Gesture): Point {
    const box = this.#box()
    return edgeScrollDelta({ bounds: { x: box.left, y: box.top, width: box.width, height: box.height }, point: gesture.client })
  }

  /** 只有移动手势有「复制」意义：强制复制或按住 Alt 为真；别的手势返回 undefined（事件里不带 copy）。 */
  #copyOf(gesture: Gesture): boolean | undefined {
    return gesture.kind === 'move' ? gesture.forceCopy === true || gesture.alt : undefined
  }

  /** 派发 transform：带阶段、种类、当前各项矩形与辅助线；移动手势再带 copy。 */
  #emitTransform(gesture: Gesture, phase: DesignerGesturePhase, rects: ReadonlyMap<string, Rect>, guides: readonly SnapGuide[]): void {
    const kind = gesture.kind as DesignerTransformKind
    const copy = this.#copyOf(gesture)
    emitEvent(this, 'transform', copy === undefined ? { phase, kind, rects, guides } : { phase, kind, rects, guides, copy })
  }

  /** 派发 marquee：带阶段、选框、模式（按拖动方向取）与是否追加选择。 */
  #emitMarquee(gesture: Gesture, phase: DesignerGesturePhase): void {
    const current = this.#world(gesture.client)
    const rect = gesture.marquee ?? marqueeRect(gesture.startWorld, current)
    emitEvent(this, 'marquee', { phase, rect, mode: marqueeModeFromDrag(gesture.startWorld, current), additive: gesture.additive === true })
  }

  /** 在控制柄上按下：只认主指针左键，非只读且有选中项；旋转柄开始旋转，其余开始缩放。 */
  readonly #onHandleDown = (event: PointerEvent): void => {
    const element = event.currentTarget as HTMLElement
    const handle = element.dataset.handle as ResizeHandle | 'rotate'
    // 条件不满足：忽略
    if (event.button !== 0 || !event.isPrimary || this.readonly || (this.items ?? []).length === 0)
      return
    event.preventDefault()
    event.stopPropagation()
    element.setPointerCapture?.(event.pointerId)
    this.#begin(handle === 'rotate' ? 'rotate' : 'resize', event, { handle, snap: handle === 'rotate' ? undefined : this.#snapOptions('resize') })
  }

  /** 指针移动：记下位置与修饰键；位移超过阈值才激活并派发 start，之后每次移动算一帧。 */
  readonly #onMove = ({ point, event }: PointerSessionDetails): void => {
    const gesture = this.#gesture
    if (!gesture)
      return
    gesture.client = { x: point.clientX, y: point.clientY }
    gesture.shift = event.shiftKey
    gesture.alt = event.altKey
    // 还没激活
    if (!gesture.active) {
      // 位移不够：当作点击，不动
      if (!shouldActivate({ x: gesture.client.x - gesture.startClient.x, y: gesture.client.y - gesture.startClient.y }))
        return
      gesture.active = true
      // 激活时派发 start：框选与变换各用自己的事件
      if (gesture.kind === 'marquee')
        this.#emitMarquee(gesture, 'start')
      else
        this.#emitTransform(gesture, 'start', gesture.startRects, [])
    }
    this.#step(gesture)
  }

  /** 手势结束：正常松手且已拖动才落实（再算最后一帧并派发 end）；其余原因，或没拖动过，一律取消。 */
  readonly #onEnd = ({ reason, point, event }: PointerEndDetails): void => {
    const gesture = this.#gesture
    if (!gesture)
      return
    // 不是正常松手，或没拖动过：取消
    if (reason !== 'pointerup' || !gesture.active) {
      this.cancel()
      return
    }
    gesture.client = { x: point.clientX, y: point.clientY }
    gesture.shift = event.shiftKey
    gesture.alt = event.altKey
    this.#step(gesture)
    this.#end(gesture)
    // 框选与变换各用自己的事件
    if (gesture.kind === 'marquee')
      this.#emitMarquee(gesture, 'end')
    else
      this.#emitTransform(gesture, 'end', gesture.rects, [])
    this.requestUpdate()
  }

  /** 手势中的键盘：Esc 取消；Shift 与 Alt 按下或松开立即生效并重算一帧。 */
  readonly #onKey = (event: KeyboardEvent): void => {
    const gesture = this.#gesture
    if (!gesture)
      return
    if (event.type === 'keydown' && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.cancel()
      return
    }
    // 只关心 Shift 与 Alt
    if (event.key !== 'Shift' && event.key !== 'Alt')
      return
    gesture.shift = event.shiftKey
    gesture.alt = event.altKey
    // 拦掉 Alt 的浏览器默认行为
    if (event.key === 'Alt')
      event.preventDefault()
    // 手势已激活才重算一帧
    if (gesture.active)
      this.#step(gesture)
  }
}

/** 建出贯穿画布的虚线：竖线（axis x）两条、横线（axis y）两条，左、上两条各带一个坐标。 */
function createEdgeLines(doc: Document): EdgeLines {
  const container = createGeneratedElement(doc, 'div', { 'data-part': 'edge-lines', 'hidden': true })
  const line = (axis: 'x' | 'y'): HTMLElement => createGeneratedElement(doc, 'div', { 'data-part': 'edge-line', 'data-axis': axis })
  const label = (axis: 'x' | 'y'): HTMLElement => createGeneratedElement(doc, 'div', { 'data-part': 'edge-label', 'data-axis': axis, 'hidden': true })
  const lines = { container, left: line('x'), right: line('x'), top: line('y'), bottom: line('y'), labelX: label('x'), labelY: label('y') }
  container.append(lines.left, lines.right, lines.top, lines.bottom, lines.labelX, lines.labelY)
  return lines
}

/** 显隐不同时才改写。 */
function setHidden(element: HTMLElement, hidden: boolean): void {
  if (element.hidden !== hidden)
    element.hidden = hidden
}

/** 一项允许的缩放柄：false 没有，缺省或 true 是全部八个，否则取给定的。 */
function resizeHandlesOf(item: DesignerTransformItem): readonly ResizeHandle[] {
  if (item.handles === false)
    return []
  return item.handles === undefined || item.handles === true ? ALL_HANDLES : item.handles
}

/** 这一项在徽标里能改哪几边：有对应方向的控制柄才能改；一边都不能改时为 undefined。 */
function editableAxes(item: DesignerTransformItem): Readonly<Record<MeasureAxis, boolean>> | undefined {
  const handles = resizeHandlesOf(item)
  const width = AXIS_HANDLES.width.some(handle => handles.includes(handle))
  const height = AXIS_HANDLES.height.some(handle => handles.includes(handle))
  return width || height ? { width, height } : undefined
}

/** 单选取该项的框与能力；多选在每一项都能八向缩放时取整体包围框的八个方向，不出旋转柄。 */
function handleTargetOf(items: readonly DesignerTransformItem[], rects: readonly Rect[]): HandleTarget | undefined {
  // 单选：用该项的框，能旋转时再加旋转柄
  if (items.length === 1) {
    const allowed = new Set<ResizeHandle | 'rotate'>(resizeHandlesOf(items[0]!))
    // 可旋转：加旋转柄
    if (items[0]!.rotatable)
      allowed.add('rotate')
    return { rect: rects[0]!, allowed }
  }
  const all = items.length > 1 && items.every(item => ALL_HANDLES.every(handle => resizeHandlesOf(item).includes(handle)))
  const bounds = all ? unionRects(rects.map(rotatedBounds)) : undefined
  return bounds && { rect: bounds, allowed: new Set(ALL_HANDLES) }
}

/** 多选整体缩放的最小比例：任一项缩到它的 minSize 即停。 */
function scaleFloorOf(items: readonly DesignerTransformItem[], rects: ReadonlyMap<string, Rect>): number {
  let floor = 0
  // 找出各项里最先缩到 minSize 的那一个，取最大的比例
  for (const item of items) {
    const rect = rects.get(item.id)
    // 该项没有矩形或没限制最小尺寸：不约束
    if (!rect || !item.minSize)
      continue
    if (rect.width > 0)
      floor = Math.max(floor, item.minSize.width / rect.width)
    if (rect.height > 0)
      floor = Math.max(floor, item.minSize.height / rect.height)
  }
  return floor
}

/** 把每个矩形按 from → to 换算：相对 from 左上角的位置与尺寸乘同一比例，旋转角不变。 */
function scaleRects(rects: ReadonlyMap<string, Rect>, from: Rect, to: Rect): Map<string, Rect> {
  const sx = from.width > 0 ? to.width / from.width : 1
  const sy = from.height > 0 ? to.height / from.height : 1
  return new Map([...rects].map(([id, rect]) => [id, {
    ...rect,
    x: to.x + (rect.x - from.x) * sx,
    y: to.y + (rect.y - from.y) * sy,
    width: rect.width * sx,
    height: rect.height * sy,
  }]))
}

/** 控制柄朝外的方向角对应的缩放指针。 */
function cursorOf(degrees: number): 'ns' | 'nesw' | 'ew' | 'nwse' {
  const angle = ((degrees % 180) + 180) % 180
  // 按角度分四个方向段：竖向、右上左下斜、横向、左上右下斜
  if (angle < 22.5 || angle >= 157.5)
    return 'ns'
  if (angle < 67.5)
    return 'nesw'
  if (angle < 112.5)
    return 'ew'
  return 'nwse'
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-transform': XhDesignerTransformElement
  }
}
