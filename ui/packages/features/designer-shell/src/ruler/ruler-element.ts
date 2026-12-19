/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-ruler>：标尺框。包住画布：上、左两条标尺，左上角角块，中间是作者内容，画布上方一层参考线。
// 从上标尺拖出横向参考线（y），从左标尺拖出竖向参考线（x）；拖动已有参考线挪动，拖回标尺即删除；
// 点参考线选中，Delete / Backspace 删除。参考线是受控的：零件只派发 guides-change，由设计器写回 guides。

import type { Rect, Viewport } from '@xihan-ui/designer-kit'
import type { PointerEndDetails, PointerSession, PointerSessionDetails } from '@xihan-ui/pointer'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { DesignerRulerTranslations } from '../translations'
import { rotatedBounds, rulerTicks } from '@xihan-ui/designer-kit'
import { createPointerSession, resolveSessionDoc, shouldActivate } from '@xihan-ui/pointer'
import { BOOLEAN_CONVERTER, createGeneratedElement, emitEvent, setText, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { adoptSlots } from '../internal/slots'

/** 参考线的方向：x 为竖线（x 等于定值），y 为横线。 */
export type DesignerGuideAxis = 'x' | 'y'

/** 两个方向的参考线位置，世界单位。 */
export interface DesignerGuides {
  readonly x: readonly number[]
  readonly y: readonly number[]
}

/** 本次参考线的变化；index 是在该方向数组里的下标，新增的在末尾。 */
export interface DesignerGuideChange {
  readonly type: 'add' | 'move' | 'remove'
  readonly axis: DesignerGuideAxis
  readonly index: number
}

/** 标尺框派发的事件。 */
export interface DesignerRulerEventMap {
  'guides-change': CustomEvent<{ guides: DesignerGuides, change: DesignerGuideChange }>
}

const DEFAULT_TRANSLATIONS: DesignerRulerTranslations = {
  horizontalGuide: value => `Horizontal guide at ${value}`,
  verticalGuide: value => `Vertical guide at ${value}`,
}

const TAG = 'xh-designer-ruler'
const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 }
const NO_GUIDES: DesignerGuides = { x: [], y: [] }

interface RulerParts {
  readonly element: HTMLElement
  readonly ticks: HTMLElement
  readonly highlight: HTMLElement
  readonly markers: HTMLElement
  readonly cursor: HTMLElement
}

interface Parts {
  readonly corner: HTMLElement
  readonly top: RulerParts
  readonly left: RulerParts
  readonly canvas: HTMLElement
  readonly layer: HTMLElement
  readonly lines: HTMLElement
  readonly preview: HTMLElement
  readonly label: HTMLElement
}

interface GuideDrag {
  readonly axis: DesignerGuideAxis
  /** 挪动的那条在该方向数组里的下标；新建时为 undefined。 */
  readonly index: number | undefined
  readonly session: PointerSession
  readonly start: { x: number, y: number }
  active: boolean
  value: number | undefined
  /** 指针所在：画布里、对应的标尺上，或别处。 */
  where: 'canvas' | 'ruler' | 'outside'
  client: { x: number, y: number }
}

export class XhDesignerRulerElement extends XhReactiveElement {
  static override properties = {
    viewport: { attribute: false },
    unitSize: { type: Number, attribute: 'unit-size' },
    guides: { attribute: false },
    highlight: { attribute: false },
    format: { attribute: false },
    snap: { attribute: false },
    readonly: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  /** 画布的视口。 */
  declare viewport: Viewport | undefined
  /** 一个刻度单位等于多少世界单位，只管刻度显示，缺省 1。 */
  declare unitSize: number | undefined
  /** 参考线，世界单位；受控，零件不自己改。 */
  declare guides: DesignerGuides | undefined
  /** 在两条标尺上画淡底的范围，世界坐标。 */
  declare highlight: Rect | undefined
  /** 刻度与参考线数值的文字，入参是刻度单位；缺省按主刻度间隔取整数或所需的小数位。 */
  declare format: ((value: number) => string) | undefined
  /** 拖动参考线时的吸附，入参与返回值都是世界单位。 */
  declare snap: ((axis: DesignerGuideAxis, value: number) => number) | undefined
  /** 只读：照常显示参考线，不能新建、挪动或删除。 */
  declare readonly?: boolean
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerRulerTranslations> | undefined

  readonly #config = new XhConfigController(this)
  #parts: Parts | undefined
  #releaseSlots: (() => void) | undefined
  #resize: ResizeObserver | undefined
  #size = { width: 0, height: 0 }
  #drag: GuideDrag | undefined
  #selected: { axis: DesignerGuideAxis, value: number } | undefined
  #pointer: { x: number, y: number } | undefined

  constructor() {
    super()
    this.readonly = false
  }

  /** 接入文档：建好内部结构，把作者内容搬进画布与角落，监听指针悬停，并在画布尺寸变化时重画 */
  override connectedCallback(): void {
    super.connectedCallback()
    const parts = this.#ensureParts()
    this.#releaseSlots ??= adoptSlots(this, { corner: parts.corner }, parts.canvas)
    this.addEventListener('pointermove', this.#onHover)
    this.addEventListener('pointerleave', this.#onLeave)
    // 环境有 ResizeObserver 才跟随画布尺寸
    if (typeof ResizeObserver === 'function') {
      this.#resize = new ResizeObserver(() => this.requestUpdate())
      this.#resize.observe(parts.canvas)
    }
  }

  /** 断开：停止观察槽位、尺寸与指针，并结束进行中的拖动 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#releaseSlots?.()
    this.#releaseSlots = undefined
    this.#resize?.disconnect()
    this.#resize = undefined
    this.removeEventListener('pointermove', this.#onHover)
    this.removeEventListener('pointerleave', this.#onLeave)
    this.#endDrag()
  }

  /** 渲染：量画布尺寸，依次重画两条标尺、参考线与光标线 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const parts = this.#ensureParts()
    this.toggleAttribute('data-readonly', this.readonly === true)
    this.#size = { width: parts.canvas.clientWidth, height: parts.canvas.clientHeight }
    const viewport = this.viewport ?? DEFAULT_VIEWPORT
    const unit = this.unitSize ?? 1
    this.#renderRuler(parts.top, 'x', viewport, unit)
    this.#renderRuler(parts.left, 'y', viewport, unit)
    this.#renderGuides(parts, viewport)
    this.#renderCursor(parts)
  }

  /** 建好（或复用）内部结构：结构已建好且还挂在本元素下就复用，否则重建。 */
  #ensureParts(): Parts {
    if (this.#parts?.canvas.parentElement === this)
      return this.#parts
    const doc = this.ownerDocument
    // 建一条标尺：高亮、刻度、参考线标记与光标线四层；在标尺上按下可拉出新参考线
    const ruler = (orientation: 'horizontal' | 'vertical'): RulerParts => {
      const ticks = createGeneratedElement(doc, 'div', { 'data-part': 'ticks' })
      const highlight = createGeneratedElement(doc, 'div', { 'data-part': 'highlight', 'hidden': true })
      const markers = createGeneratedElement(doc, 'div', { 'data-part': 'markers' })
      const cursor = createGeneratedElement(doc, 'div', { 'data-part': 'cursor', 'hidden': true })
      const element = createGeneratedElement(doc, 'div', { 'data-part': 'ruler', 'data-orientation': orientation, 'aria-hidden': 'true' }, [highlight, ticks, markers, cursor])
      element.addEventListener('pointerdown', this.#onRulerDown)
      return { element, ticks, highlight, markers, cursor }
    }
    const corner = createGeneratedElement(doc, 'div', { 'data-part': 'corner' })
    const top = ruler('horizontal')
    const left = ruler('vertical')
    const canvas = createGeneratedElement(doc, 'div', { 'data-part': 'canvas' })
    const lines = createGeneratedElement(doc, 'div', { 'data-part': 'guide-lines' })
    const preview = createGeneratedElement(doc, 'div', { 'data-part': 'guide-preview', 'hidden': true, 'aria-hidden': 'true' })
    const label = createGeneratedElement(doc, 'div', { 'data-part': 'guide-label', 'hidden': true, 'aria-hidden': 'true' })
    const layer = createGeneratedElement(doc, 'div', { 'data-part': 'guides' }, [lines, preview, label])
    lines.addEventListener('pointerdown', this.#onGuideDown)
    lines.addEventListener('keydown', this.#onGuideKey)
    lines.addEventListener('focusout', this.#onGuideBlur)
    this.prepend(corner, top.element, left.element, canvas, layer)
    this.#parts = { corner, top, left, canvas, layer, lines, preview, label }
    return this.#parts
  }

  /** 世界坐标在画布上的屏幕位置。 */
  #toScreen(axis: DesignerGuideAxis, value: number, viewport: Viewport): number {
    return value * viewport.zoom + (axis === 'x' ? viewport.x : viewport.y)
  }

  /** 作者给了格式函数就用它；否则按刻度步长取小数位（步长不小于 1 取整数） */
  #formatter(step: number): (value: number) => string {
    if (this.format)
      return this.format
    const decimals = step >= 1 ? 0 : Math.max(0, -Math.floor(Math.log10(step)))
    return value => (Math.abs(value) < 1e-9 ? 0 : value).toFixed(decimals)
  }

  /** 重画一条标尺：刻度，选中对象的高亮带，已有参考线的标记 */
  #renderRuler(ruler: RulerParts, axis: DesignerGuideAxis, viewport: Viewport, unit: number): void {
    const length = axis === 'x' ? this.#size.width : this.#size.height
    const origin = axis === 'x' ? viewport.x : viewport.y
    const doc = this.ownerDocument
    let ticks: ReturnType<typeof rulerTicks>['ticks'] = []
    let step = 1
    // 尺寸、缩放或单位无效时不算刻度，留空
    if (length > 0 && viewport.zoom > 0 && unit > 0) {
      const result = rulerTicks({ start: -origin / viewport.zoom / unit, end: (length - origin) / viewport.zoom / unit, pixelsPerUnit: viewport.zoom * unit })
      ticks = result.ticks
      step = result.step
    }
    const format = this.#formatter(step)
    const pool = ruler.ticks
    // 刻度节点池：多余的摘掉，不够的补上，已有的复用
    while (pool.children.length > ticks.length)
      pool.lastElementChild!.remove()
    while (pool.children.length < ticks.length)
      pool.append(createGeneratedElement(doc, 'div', { 'data-part': 'tick' }, [createGeneratedElement(doc, 'span', { 'data-part': 'tick-label' })]))
    ticks.forEach((tick, index) => {
      const element = pool.children[index] as HTMLElement
      element.toggleAttribute('data-major', tick.major)
      element.style.transform = axis === 'x' ? `translateX(${tick.offset}px)` : `translateY(${tick.offset}px)`
      setText(element.firstElementChild!, tick.major ? format(tick.value) : '')
    })

    const band = this.highlight ? rotatedBounds(this.highlight) : undefined
    ruler.highlight.hidden = band === undefined
    // 有高亮范围：换成屏幕坐标放到这条标尺上
    if (band) {
      const from = this.#toScreen(axis, axis === 'x' ? band.x : band.y, viewport)
      const size = (axis === 'x' ? band.width : band.height) * viewport.zoom
      ruler.highlight.style.transform = axis === 'x' ? `translateX(${from}px)` : `translateY(${from}px)`
      ruler.highlight.style[axis === 'x' ? 'inlineSize' : 'blockSize'] = `${size}px`
    }

    const values = (this.guides ?? NO_GUIDES)[axis]
    const markers = ruler.markers
    // 参考线标记节点池：多余的摘掉，不够的补上
    while (markers.children.length > values.length)
      markers.lastElementChild!.remove()
    while (markers.children.length < values.length)
      markers.append(createGeneratedElement(doc, 'div', { 'data-part': 'marker' }))
    values.forEach((value, index) => {
      const at = this.#toScreen(axis, value, viewport)
      ;(markers.children[index] as HTMLElement).style.transform = axis === 'x' ? `translateX(${at}px)` : `translateY(${at}px)`
    })
  }

  /** 重画画布上的参考线（可聚焦、带名字），以及拖动中的预览线与数值标签 */
  #renderGuides(parts: Parts, viewport: Viewport): void {
    const guides = this.guides ?? NO_GUIDES
    const t = this.#config.translations<DesignerRulerTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
    const unit = this.unitSize ?? 1
    const format = this.#formatter(this.#labelStep(viewport, unit))
    const doc = this.ownerDocument
    const entries = [...guides.x.map((value, index) => ({ axis: 'x' as const, value, index })), ...guides.y.map((value, index) => ({ axis: 'y' as const, value, index }))]
    // 选中的参考线已不在数据里（被删、被移走）：取消选中
    if (this.#selected && !guides[this.#selected.axis].includes(this.#selected.value))
      this.#selected = undefined
    const pool = parts.lines
    // 参考线节点池：多余的摘掉，不够的补上
    while (pool.children.length > entries.length)
      pool.lastElementChild!.remove()
    while (pool.children.length < entries.length)
      pool.append(createGeneratedElement(doc, 'div', { 'data-part': 'guide', 'role': 'separator', 'tabindex': -1 }))
    const drag = this.#drag?.active ? this.#drag : undefined
    entries.forEach(({ axis, value, index }, position) => {
      const element = pool.children[position] as HTMLElement
      element.dataset.axis = axis
      element.dataset.index = String(index)
      element.setAttribute('aria-orientation', axis === 'x' ? 'vertical' : 'horizontal')
      const text = format(value / unit)
      element.setAttribute('aria-label', axis === 'x' ? t.verticalGuide(text) : t.horizontalGuide(text))
      element.toggleAttribute('data-selected', this.#selected?.axis === axis && this.#selected.value === value)
      element.toggleAttribute('data-dragging', drag?.axis === axis && drag.index === index)
      const at = this.#toScreen(axis, value, viewport)
      element.style.transform = axis === 'x' ? `translateX(${at}px)` : `translateY(${at}px)`
    })

    const showPreview = drag !== undefined && drag.where === 'canvas' && drag.value !== undefined
    parts.preview.hidden = !showPreview
    parts.label.hidden = !showPreview
    // 拖动中且指针在画布内：显示预览线与数值标签，标签跟随指针
    if (showPreview) {
      const at = this.#toScreen(drag.axis, drag.value!, viewport)
      parts.preview.dataset.axis = drag.axis
      parts.preview.style.transform = drag.axis === 'x' ? `translateX(${at}px)` : `translateY(${at}px)`
      setText(parts.label, format(drag.value! / unit))
      const box = parts.canvas.getBoundingClientRect()
      parts.label.style.transform = `translate(${drag.client.x - box.left}px, ${drag.client.y - box.top}px)`
    }
  }

  /** 参考线数值标签用的刻度步长：量不出缩放或单位时取 1 */
  #labelStep(viewport: Viewport, unit: number): number {
    // 缩放或单位无效
    if (!(viewport.zoom > 0) || !(unit > 0))
      return 1
    return rulerTicks({ start: 0, end: 0, pixelsPerUnit: viewport.zoom * unit }).step
  }

  /** 把指针位置画成两条标尺上的光标线；没有指针或指针出了画布范围就隐藏 */
  #renderCursor(parts: Parts): void {
    const pointer = this.#pointer
    const box = parts.canvas.getBoundingClientRect()
    const x = pointer ? pointer.x - box.left : -1
    const y = pointer ? pointer.y - box.top : -1
    parts.top.cursor.hidden = !pointer || x < 0 || x > this.#size.width
    parts.left.cursor.hidden = !pointer || y < 0 || y > this.#size.height
    parts.top.cursor.style.transform = `translateX(${x}px)`
    parts.left.cursor.style.transform = `translateY(${y}px)`
  }

  /** 指针所在的世界坐标与区域：axis 为 y 时指针在画布上方即在上标尺上，为 x 时在画布左边即在左标尺上。 */
  #locate(axis: DesignerGuideAxis, client: { x: number, y: number }): { value: number, where: GuideDrag['where'] } {
    const box = this.#parts!.canvas.getBoundingClientRect()
    const viewport = this.viewport ?? DEFAULT_VIEWPORT
    const local = axis === 'x' ? client.x - box.left : client.y - box.top
    const raw = (local - (axis === 'x' ? viewport.x : viewport.y)) / viewport.zoom
    const value = this.snap ? this.snap(axis, raw) : raw
    const inside = client.x >= box.left && client.x <= box.right && client.y >= box.top && client.y <= box.bottom
    const onRuler = axis === 'x' ? client.x < box.left : client.y < box.top
    return { value, where: inside ? 'canvas' : onRuler ? 'ruler' : 'outside' }
  }

  /** 开始一次拖动：先结束旧的，建指针会话跟踪这根指针，并在捕获阶段监听 Esc 以便取消；位移超过阈值才算真正拖动 */
  #startDrag(event: PointerEvent, axis: DesignerGuideAxis, index: number | undefined): void {
    this.#endDrag()
    const doc = resolveSessionDoc(this)
    const start = { x: event.clientX, y: event.clientY }
    const drag: GuideDrag = {
      axis,
      index,
      session: createPointerSession({ doc, pointerId: event.pointerId, onMove: this.#onDragMove, onEnd: this.#onDragEnd }),
      start,
      active: false,
      value: undefined,
      where: 'outside',
      client: start,
    }
    this.#drag = drag
    doc?.addEventListener('keydown', this.#onDragKey, true)
  }

  /** 结束拖动：释放指针会话与 Esc 监听，清掉手势标记并重画 */
  #endDrag(): void {
    const drag = this.#drag
    // 没有进行中的拖动
    if (!drag)
      return
    drag.session.dispose()
    this.ownerDocument.removeEventListener('keydown', this.#onDragKey, true)
    this.#drag = undefined
    delete this.dataset.gesture
    this.requestUpdate()
  }

  /** 通知外面参考线变了；外面写回 guides 后才会重画 */
  #emit(guides: DesignerGuides, change: DesignerGuideChange): void {
    emitEvent(this, 'guides-change', { guides, change })
  }

  /** 删掉一条参考线（其余次序不变）并通知外面，取消选中 */
  #remove(axis: DesignerGuideAxis, index: number): void {
    const current = this.guides ?? NO_GUIDES
    const next = current[axis].filter((_, at) => at !== index)
    this.#selected = undefined
    this.#emit({ ...current, [axis]: next }, { type: 'remove', axis, index })
  }

  /** 在标尺上按下：只认主指针的左键且非只读，拉出一条新参考线（横标尺拉出横线 y，纵标尺拉出竖线 x） */
  readonly #onRulerDown = (event: PointerEvent): void => {
    // 只认主指针的左键，只读时不响应
    if (event.button !== 0 || !event.isPrimary || this.readonly)
      return
    const ruler = event.currentTarget as HTMLElement
    event.preventDefault()
    ruler.setPointerCapture?.(event.pointerId)
    this.#startDrag(event, ruler.dataset.orientation === 'horizontal' ? 'y' : 'x', undefined)
  }

  /** 在已有参考线上按下：选中它、聚焦，并开始拖动这一条。 */
  readonly #onGuideDown = (event: PointerEvent): void => {
    const element = (event.target as Element).closest<HTMLElement>('[data-part="guide"]')
    // 按在已有参考线上：选中它、聚焦，并开始拖动这一条
    if (!element || event.button !== 0 || !event.isPrimary || this.readonly)
      return
    const axis = element.dataset.axis as DesignerGuideAxis
    const index = Number(element.dataset.index)
    event.preventDefault()
    event.stopPropagation()
    this.#selected = { axis, value: (this.guides ?? NO_GUIDES)[axis][index]! }
    element.focus({ preventScroll: true })
    element.setPointerCapture?.(event.pointerId)
    this.#startDrag(event, axis, index)
    this.requestUpdate()
  }

  /** 选中的参考线上：Delete / Backspace 删除，Esc 取消选中并失焦 */
  readonly #onGuideKey = (event: KeyboardEvent): void => {
    const element = (event.target as Element).closest<HTMLElement>('[data-part="guide"]')
    // 没点在参考线上，或只读：忽略
    if (!element || this.readonly)
      return
    // 删除键：删掉这一条
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      this.#remove(element.dataset.axis as DesignerGuideAxis, Number(element.dataset.index))
    }
    else if (event.key === 'Escape' && this.#selected) {
      event.preventDefault()
      this.#selected = undefined
      element.blur()
      this.requestUpdate()
    }
  }

  /** 参考线失焦：不在拖动中就取消选中 */
  readonly #onGuideBlur = (): void => {
    // 拖动中焦点仍算在这条线上：保留选中
    if (this.#drag)
      return
    this.#selected = undefined
    this.requestUpdate()
  }

  /** 指针移动：位移超过阈值才算开始拖动，之后每次移动更新目标值与所在区域并重画 */
  readonly #onDragMove = ({ point }: PointerSessionDetails): void => {
    const drag = this.#drag
    // 手势已被结束：忽略
    if (!drag)
      return
    drag.client = { x: point.clientX, y: point.clientY }
    // 还没开始拖动
    if (!drag.active) {
      // 位移还没超过阈值：当作点击，不动
      if (!shouldActivate({ x: drag.client.x - drag.start.x, y: drag.client.y - drag.start.y }))
        return
      drag.active = true
      this.dataset.gesture = 'guide'
    }
    const { value, where } = this.#locate(drag.axis, drag.client)
    drag.value = value
    drag.where = where
    this.requestUpdate()
  }

  /** 手势结束：只有正常松手且已拖动才落实；其余原因（取消、Esc）作废 */
  readonly #onDragEnd = ({ reason, point }: PointerEndDetails): void => {
    const drag = this.#drag
    // 手势已被结束：忽略
    if (!drag)
      return
    this.#endDrag()
    // 不是正常松手，或没拖动过（只是点击）：不改
    if (reason !== 'pointerup' || !drag.active)
      return
    const { value, where } = this.#locate(drag.axis, { x: point.clientX, y: point.clientY })
    const current = this.guides ?? NO_GUIDES
    const values = current[drag.axis]
    // 新线（从标尺拉出）：落在画布内才添加，放到末尾
    if (drag.index === undefined) {
      // 没落在画布内：放弃
      if (where !== 'canvas')
        return
      this.#emit({ ...current, [drag.axis]: [...values, value] }, { type: 'add', axis: drag.axis, index: values.length })
      return
    }
    // 已有的线拖回标尺：删除
    if (where === 'ruler') {
      this.#remove(drag.axis, drag.index)
      return
    }
    // 拖出画布与标尺之外，或位置没变：不改
    if (where !== 'canvas' || values[drag.index] === value)
      return
    this.#selected = { axis: drag.axis, value }
    this.#emit({ ...current, [drag.axis]: values.map((entry, at) => (at === drag.index ? value : entry)) }, { type: 'move', axis: drag.axis, index: drag.index })
  }

  /** 拖动中按 Esc：取消这次拖动（捕获阶段拦下，不让外层处理） */
  readonly #onDragKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.#drag)
      return
    event.preventDefault()
    event.stopPropagation()
    this.#endDrag()
  }

  /** 记下指针位置，只更新光标线，不整体重画 */
  readonly #onHover = (event: PointerEvent): void => {
    this.#pointer = { x: event.clientX, y: event.clientY }
    // 结构还没建好不画
    if (this.#parts)
      this.#renderCursor(this.#parts)
  }

  /** 指针离开：隐藏光标线 */
  readonly #onLeave = (): void => {
    this.#pointer = undefined
    // 结构还没建好不画
    if (this.#parts)
      this.#renderCursor(this.#parts)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-ruler': XhDesignerRulerElement
  }
}
