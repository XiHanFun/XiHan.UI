/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 拖面板：交给放置目标的数据、指针下的落点、落点改不改布局，以及落点层上的停靠条、插入线与浮出框。

import type { Parts, RegionParts } from './frame-parts'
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
  /** 按下处离卡片左上角的距离（像素），浮出时小窗按它落位。 */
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

/** 拖面板时指针下的落点。 */
export type PanelDrop
  = | { readonly kind: 'dock', readonly dock: DesignerLayoutDock, readonly index: number, readonly edge: boolean, readonly line: DropLine }
    | { readonly kind: 'float', readonly rect: DesignerLayoutRect }

/** 量落点要用的：外框 frame、它生成的部件与各区，拖着的那块面板能做的事，以及此刻的布局与排版。 */
export interface DropContext {
  readonly frame: HTMLElement
  readonly parts: Parts
  readonly regions: ReadonlyMap<string, RegionParts>
  readonly abilities: DesignerPanelAbilities | undefined
  readonly layout: ResolvedDesignerLayout
  readonly plan: Plan
}

/** 点在不在矩形里。 */
function within(rect: { left: number, top: number, right: number, bottom: number }, x: number, y: number): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

/** 拖面板时指针下的落点：靠外框左右与下边的停靠条、某一栏里两块面板之间，或画布上（浮出）。 */
export function dropAt(point: { x: number, y: number }, payload: PanelDragPayload, context: DropContext): PanelDrop | undefined {
  const { frame, parts, abilities, layout, plan } = context
  // 外框还没算出能力：不认任何落点
  if (!abilities)
    return undefined
  const body = parts.body.getBoundingClientRect()
  const append = (dock: DesignerLayoutDock): number => layout.docks[dock].filter(id => id !== payload.id).length
  // 允许移动且指针在外框主体里：依次看左右停靠条、各栏里面板之间的插入位置、底部停靠条
  if (abilities.movable && within(body, point.x, point.y)) {
    // 停靠条的位置与粗细由样式定（逻辑属性，从右往左写时左右自动对调），这里只量它
    const edgeOf = (dock: DesignerLayoutDock): DOMRect => parts.drop.querySelector<HTMLElement>(`[data-part="drop-edge"][data-dock="${dock}"]`)!.getBoundingClientRect()
    const strip = (dock: DesignerLayoutDock, edge: DOMRect): PanelDrop => ({ kind: 'dock', dock, index: append(dock), edge: true, line: { left: edge.left, top: edge.top, width: edge.width, height: edge.height } })
    // 左右停靠条：有宽度（没被隐藏）且指针在里面，就落到那一栏的末尾
    for (const dock of ['start', 'end'] as const) {
      const edge = edgeOf(dock)
      if (edge.width > 0 && within(edge, point.x, point.y))
        return strip(dock, edge)
    }
    // 各栏：没有面板的栏跳过；指针在栏的范围里就按各块面板的上下中线找插入位置
    for (const dock of DESIGNER_LAYOUT_DOCKS) {
      const regions = plan.docks[dock]
      // 这一栏当前没有显示的面板
      if (regions.length === 0)
        continue
      const stack = context.regions.get(regions[0]!.name)!.element.closest('[data-part="stack"]')
      const rect = stack?.getBoundingClientRect()
      // 指针不在这一栏里
      if (!rect || !within(rect, point.x, point.y))
        continue
      const rest = layout.docks[dock].filter(id => id !== payload.id)
      const visible = regions.filter(region => region.name !== payload.id)
      let index = rest.length
      let lineTop = rect.bottom
      // 指针在某块面板的上半部分就插在它前面（线画在它顶边）；都没命中就插在末尾（线画在栏底）
      for (const region of visible) {
        const box = context.regions.get(region.name)!.element.getBoundingClientRect()
        if (point.y < box.top + box.height / 2) {
          index = rest.indexOf(region.name)
          lineTop = box.top
          break
        }
      }
      return { kind: 'dock', dock, index, edge: false, line: { left: rect.left, top: lineTop, width: rect.width, height: 0 } }
    }
    const bottom = edgeOf('bottom')
    // 底部停靠条：有高度且指针在里面
    if (bottom.height > 0 && within(bottom, point.x, point.y))
      return strip('bottom', bottom)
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
 * 盖上落点层，按指针下的落点点亮停靠条或画出插入线、浮出框，返回会改布局的落点。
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
    edge.toggleAttribute('data-active', changes && drop.kind === 'dock' && drop.edge && edge.getAttribute('data-dock') === drop.dock)
  // 栏内插入线或浮出框：画一条线 / 框；停靠条已经点亮的不再画线
  if (changes && !(drop.kind === 'dock' && drop.edge)) {
    const rect = drop.kind === 'dock' ? drop.line : { left: box.left + drop.rect.x, top: box.top + drop.rect.y, width: drop.rect.width, height: drop.rect.height }
    setAttributes(parts.dropLine, {
      'data-kind': drop.kind,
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
