/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 浮出的面板：小窗的结构，按布局落位、刷新文案与形态，夹在外框里，以及浮出时缺省的位置与大小。

import type { IconRecord } from '@xihan-ui/core'
import type { XhFloatingPanelElement } from '@xihan-ui/web-components/define'
import type { DesignerFrameTranslations } from '../translations'
import type { DesignerLayoutPolicy, DesignerLayoutRect, ResolvedDesignerLayout } from './layout'
import type { DesignerFrameRegion } from './types'
import { createAuthoredElement, setAttributes, setText } from '@xihan-ui/web-components/authoring'
import { SCOPE } from './frame-parts'
import { designerPanelAbilities } from './layout'

/** 一块浮出的面板：小窗与它的各部件。 */
export interface FrameFloat {
  readonly element: XhFloatingPanelElement
  /** 小窗的标题栏：浮出时面板的帮助钮也放在这里。 */
  readonly header: HTMLElement
  readonly title: HTMLElement
  readonly icon: HTMLElement & { icon?: IconRecord }
  readonly body: HTMLElement
  readonly dock: HTMLButtonElement
  readonly minimize: HTMLButtonElement
  readonly restore: HTMLButtonElement
  readonly close: HTMLButtonElement
  readonly drag: HTMLButtonElement
}

/** 浮出的小窗缺省大小（像素），不超过外框的八成。 */
const FLOAT_WIDTH = 320
const FLOAT_HEIGHT = 360
/** 浮出时大小的下限：所在的一栏很小也要看得到内容。 */
const FLOAT_MIN_WIDTH = 280
const FLOAT_MIN_HEIGHT = 240
/** 小窗用键盘挪动、改尺之后多久派发一次 layout-change（毫秒）；拖标题栏挪的松手即派发。 */
export const FLOAT_SETTLE = 300
/** 小窗的改尺把手。 */
const RESIZE_EDGES = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'] as const

/** floating-panel 拖动起止时的指针位置。 */
export interface FloatDragPoint {
  readonly clientX: number
  readonly clientY: number
}

/** 夹在 min 与 max 之间；max 比 min 还小时以 min 为准 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** 一个小窗的结构：标题栏有图标、标题、拖动把手、停靠、收拢与关闭；八个改尺把手。建出来就开着。 */
export function createFloatParts(doc: Document, name: string): FrameFloat {
  const icon = createAuthoredElement(doc, 'xh-icon', { 'data-scope': SCOPE, 'data-part': 'float-icon' }) as HTMLElement & { icon?: IconRecord }
  const title = createAuthoredElement(doc, 'span', { 'data-xh-part': 'title' })
  const drag = createAuthoredElement(doc, 'button', { 'data-xh-part': 'drag-trigger', 'type': 'button' }) as HTMLButtonElement
  const dock = createAuthoredElement(doc, 'button', { 'type': 'button', 'data-scope': SCOPE, 'data-part': 'float-dock' }) as HTMLButtonElement
  const minimize = createAuthoredElement(doc, 'button', { 'data-xh-part': 'window-state-trigger', 'window-state': 'minimized', 'type': 'button' }) as HTMLButtonElement
  const restore = createAuthoredElement(doc, 'button', { 'data-xh-part': 'window-state-trigger', 'window-state': 'default', 'type': 'button' }) as HTMLButtonElement
  const close = createAuthoredElement(doc, 'button', { 'data-xh-part': 'close-trigger', 'type': 'button' }) as HTMLButtonElement
  const header = createAuthoredElement(doc, 'div', { 'data-xh-part': 'header' }, [icon, title, drag, dock, minimize, restore, close])
  const body = createAuthoredElement(doc, 'div', { 'data-xh-part': 'body' })
  const content = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [
    header,
    body,
    ...RESIZE_EDGES.map(edge => createAuthoredElement(doc, 'div', { 'data-xh-part': 'resize-trigger', edge })),
  ])
  const element = createAuthoredElement(doc, 'xh-floating-panel', {
    'data-scope': SCOPE,
    'data-part': 'float',
    'data-region': name,
    'min-size': '200,120',
  }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [content]),
    ]),
  ]) as XhFloatingPanelElement
  element.open = true
  return { element, header, title, icon, body, dock, minimize, restore, close, drag }
}

/** 小窗按布局落位：相对外框 frame 的坐标换成视口坐标。 */
export function placeFloats(frame: HTMLElement, layout: ResolvedDesignerLayout, floats: ReadonlyMap<string, FrameFloat>): void {
  // 没有小窗：不用落位
  if (floats.size === 0)
    return
  const box = frame.getBoundingClientRect()
  // 逐个小窗按布局里的矩形落位
  for (const [name, float] of floats) {
    const rect = layout.floating[name]
    // 布局里没有这块面板的矩形：跳过
    if (!rect)
      continue
    const position = { x: Math.round(box.left + rect.x), y: Math.round(box.top + rect.y) }
    const dimensions = { width: Math.round(rect.width), height: Math.round(rect.height) }
    // 位置变了才写
    if (float.element.position?.x !== position.x || float.element.position?.y !== position.y)
      float.element.position = position
    // 尺寸变了才写
    if (float.element.dimensions?.width !== dimensions.width || float.element.dimensions?.height !== dimensions.height)
      float.element.dimensions = dimensions
  }
}

/** 小窗的文案、图标与形态随布局刷新；regions 是这一轮浮着的面板。 */
export function paintFloats(regions: readonly DesignerFrameRegion[], floats: ReadonlyMap<string, FrameFloat>, layout: ResolvedDesignerLayout, policy: DesignerLayoutPolicy | undefined, t: DesignerFrameTranslations): void {
  // 逐个浮着的面板刷新它的小窗
  for (const region of regions) {
    const float = floats.get(region.name)
    // 这块面板的小窗还没建
    if (!float)
      continue
    const title = region.title ?? region.name
    setText(float.title, title)
    float.icon.icon = region.icon
    float.icon.hidden = region.icon === undefined
    const abilities = designerPanelAbilities(region, policy)
    const minimized = layout.minimized.includes(region.name)
    float.element.windowState = minimized ? 'minimized' : 'default'
    float.minimize.hidden = minimized || !abilities.minimizable
    float.restore.hidden = !minimized
    float.close.hidden = !abilities.closable
    float.dock.hidden = !abilities.floatable
    setAttributes(float.dock, { 'aria-label': t.dockPanel(title) })
    setAttributes(float.minimize, { 'aria-label': t.minimizePanel(title) })
    setAttributes(float.restore, { 'aria-label': t.expandPanel(title) })
    setAttributes(float.close, { 'aria-label': t.closePanel(title) })
  }
}

/** 小窗夹在外框 frame 里：大小不超过外框，整块都在框内。外框量不出大小时原样返回。 */
export function clampFloat(frame: HTMLElement, rect: DesignerLayoutRect): DesignerLayoutRect {
  const box = frame.getBoundingClientRect()
  // 外框量不出大小（还没布局或被隐藏）：原样返回
  if (box.width <= 0 || box.height <= 0)
    return rect
  const width = Math.min(rect.width, box.width)
  const height = Math.min(rect.height, box.height)
  return { x: Math.round(clamp(rect.x, 0, box.width - width)), y: Math.round(clamp(rect.y, 0, box.height - height)), width: Math.round(width), height: Math.round(height) }
}

/** 浮出时小窗的大小：取它所在一栏此刻的大小，不小于看得到内容的下限，不超过外框八成；dockElement 量不出时取缺省大小。 */
export function floatSize(frame: HTMLElement, dockElement: HTMLElement | undefined): { readonly width: number, readonly height: number } {
  const box = frame.getBoundingClientRect()
  const dock = dockElement?.getBoundingClientRect()
  const maxWidth = box.width > 0 ? box.width * 0.8 : FLOAT_WIDTH
  const maxHeight = box.height > 0 ? box.height * 0.8 : FLOAT_HEIGHT
  return {
    width: Math.min(Math.max(dock && dock.width > 0 ? dock.width : FLOAT_WIDTH, FLOAT_MIN_WIDTH), maxWidth),
    height: Math.min(Math.max(dock && dock.height > 0 ? dock.height : FLOAT_HEIGHT, FLOAT_MIN_HEIGHT), maxHeight),
  }
}

/** 浮出时缺省的小窗：大小见 floatSize，放在中间一行 bodyElement 的中央。 */
export function defaultFloatRect(frame: HTMLElement, dockElement: HTMLElement | undefined, bodyElement: HTMLElement | undefined): DesignerLayoutRect {
  const box = frame.getBoundingClientRect()
  const { width, height } = floatSize(frame, dockElement)
  const body = bodyElement?.getBoundingClientRect()
  const x = body && body.width > 0 ? body.left - box.left + (body.width - width) / 2 : 0
  const y = body && body.height > 0 ? body.top - box.top + (body.height - height) / 2 : 0
  return { x, y, width, height }
}
