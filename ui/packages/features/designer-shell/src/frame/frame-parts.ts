/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 外框生成的结构：骨架、各区与卡片的面板头、窄屏的抽屉，以及菜单栏、状态栏的分段与画布区上浮动条的落点。

import type { XhDrawerElement } from '@xihan-ui/web-components/define'
import type { DesignerLayoutDock } from './layout'
import type { DesignerFrameOverlayAnchor, DesignerFramePosition, DesignerFrameRegion } from './types'
import { createAuthoredElement, createGeneratedElement, setAttributes } from '@xihan-ui/web-components/authoring'
import { DESIGNER_LAYOUT_DOCKS, isDesignerDockRegion } from './layout'

/** 外框生成的结构都带这个 data-scope，样式只认它，不碰区里的作者内容。 */
export const SCOPE = 'designer-frame'

/** 菜单栏与状态栏的分段：作者内容写 slot="<区名>-<段名>"，只写 slot="<区名>" 的放进第一个缺省段。 */
export const ZONES: Readonly<Partial<Record<DesignerFramePosition, readonly string[]>>> = {
  menubar: ['start', 'center', 'end'],
  status: ['start', 'end'],
}

/** 只写区名的作者内容放进哪一段。 */
export const DEFAULT_ZONE: Readonly<Partial<Record<DesignerFramePosition, string>>> = { menubar: 'start', status: 'start' }

/** 分段的两条：按内容显示，两段都空时收起。 */
export type ZonedPosition = 'menubar' | 'status'
export const ZONED_POSITIONS: readonly ZonedPosition[] = ['menubar', 'status']

/** 画布区上浮动条的落点：作者内容写 slot="<中间区名>-<落点>"，画布浮动件也落在这里。 */
export const OVERLAYS: readonly DesignerFrameOverlayAnchor[] = ['top-start', 'top-end', 'bottom-start', 'bottom-end', 'end']

/** 窄屏时收进抽屉的两侧。 */
export type DrawerPosition = 'start' | 'end'

/** 窄屏时一侧的抽屉：抽屉元素与放区的正文。 */
export interface FrameDrawer {
  readonly element: XhDrawerElement
  readonly content: HTMLElement
  readonly body: HTMLElement
}

export interface Parts {
  readonly menubar: HTMLElement
  readonly top: HTMLElement
  readonly body: HTMLElement
  readonly status: HTMLElement
  /** 量尺寸槽用的隐形块：左右与下方的下限，以及面板头的高度。 */
  readonly probes: Readonly<Record<DesignerLayoutDock, HTMLElement>> & { readonly folded: HTMLElement }
  /** 拖面板时盖在三栏与画布上的落点层，里面画停靠条与插入线。 */
  readonly drop: HTMLElement
  readonly dropLine: HTMLElement
  readonly floats: HTMLElement
  /** 面板「更多」菜单的宿主：不放在面板里，面板换栏、浮出时菜单不随着搬动。 */
  readonly menus: HTMLElement
  /** 此刻没有对应区的作者内容收在这里藏着，区再登记时领走。 */
  readonly parked: HTMLElement
}

/** 一个区的容器与它生成的部件。 */
export interface RegionParts {
  readonly element: HTMLElement
  /** 作者内容放进哪里：卡片放在 panel-body，其余放在区本身。 */
  readonly content: HTMLElement
  /** 状态栏的分段，画布区的浮动条落点，卡片的操作区。 */
  readonly zones: Readonly<Record<string, HTMLElement>>
  readonly card?: CardParts
  /** 菜单栏最右端的关闭钮。 */
  readonly close?: HTMLButtonElement
  /** 区结构的签名：种类与是不是卡片变了就重建。 */
  readonly signature: string
}

/** 卡片的面板头。 */
export interface CardParts {
  readonly header: HTMLElement
  readonly heading: HTMLElement
  readonly title: HTMLElement
  readonly subtitle: HTMLElement
  readonly actions: HTMLElement
  readonly help: HTMLElement & { disabled?: boolean }
  readonly helpTrigger: HTMLElement
  readonly helpContent: HTMLElement
  readonly minimize: HTMLButtonElement
  readonly menuTrigger: HTMLButtonElement
  readonly close: HTMLButtonElement
}

/** 外框的骨架：菜单栏、工具栏、中间一行、状态栏，量尺寸槽的隐形块，落点层，小窗、菜单与停放处，依次追加到 host 里。 */
export function createFrameParts(host: HTMLElement): Parts {
  const doc = host.ownerDocument
  const menubar = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'menubar' })
  const top = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'top' })
  const body = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'body' })
  const status = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'status' })
  const probe = (position: DesignerLayoutDock): HTMLElement => createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'probe', 'data-position': position, 'aria-hidden': 'true' })
  const foldedProbe = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'region', 'data-card': '', 'data-minimized': '', 'data-probe': '' }, [
    createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-header' }, [
      createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-heading' }, [
        createGeneratedElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'panel-title' }, [' ']),
      ]),
      createGeneratedElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'panel-close' }),
    ]),
  ])
  const probes = { start: probe('start'), end: probe('end'), bottom: probe('bottom'), folded: foldedProbe }
  const probeBox = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'probes', 'aria-hidden': 'true' }, Object.values(probes))
  const dropLine = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'drop-line' })
  const drop = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'drop', 'aria-hidden': 'true' }, [
    ...DESIGNER_LAYOUT_DOCKS.map(dock => createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'drop-edge', 'data-dock': dock })),
    dropLine,
  ])
  const floats = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'floats' })
  const menus = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'menus' })
  const parked = createGeneratedElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'parked', 'hidden': '' })
  host.append(menubar, top, body, status, probeBox, drop, floats, menus, parked)
  return { menubar, top, body, status, probes, drop, dropLine, floats, menus, parked }
}

/** 一侧的抽屉：局部、非模态，Esc 收起；抽屉自己收起时调 onClose。 */
export function createDrawerParts(doc: Document, placement: 'left' | 'right', onClose: () => void): FrameDrawer {
  const body = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'drawer-body' })
  const content = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [body])
  const element = createAuthoredElement(doc, 'xh-drawer', {
    'contained': '',
    'modal': 'false',
    'close-on-interact-outside': 'false',
    'size': 'md',
    'placement': placement,
  }, [
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [content]),
    ]),
  ]) as XhDrawerElement
  // 只认抽屉自己的开合；区里的提示、下拉等冒泡上来的 open-change 照常往外传
  element.addEventListener('open-change', (event) => {
    // 只认抽屉自己的开合：别处冒上来的 open-change 照常往外传
    if (event.target !== element)
      return
    event.stopPropagation()
    // 抽屉收起了：通知外框同步状态
    if (!(event as CustomEvent<{ open: boolean }>).detail.open)
      onClose()
  })
  return { element, content, body }
}

/** 区的种类：能停靠的面板不论停在哪一栏都是同一种，换栏不重建。 */
export function regionKindOf(region: DesignerFrameRegion): string {
  return isDesignerDockRegion(region) ? 'dock' : region.position
}

/**
 * 一个区的结构：卡片带面板头，状态栏分段，画布区带浮动条的落点，菜单栏最右端带关闭钮。
 * nextTitleId 只在建卡片时取一次，给面板标题的 id。
 */
export function createRegionParts(doc: Document, region: DesignerFrameRegion, nextTitleId: () => string): RegionParts {
  const card = isDesignerDockRegion(region) && region.title !== undefined
  const center = region.position === 'center'
  const signature = `${regionKindOf(region)}:${card}`
  const element = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'region', 'data-region': region.name })
  const zoneNames = ZONES[region.position] ?? []
  const zones: Record<string, HTMLElement> = {}
  // 按位置给这个区建各个段
  for (const zone of zoneNames)
    zones[zone] = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'zone', 'data-zone': zone })
  // 画布区：再为各个角上的浮动件建落点
  if (center) {
    for (const overlay of OVERLAYS)
      zones[overlay] = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'overlay', 'data-overlay': overlay })
  }
  // 不是卡片的区：段直接放进区容器
  if (!card) {
    element.append(...Object.values(zones))
    // 只有菜单栏带关闭钮，其余区到此为止
    if (region.position !== 'menubar')
      return { element, content: element, zones, signature }
    // 菜单栏最右端的关闭钮，排在行尾一段后面
    const close = createAuthoredElement(doc, 'button', { 'data-scope': SCOPE, 'data-part': 'menubar-close', 'type': 'button', 'hidden': '' }) as HTMLButtonElement
    element.append(close)
    return { element, content: element, zones, signature, close }
  }
  const titleId = nextTitleId()
  const title = createAuthoredElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'panel-title', 'id': titleId })
  const subtitle = createAuthoredElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'panel-subtitle' })
  const actions = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-actions' })
  const helpTrigger = createAuthoredElement(doc, 'button', { 'data-xh-part': 'trigger', 'type': 'button' })
  const helpContent = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' })
  const help = createAuthoredElement(doc, 'xh-tooltip', { 'placement': 'bottom-end', 'size': 'sm', 'data-scope': SCOPE, 'data-part': 'panel-help-tip' }, [
    helpTrigger,
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [helpContent]),
  ])
  const minimize = createAuthoredElement(doc, 'button', { 'type': 'button', 'data-scope': SCOPE, 'data-part': 'panel-minimize' }) as HTMLButtonElement
  const menuTrigger = createAuthoredElement(doc, 'button', { 'type': 'button', 'aria-haspopup': 'menu', 'data-scope': SCOPE, 'data-part': 'panel-menu-trigger' }) as HTMLButtonElement
  const close = createAuthoredElement(doc, 'button', { 'type': 'button', 'data-scope': SCOPE, 'data-part': 'panel-close' }) as HTMLButtonElement
  const heading = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-heading' }, [title, subtitle])
  const header = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-header' }, [
    heading,
    actions,
    help,
    minimize,
    menuTrigger,
    close,
  ])
  const body = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'panel-body' })
  setAttributes(element, { 'data-card': '', 'role': 'region', 'aria-labelledby': titleId })
  element.append(header, body)
  return { element, content: body, zones: { actions }, signature, card: { header, heading, title, subtitle, actions, help, helpTrigger, helpContent, minimize, menuTrigger, close } }
}
