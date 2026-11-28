/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 卡片的面板头：分出面板头里的控件、操作区放不下时挪到另一行、操作区里收起的命令，以及「更多」菜单的各项。

import type { XhMenuElement } from '@xihan-ui/web-components/define'
import type { OverflowedCommand } from '../extensions/panel-actions-overflow'
import type { DesignerFrameTranslations } from '../translations'
import type { CardParts } from './frame-parts'
import type { Plan } from './frame-plan'
import type { DesignerLayoutDock, DesignerPanelAbilities, ResolvedDesignerLayout } from './layout'
import { panelActionsOverflow } from '../extensions/panel-actions-overflow'
import { designerPanelDock } from './layout'

/** 「更多」菜单里操作区命令的条目值前缀。 */
export const ACTION_PREFIX = 'action:'

export type MenuNode = NonNullable<XhMenuElement['collection']>[number]

/** 算「更多」菜单要的：这块面板能做的事，此刻的布局与排版，书写方向，是不是窄屏，以及操作区里收起的命令。 */
export interface PanelMenuState {
  readonly abilities: DesignerPanelAbilities | undefined
  readonly layout: ResolvedDesignerLayout
  readonly plan: Plan
  readonly rtl: boolean
  readonly narrow: boolean
  readonly overflowed: readonly OverflowedCommand[]
}

/** 事件来自面板头里的按钮、操作区或别的控件，而不是面板头本身。 */
export function fromControl(target: EventTarget | null, header: HTMLElement): boolean {
  for (let node = target instanceof Element ? target : null; node && node !== header; node = node.parentElement) {
    if (node.matches('button, a, input, select, textarea, [role="button"], [contenteditable], [data-part="panel-actions"], xh-menu'))
      return true
  }
  return false
}

/**
 * 操作区里有不会自己收起的作者内容（命令条以外的，如问题面板的严重程度开关）、和标题与面板头的钮挤一行放不下时，
 * 把操作区挪到面板头末尾另起一行；放得下了挪回标题后面。焦点在操作区里时挪完放回去。frame 是卡片所在的外框。
 */
export function fitActions(frame: HTMLElement, card: CardParts): void {
  const { header, heading, actions } = card
  const view = frame.ownerDocument.defaultView
  if (!view || !header.isConnected || header.clientWidth === 0)
    return
  const fixed = actions.hidden ? [] : Array.from(actions.children).filter((child): child is HTMLElement => child instanceof HTMLElement && !child.hidden && panelActionsOverflow(child) === undefined)
  let wrap = false
  if (fixed.length > 0) {
    const style = view.getComputedStyle(header)
    const gap = Number.parseFloat(style.columnGap) || 0
    const others = Array.from(header.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child !== heading && child !== actions && !child.hidden && view.getComputedStyle(child).display !== 'none')
    const room = header.clientWidth - (Number.parseFloat(style.paddingInlineStart) || 0) - (Number.parseFloat(style.paddingInlineEnd) || 0)
      - (Number.parseFloat(view.getComputedStyle(heading).minInlineSize) || 0)
      - others.reduce((sum, child) => sum + child.getBoundingClientRect().width, 0)
      - gap * (others.length + 1)
    const need = fixed.reduce((sum, child) => sum + child.getBoundingClientRect().width, 0) + (Number.parseFloat(view.getComputedStyle(actions).columnGap) || 0) * (fixed.length - 1)
    wrap = need > room + 0.5
  }
  if (header.hasAttribute('data-wrapped') === wrap)
    return
  const root = frame.getRootNode() as Document | ShadowRoot
  const focused = root.activeElement instanceof HTMLElement && actions.contains(root.activeElement) ? root.activeElement : undefined
  header.toggleAttribute('data-wrapped', wrap)
  if (wrap)
    header.append(actions)
  else
    heading.after(actions)
  if (focused?.isConnected && root.activeElement !== focused)
    focused.focus({ preventScroll: true })
}

/** 面板头操作区里收起来的命令。 */
export function overflowedActions(actions: HTMLElement | undefined): readonly OverflowedCommand[] {
  return actions ? Array.from(actions.children).flatMap(child => panelActionsOverflow(child)?.overflowed() ?? []) : []
}

/** 「更多」菜单的各项：按此刻的布局与能做的事现算。 */
export function menuItems(name: string, state: PanelMenuState, t: DesignerFrameTranslations): MenuNode[] {
  const { abilities, layout } = state
  if (!abilities)
    return []
  const dock = designerPanelDock(layout, name)
  const floating = Object.hasOwn(layout.floating, name)
  const items: MenuNode[] = []
  const rtl = state.rtl
  if (abilities.movable && dock !== undefined && !state.narrow) {
    const targets: [DesignerLayoutDock, string][] = [['start', rtl ? t.moveRight : t.moveLeft], ['end', rtl ? t.moveLeft : t.moveRight], ['bottom', t.moveBottom]]
    for (const [target, label] of targets) {
      if (target !== dock || floating)
        items.push({ value: `move:${target}`, label })
    }
  }
  if (abilities.movable && dock !== undefined && !floating) {
    const visible = state.plan.docks[dock].map(region => region.name)
    const at = visible.indexOf(name)
    if (at > 0)
      items.push({ value: 'move:up', label: t.moveUp, ...(items.length > 0 ? { separatorBefore: true } : {}) })
    if (at >= 0 && at < visible.length - 1)
      items.push({ value: 'move:down', label: t.moveDown, ...(items.length > 0 && at === 0 ? { separatorBefore: true } : {}) })
  }
  const separate = items.length > 0
  let first = true
  const push = (item: MenuNode): void => {
    items.push(first && separate ? { ...item, separatorBefore: true } : item)
    first = false
  }
  if (abilities.floatable && !state.narrow)
    push(floating ? { value: 'dock', label: t.dock } : { value: 'float', label: t.float })
  if (abilities.minimizable && !floating)
    push(layout.minimized.includes(name) ? { value: 'expand', label: t.expand } : { value: 'minimize', label: t.minimize })
  if (abilities.closable)
    push({ value: 'hide', label: t.hide })
  // 操作区放不下的命令排在最前面，与布局的条目之间一条分隔线
  const actions = state.overflowed.map((action): MenuNode => ({ value: `${ACTION_PREFIX}${action.id}`, label: action.label, ...(action.disabled ? { disabled: true } : {}) }))
  if (actions.length === 0 || items.length === 0)
    return [...actions, ...items]
  return [...actions, { ...items[0]!, separatorBefore: true }, ...items.slice(1)]
}
