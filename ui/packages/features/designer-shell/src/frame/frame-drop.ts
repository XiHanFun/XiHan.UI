/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 拖面板：交给放置目标的数据、指针下的落点、落点改不改布局，以及落点层上的停靠条、插入线与落位框。

import type { DockParts } from './frame-dock'
import type { Parts } from './frame-parts'
import type { Plan } from './frame-plan'
import type { DesignerLayoutDock, DesignerLayoutRect, DesignerPanelAbilities, ResolvedDesignerLayout } from './layout'
import { setAttributes } from '@xihan-ui/web-components/authoring'
import { clampFloat } from './frame-float'
import { DESIGNER_LAYOUT_DOCKS, designerPanelDock } from './layout'

/** 拖面板时交给放置目标的数据。 */
export interface PanelDragPayload {
  readonly kind: 'designer-panel'
  /** 发起拖动的外框：只认自己的面板。 */
  readonly frame: HTMLElement
  readonly id: string
  /** 按下处离小窗左上角的距离（像素），浮出时小窗按它落位。 */
  readonly grab: { readonly x: number, readonly y: number }
  readonly size: { readonly width: number, readonly height: number }
}

/** 落点提示的位置（视口坐标）。 */
interface DropLine {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** 停在一栏里的落点画成什么：tab 是两枚选项卡之间的插入线，dock 是框住整栏，edge 是点亮空栏那一侧的停靠条。 */
type DropMark = 'tab' | 'dock' | 'edge'

/** 拖面板时指针下的落点；index 是停进那一栏以后在选项卡里的先后。 */
export type PanelDrop
  = | { readonly kind: 'dock', readonly dock: DesignerLayoutDock, readonly index: number, readonly mark: DropMark, readonly line: DropLine }
    | { readonly kind: 'float', readonly rect: DesignerLayoutRect }

/** 量落点要用的：外框 frame、它生成的部件与三栏的面板，拖着的那块面板能做的事，以及此刻的布局与排版。 */
export interface DropContext {
  readonly frame: HTMLElement
  readonly parts: Parts
  readonly docks: Readonly<Record<DesignerLayoutDock, DockParts>>
  readonly abilities: DesignerPanelAbilities | undefined
  readonly layout: ResolvedDesignerLayout
  readonly plan: Plan
  readonly rtl: boolean
}

/** 点在不在矩形里。 */
function within(rect: { left: number, top: number, right: number, bottom: number }, x: number, y: number): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

/** 矩形换成落点提示的位置 */
function lineOf(rect: { left: number, top: number, width: number, height: number }): DropLine {
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
}

/**
 * 指针在一栏的选项卡行上：插在哪两枚选项卡之间，按各枚的中线算；返回插进布局里的先后与插入线的位置。
 * 拖着的那一枚自己不算；都没越过就排在最后一枚看得见的后面。
 */
function tabDropAt(x: number, bar: DOMRect, dock: DesignerLayoutDock, id: string, context: DropContext): { readonly index: number, readonly line: DropLine } {
  const { layout, plan, rtl } = context
  const { pages } = context.docks[dock]
  const rest = layout.docks[dock].filter(item => item !== id)
  let index = rest.length
  let edge = rtl ? bar.right : bar.left
  // 按先后逐枚看：指针还没越过它的中线，就插在它前面
  for (const region of plan.docks[dock].filter(item => item.name !== id)) {
    const box = pages.get(region.name)?.trigger.getBoundingClientRect()
    // 没画选项卡行（单块没有标题的区）
    if (!box)
      continue
    const middle = box.left + box.width / 2
    // 插在它前面：线画在它的起始边
    if (rtl ? x > middle : x < middle)
      return { index: rest.indexOf(region.name), line: { left: rtl ? box.right : box.left, top: bar.top, width: 0, height: bar.height } }
    index = rest.indexOf(region.name) + 1
    edge = rtl ? box.left : box.right
  }
  return { index, line: { left: Math.min(Math.max(edge, bar.left), bar.right), top: bar.top, width: 0, height: bar.height } }
}

/** 拖面板时指针下的落点：某一栏的选项卡之间，某一栏的正文上（并进它的选项卡），空栏那一侧的停靠条，或画布上（浮出）。 */
export function dropAt(point: { x: number, y: number }, payload: PanelDragPayload, context: DropContext): PanelDrop | undefined {
  const { frame, parts, abilities, layout, plan } = context
  // 外框还没算出能力：不认任何落点
  if (!abilities)
    return undefined
  const body = parts.body.getBoundingClientRect()
  // 允许移动且指针在外框主体里：依次看各栏的面板与空栏那一侧的停靠条
  if (abilities.movable && within(body, point.x, point.y)) {
    for (const dock of DESIGNER_LAYOUT_DOCKS) {
      const { stack, bar } = context.docks[dock]
      const rest = layout.docks[dock].filter(id => id !== payload.id)
      const rect = plan.docks[dock].length > 0 ? stack.getBoundingClientRect() : undefined
      // 这一栏空着，或在分隔条上收起了：看它那一侧的停靠条；条的位置与粗细由样式定（逻辑属性，从右往左写时左右自动对调），这里只量它
      if (!rect || rect.width === 0 || rect.height === 0) {
        const edge = parts.drop.querySelector<HTMLElement>(`[data-part="drop-edge"][data-dock="${dock}"]`)!.getBoundingClientRect()
        // 停靠条没有大小（没画出来）时不认
        if (edge.width > 0 && edge.height > 0 && within(edge, point.x, point.y))
          return { kind: 'dock', dock, index: rest.length, mark: 'edge', line: lineOf(edge) }
        continue
      }
      // 指针不在这一栏里
      if (!within(rect, point.x, point.y))
        continue
      const row = bar.getBoundingClientRect()
      // 在选项卡行上：插在两枚选项卡之间
      if (row.height > 0 && within(row, point.x, point.y))
        return { kind: 'dock', dock, mark: 'tab', ...tabDropAt(point.x, row, dock, payload.id, context) }
      // 在正文上：并进这一栏，排在最后；本来就停在这一栏的留在原位
      const at = layout.docks[dock].indexOf(payload.id)
      return { kind: 'dock', dock, index: at < 0 ? rest.length : at, mark: 'dock', line: lineOf(rect) }
    }
  }
  // 允许浮出且指针在主体里：落成浮出框，位置按抓取点对齐并限制在外框内
  if (abilities.floatable && within(body, point.x, point.y)) {
    const box = frame.getBoundingClientRect()
    const rect = clampFloat(frame, { x: point.x - box.left - payload.grab.x, y: point.y - box.top - payload.grab.y, width: payload.size.width, height: payload.size.height })
    return { kind: 'float', rect }
  }
  return undefined
}

/** 这个落点会不会改布局：停回原处不算。 */
export function dropChanges(drop: PanelDrop, id: string, layout: ResolvedDesignerLayout): boolean {
  // 浮出一定会改变布局
  if (drop.kind === 'float')
    return true
  const current = designerPanelDock(layout, id)
  // 换了停靠位一定会改变布局；同一停靠位再看顺序有没有变
  if (current !== drop.dock)
    return true
  const rest = layout.docks[current].filter(item => item !== id)
  const next = [...rest.slice(0, drop.index), id, ...rest.slice(drop.index)]
  return next.join('\n') !== layout.docks[current].join('\n')
}

/**
 * 盖上落点层，按指针下的落点点亮停靠条或画出插入线、落位框，返回会改布局的落点。
 * floating 为 true 时拖的是小窗：只认停靠处，停回原处也算（吸回）。
 */
export function showDrop(point: { x: number, y: number }, payload: PanelDragPayload, floating: boolean, context: DropContext): PanelDrop | undefined {
  const { frame, parts } = context
  const body = parts.body.getBoundingClientRect()
  const box = frame.getBoundingClientRect()
  setAttributes(parts.drop, { style: `inset-block-start: ${Math.round(body.top - box.top)}px; block-size: ${Math.round(body.height)}px` })
  frame.toggleAttribute('data-panel-drag', true)
  const found = dropAt(point, payload, context)
  const drop = floating && found?.kind === 'float' ? undefined : found
  const changes = drop !== undefined && (floating || dropChanges(drop, payload.id, context.layout))
  // 只点亮指针命中的那条停靠条（且这次落点会改布局）
  for (const edge of parts.drop.querySelectorAll<HTMLElement>('[data-part="drop-edge"]'))
    edge.toggleAttribute('data-active', changes && drop.kind === 'dock' && drop.mark === 'edge' && edge.getAttribute('data-dock') === drop.dock)
  // 选项卡之间的插入线、框住整栏或浮出框；停靠条已经点亮的不再画
  if (changes && !(drop.kind === 'dock' && drop.mark === 'edge')) {
    const rect = drop.kind === 'dock' ? drop.line : { left: box.left + drop.rect.x, top: box.top + drop.rect.y, width: drop.rect.width, height: drop.rect.height }
    setAttributes(parts.dropLine, {
      'data-kind': drop.kind === 'dock' ? drop.mark : 'float',
      'style': `left: ${Math.round(rect.left - box.left)}px; top: ${Math.round(rect.top - body.top)}px; width: ${Math.round(rect.width)}px; height: ${Math.round(rect.height)}px`,
    })
    parts.dropLine.hidden = false
  }
  // 没有要画的：藏起指示线
  else {
    parts.dropLine.hidden = true
  }
  return changes ? drop : undefined
}
