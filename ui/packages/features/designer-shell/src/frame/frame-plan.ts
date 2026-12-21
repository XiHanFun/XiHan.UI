/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 外框的排版：这一轮各位置显示哪些区、三栏各翻开哪一页、画布浮动件落在哪个角，栏的大小换算，以及分隔条的结构。

import type { XhSplitterElement } from '@xihan-ui/web-components/define'
import type { Parts, RegionParts } from './frame-parts'
import type { DesignerLayoutDock, DesignerLayoutPolicy, ResolvedDesignerLayout } from './layout'
import type { DesignerFramePosition, DesignerFrameRegion } from './types'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { SCOPE } from './frame-parts'
import { DESIGNER_LAYOUT_DOCKS, designerDockPage } from './layout'

/** 一条分隔条调整的是什么：画布一列里某个中间区的高度（区名），或左右两栏、下栏的整栏大小。 */
export type FrameSplitterTarget = string | { readonly column: 'start' | 'end' | 'bottom' }

/** 外框搭的一条分隔条：各分隔条按顺序调整的对象。 */
export interface FrameSplitter {
  readonly element: XhSplitterElement
  readonly triggers: readonly FrameSplitterTarget[]
  /** 上次交给分隔条的文案（总名与各条的名字），没变不重设。 */
  names?: string
}

/** 分隔条里的一块面板：collapsed 的建出来就收着；fixed 的大小钉死（收成一行的下栏）。 */
export interface FramePanel {
  readonly node: HTMLElement
  readonly id: string
  readonly size: number
  readonly min: number
  readonly collapsible?: boolean
  readonly collapsed?: boolean
  readonly fixed?: boolean
}

/** 外框里的一条分隔条：所在分栏的方向与它的序号。 */
export interface FrameTriggerRef {
  readonly orientation: 'horizontal' | 'vertical'
  readonly index: number
}

export const DEFAULT_MIN_SIZE = 10
export const CENTER_MIN_SIZE = 20
/** 尺寸槽算出的下限变化不到这么多（百分比）时不重排。 */
export const MIN_SIZE_EPSILON = 0.5
/** 分隔条报来的大小不超过它就算在分隔条上收起了（百分比）。 */
export const COLLAPSED_SIZE = 0.01

/** 一轮排版：各位置此刻显示的区，docks 是三栏里的各页，pages 是三栏各翻开哪一页。 */
export interface Plan {
  readonly menubar: readonly DesignerFrameRegion[]
  readonly top: readonly DesignerFrameRegion[]
  readonly center: readonly DesignerFrameRegion[]
  readonly status: readonly DesignerFrameRegion[]
  readonly docks: Readonly<Record<DesignerLayoutDock, readonly DesignerFrameRegion[]>>
  readonly pages: Readonly<Record<DesignerLayoutDock, string | undefined>>
  readonly overlays: readonly DesignerFrameRegion[]
  readonly floating: readonly DesignerFrameRegion[]
}

/** 收成一行的一栏占的高度：边框盒加上下外边距；量不出来时为 0。 */
export function foldedDockHeight(dock: HTMLElement): number {
  const height = dock.offsetHeight
  // 没有高度（没渲染或被隐藏）：量不出，按 0 算
  if (height <= 0)
    return 0
  const style = dock.ownerDocument.defaultView?.getComputedStyle(dock)
  return height + (Number.parseFloat(style?.marginBlockStart ?? '') || 0) + (Number.parseFloat(style?.marginBlockEnd ?? '') || 0)
}

/** 上下排开的中间区的下限：缺省 10%，多到放不下时取等分。 */
export function stackMinSize(count: number): number {
  return Math.min(DEFAULT_MIN_SIZE, 100 / count)
}

/** 按比例归一到合计 100；归一后低于下限的区定在下限，其余区按比例分剩下的。 */
export function normalizeShares(raw: readonly number[], min: number): number[] {
  const fixed = new Set<number>()
  // 先按比例分；低于下限的钉在下限，剩下的空间再按比例分给其余区，直到没有新的低于下限的为止
  for (;;) {
    const room = 100 - fixed.size * min
    const free = raw.reduce((sum, value, index) => (fixed.has(index) ? sum : sum + value), 0)
    const shares = raw.map((value, index) => (fixed.has(index) ? min : free > 0 ? value / free * room : room / (raw.length - fixed.size)))
    const low = shares.findIndex((share, index) => !fixed.has(index) && share < min)
    // 没有再低于下限的了：定稿
    if (low < 0)
      return shares
    fixed.add(low)
  }
}

/** 保留三位小数，免得分隔条属性里出现过长的小数 */
function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

/**
 * 这一轮各位置显示的区：面板与画布浮动件按布局与宿主的管控显隐，窄屏时浮出的面板按停靠显示；三栏各翻开布局里记着的那一页；
 * 菜单栏与状态栏按 hasContent 看有没有内容。
 */
export function planFrame(regions: readonly DesignerFrameRegion[], layout: ResolvedDesignerLayout, policy: DesignerLayoutPolicy | undefined, narrow: boolean, hasContent: (name: string) => boolean): Plan {
  const byName = new Map(regions.map(region => [region.name, region]))
  const hidden = new Set(layout.hidden)
  const shown = (name: string): boolean => byName.has(name) && !hidden.has(name) && policy?.panels?.[name] !== 'hidden'
  const docks = {} as Record<DesignerLayoutDock, DesignerFrameRegion[]>
  const pages = {} as Record<DesignerLayoutDock, string | undefined>
  // 逐个停靠位：显示的面板（没被隐藏、宿主也没藏）按布局排；宽屏里浮出的面板不放进栏，窄屏没有小窗，照常按停靠显示
  for (const dock of DESIGNER_LAYOUT_DOCKS) {
    const visible = layout.docks[dock].filter(name => shown(name) && (narrow || !Object.hasOwn(layout.floating, name)))
    docks[dock] = visible.map(name => byName.get(name)!)
    pages[dock] = designerDockPage(layout, dock, visible)
  }
  const byPosition = (position: DesignerFramePosition): DesignerFrameRegion[] => regions.filter(region => region.position === position)
  return {
    menubar: byPosition('menubar').filter(region => hasContent(region.name)),
    top: byPosition('top'),
    center: byPosition('center'),
    status: byPosition('status').filter(region => hasContent(region.name)),
    docks,
    pages,
    overlays: byPosition('overlay').filter(region => shown(region.name)),
    floating: narrow ? [] : Object.keys(layout.floating).filter(shown).map(name => byName.get(name)!),
  }
}

/** 画布浮动件放进画布区的角上：作者在那个角上写的内容不动，隐藏的留在原处收起；没有画布区时收在状态栏里藏着。 */
export function placeOverlays(parts: Parts, plan: Plan, regions: readonly DesignerFrameRegion[], regionParts: ReadonlyMap<string, RegionParts>): void {
  const center = regions.find(region => region.position === 'center')
  const zones = center === undefined ? undefined : regionParts.get(center.name)?.zones
  const shown = new Set(plan.overlays.map(region => region.name))
  // 逐个画布浮动件
  for (const region of regions) {
    // 只处理画布浮动件
    if (region.position !== 'overlay')
      continue
    const element = regionParts.get(region.name)!.element
    element.setAttribute('data-position', 'overlay')
    const zone = zones?.[region.anchor ?? 'bottom-end']
    const target = zone ?? parts.status
    // 目标是画布区里对应的角；没有画布区就收在状态栏里藏着
    if (element.parentElement !== target)
      target.append(element)
    element.hidden = !shown.has(region.name) || zone === undefined
  }
}

/**
 * 两块以上面板的 <xh-splitter> 的结构：panels 按面板顺序，面板之间各一条分隔条；dir 交给分隔条换算左右键与指针位移的正负。
 * collapsible 的面板在分隔条上双击或按 Enter 收起与展开，fixed 的面板大小钉死。
 */
export function createSplitter(doc: Document, orientation: 'horizontal' | 'vertical', dir: 'ltr' | 'rtl', panels: readonly FramePanel[]): XhSplitterElement {
  const children: HTMLElement[] = []
  panels.forEach((panel, index) => {
    // 面板之间各插一条分隔触发器
    if (index > 0)
      children.push(createAuthoredElement(doc, 'div', { 'data-xh-part': 'resize-trigger', 'index': index - 1 }))
    children.push(createAuthoredElement(doc, 'div', { 'data-xh-part': 'panel', 'index': index }, [panel.node]))
  })
  return createAuthoredElement(doc, 'xh-splitter', {
    'orientation': orientation,
    'dir': dir,
    'default-sizes': panels.map(panel => round(panel.size)).join(','),
    'panels': JSON.stringify(panels.map(panel => ({
      id: panel.id,
      min: round(panel.min),
      ...(panel.fixed ? { max: round(panel.size) } : {}),
      ...(panel.collapsible ? { collapsible: true } : {}),
    }))),
    'data-scope': SCOPE,
    'data-part': 'splitter',
    'data-orientation': orientation,
  }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, children)]) as XhSplitterElement
}
