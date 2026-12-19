/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-minimap>：小地图。按比例画出设计器给的图形与当前视口的范围，按下或拖动时逐次派发 navigate，
// 由设计器把视口中心移过去。拖动期间比例与位置保持不变；没有图形时收起；整块 aria-hidden。

import type { Point, Rect, Size, Viewport } from '@xihan-ui/designer-kit'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import { fitRect, screenToWorld, unionRects, visibleWorldRect } from '@xihan-ui/designer-kit'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { BOOLEAN_CONVERTER, emitEvent, GEN_ATTR, SVG_NS, XhReactiveElement } from '@xihan-ui/web-components/authoring'

/** 小地图上的一个图形，世界坐标。 */
export type DesignerMinimapShape
  = | { readonly kind: 'rect', readonly rect: Rect, readonly tone?: 'default' | 'muted' }
    | { readonly kind: 'path', readonly d: string }

/** 小地图派发的事件。 */
export interface DesignerMinimapEventMap {
  navigate: CustomEvent<{ center: Point }>
}

/** 小地图四周留出的像素。 */
const PADDING = 6
/** 小地图能缩到的最小比例。 */
const MIN_ZOOM = 1e-4

export class XhDesignerMinimapElement extends XhReactiveElement {
  static override properties = {
    shapes: { attribute: false },
    bounds: { attribute: false },
    viewport: { attribute: false },
    canvasSize: { attribute: false },
    readonly: { converter: BOOLEAN_CONVERTER },
  }

  /** 要画的图形。 */
  declare shapes: readonly DesignerMinimapShape[] | undefined
  /** 内容范围（世界坐标），缺省取全部矩形图形的外包；路径伸出矩形之外时由设计器给出。 */
  declare bounds: Rect | undefined
  /** 画布当前的视口。 */
  declare viewport: Viewport | undefined
  /** 画布的屏幕尺寸，与 viewport 一起算出视口框；不给时不画视口框。 */
  declare canvasSize: Size | undefined
  /** 只读。小地图只做导航，只读时照常可用。 */
  declare readonly?: boolean

  #svg: SVGSVGElement | undefined
  #world: SVGGElement | undefined
  #frame: SVGRectElement | undefined
  #drawn: readonly DesignerMinimapShape[] | undefined
  #map: Viewport | undefined
  #dragging = false
  #session: { dispose: () => void } | undefined
  #resize: ResizeObserver | undefined
  /** ResizeObserver 记下的内容区尺寸；还没记下或收着（量出 0）时为 undefined。 */
  #size: Size | undefined

  constructor() {
    super()
    this.readonly = false
  }

  /** 接入：设为读屏隐藏的装饰，监听指针按下；盯自身尺寸，尺寸变了记下新尺寸并重渲染 */
  override connectedCallback(): void {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
    this.addEventListener('pointerdown', this.#onPointerDown)
    // 环境有 ResizeObserver 才盯尺寸
    if (typeof ResizeObserver === 'function') {
      this.#resize = new ResizeObserver((entries) => {
        const { width, height } = entries.at(-1)!.contentRect
        this.#size = width > 0 && height > 0 ? { width, height } : undefined
        this.requestUpdate()
      })
      this.#resize.observe(this)
    }
  }

  /** 断开：撤掉监听与观察器，结束进行中的拖动 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.removeEventListener('pointerdown', this.#onPointerDown)
    this.#resize?.disconnect()
    this.#resize = undefined
    this.#size = undefined
    this.#endDrag()
  }

  /** 渲染：算内容范围（宿主给的 bounds，没有就取全部矩形的并集）与此刻看得见的世界矩形；不在拖动时按「内容 + 可见区」适配到小地图尺寸；图形变了才重画；最后画视口框 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const { svg, world, frame } = this.#ensureParts()
    const shapes = this.shapes ?? []
    const content = this.bounds ?? unionRects(shapes.flatMap(shape => shape.kind === 'rect' ? [shape.rect] : []))
    this.toggleAttribute('data-empty', shapes.length === 0 || !content)
    const size = this.#size ?? { width: this.clientWidth, height: this.clientHeight }
    // 没有内容，或还没有尺寸：不画
    if (!content || size.width === 0 || size.height === 0)
      return
    const visible = this.viewport && this.canvasSize ? visibleWorldRect(this.viewport, this.canvasSize) : undefined
    // 拖动中沿用原来的映射，免得指针拖着时地图自己在动；其余时候重新适配
    if (!this.#dragging || !this.#map) {
      const fitted = unionRects(visible ? [content, visible] : [content])!
      this.#map = fitRect(fitted, size, { padding: PADDING, maxZoom: 1, limits: { min: MIN_ZOOM, max: 1 } })
    }
    const { x, y, zoom } = this.#map
    setAttribute(svg, 'viewBox', `0 0 ${size.width} ${size.height}`)
    setAttribute(world, 'transform', `translate(${x} ${y}) scale(${zoom})`)
    // 图形集合没变就不重画
    if (shapes !== this.#drawn) {
      this.#drawn = shapes
      this.#draw(world, shapes)
    }
    frame.style.display = visible ? '' : 'none'
    // 有可见区才画视口框
    if (visible) {
      setRect(frame, {
        x: visible.x * zoom + x,
        y: visible.y * zoom + y,
        width: visible.width * zoom,
        height: visible.height * zoom,
      })
    }
  }

  /** 建骨架（svg、图形组、视口框）；还在自己的子树里就复用 */
  #ensureParts(): { svg: SVGSVGElement, world: SVGGElement, frame: SVGRectElement } {
    // 骨架还在：复用
    if (this.#svg?.parentElement === this)
      return { svg: this.#svg, world: this.#world!, frame: this.#frame! }
    const doc = this.ownerDocument
    const svg = doc.createElementNS(SVG_NS, 'svg')
    const world = doc.createElementNS(SVG_NS, 'g')
    const frame = doc.createElementNS(SVG_NS, 'rect')
    svg.setAttribute(GEN_ATTR, '')
    svg.setAttribute('data-part', 'canvas')
    world.setAttribute('data-part', 'shapes')
    frame.setAttribute('data-part', 'frame')
    svg.append(frame, world)
    this.prepend(svg)
    this.#svg = svg
    this.#world = world
    this.#frame = frame
    this.#drawn = undefined
    return { svg, world, frame }
  }

  /** 按图形逐个改写已有的节点：种类相同的只改变了的属性，种类不同的换掉，多出来的删掉。 */
  #draw(world: SVGGElement, shapes: readonly DesignerMinimapShape[]): void {
    const doc = this.ownerDocument
    shapes.forEach((shape, index) => {
      const current = world.children[index]
      const tag = shape.kind === 'path' ? 'path' : 'rect'
      const element = current?.localName === tag ? current : doc.createElementNS(SVG_NS, tag)
      // 路径图形写路径；矩形图形写位置、大小与语气
      if (shape.kind === 'path') {
        setAttribute(element, 'data-part', 'path')
        setAttribute(element, 'd', shape.d)
      }
      else {
        setAttribute(element, 'data-part', 'rect')
        setAttribute(element, 'data-tone', shape.tone === 'muted' ? 'muted' : undefined)
        setRect(element as SVGRectElement, shape.rect)
      }
      // 新建的节点插到原位置前
      if (element !== current)
        world.insertBefore(element, current ?? null)
      // 种类不同被换下的旧节点移除
      if (current && element !== current)
        current.remove()
    })
    // 多出来的旧节点移除
    while (world.children.length > shapes.length)
      world.lastElementChild!.remove()
  }

  /** 屏幕坐标换算成世界坐标；还没有映射时为 undefined */
  #worldAt(clientX: number, clientY: number): Point | undefined {
    // 还没算出映射
    if (!this.#map)
      return undefined
    const box = this.getBoundingClientRect()
    return screenToWorld(this.#map, { x: clientX - box.left, y: clientY - box.top })
  }

  /** 请求把视口中心移到指针所指的世界位置（派发 navigate） */
  #navigate(clientX: number, clientY: number): void {
    const center = this.#worldAt(clientX, clientY)
    if (center)
      emitEvent(this, 'navigate', { center })
  }

  /** 结束拖动：释放指针会话，并让内容恢复按最新状态适配 */
  #endDrag(): void {
    this.#session?.dispose()
    this.#session = undefined
    // 本来就没在拖
    if (!this.#dragging)
      return
    this.#dragging = false
    this.requestUpdate()
  }

  /** 主键按下：先跳到按下处，再开始指针会话，拖动时持续跳转，松手或取消时结束 */
  readonly #onPointerDown = (event: PointerEvent): void => {
    // 非主键，或还没有映射：忽略
    if (event.button !== 0 || !this.#map)
      return
    event.preventDefault()
    this.#endDrag()
    this.#dragging = true
    this.#navigate(event.clientX, event.clientY)
    this.#session = createPointerSession({
      doc: resolveSessionDoc(this),
      pointerId: event.pointerId,
      onMove: ({ point }) => this.#navigate(point.clientX, point.clientY),
      onEnd: () => this.#endDrag(),
    })
  }
}

/** 把矩形的位置与大小写到 SVG 矩形上 */
function setRect(element: SVGRectElement, rect: Rect): void {
  setAttribute(element, 'x', String(rect.x))
  setAttribute(element, 'y', String(rect.y))
  setAttribute(element, 'width', String(rect.width))
  setAttribute(element, 'height', String(rect.height))
}

/** 值不同时才改写，undefined 时删掉。 */
function setAttribute(element: Element, name: string, value: string | undefined): void {
  // 没有值就去掉属性
  if (value === undefined)
    element.removeAttribute(name)
  else if (element.getAttribute(name) !== value)
    element.setAttribute(name, value)
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-minimap': XhDesignerMinimapElement
  }
}
