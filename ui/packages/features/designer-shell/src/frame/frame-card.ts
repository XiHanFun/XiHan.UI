/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 面板的操作钮：分出选项卡行里的控件、副标题与操作区放在选项卡行还是正文上面一行、操作区里收起的命令，以及「更多」菜单的各项。

import type { XhMenuElement } from '@xihan-ui/web-components/define'
import type { OverflowedCommand } from '../extensions/panel-actions-overflow'
import type { DesignerFrameTranslations } from '../translations'
import type { DockParts } from './frame-dock'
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
  /** 下栏此刻能收成选项卡一行：停在里面的面板都允许收起。 */
  readonly foldable: boolean
  readonly overflowed: readonly OverflowedCommand[]
}

/** 事件来自选项卡行里的按钮、操作区或别的控件，而不是这一行的空白处。 */
export function fromControl(target: EventTarget | null, bar: HTMLElement): boolean {
  // 从事件目标沿祖先往上找，到选项卡行为止：中途遇到按钮、链接、表单控件、操作区或菜单就算来自控件
  for (let node = target instanceof Element ? target : null; node && node !== bar; node = node.parentElement) {
    if (node.matches('button, a, input, select, textarea, [role="button"], [contenteditable], [data-part="panel-actions"], xh-menu'))
      return true
  }
  return false
}

/** 在 change 里挪动节点；焦点在 node 里、挪完丢了就放回原来的元素。frame 是所在的外框。 */
function keepFocus(frame: HTMLElement, node: HTMLElement, change: () => void): void {
  const root = frame.getRootNode() as Document | ShadowRoot
  const focused = root.activeElement instanceof HTMLElement && node.contains(root.activeElement) ? root.activeElement : undefined
  change()
  // 焦点元素还在文档里但丢了焦点：还回去
  if (focused?.isConnected && root.activeElement !== focused)
    focused.focus({ preventScroll: true })
}

/**
 * 副标题与操作区放在哪里：浮出时都在正文上面一行；停靠时副标题在选项卡行，操作区缺省也在选项卡行，
 * 放不下（data-wrapped）时在正文上面一行。那一行空着就收起。
 */
export function placeCard(frame: HTMLElement, card: CardParts, floating: boolean): void {
  const { header, subtitle, actions, tools, help } = card
  // 浮出：两样都在正文上面一行
  if (floating) {
    header.removeAttribute('data-wrapped')
    // 还没搬过来的才搬
    if (subtitle.parentElement !== header || actions.parentElement !== header)
      keepFocus(frame, actions, () => header.append(subtitle, actions))
    header.hidden = subtitle.hidden && actions.hidden
    return
  }
  // 停靠：副标题回到选项卡行的最前
  if (subtitle.parentElement !== tools)
    tools.prepend(subtitle)
  // 浮出时帮助钮在小窗的标题栏上，停靠时放回来
  if (help.parentElement !== tools)
    tools.insertBefore(help, card.minimize)
  const wrapped = header.hasAttribute('data-wrapped')
  const home = wrapped ? header : tools
  // 操作区不在该在的地方：挪过去；在选项卡行里排在帮助钮前面
  if (actions.parentElement !== home)
    keepFocus(frame, actions, () => home.insertBefore(actions, wrapped ? null : help))
  header.hidden = !wrapped || actions.hidden
}

/**
 * 操作区里有不会自己收起的作者内容（命令条以外的，如问题面板的严重程度开关）、和选项卡挤一行放不下时，
 * 操作区挪到正文上面另起一行；放得下了挪回选项卡行。只量翻开的那一页，别的页等翻开再量。
 */
export function fitActions(frame: HTMLElement, dock: DockParts, card: CardParts): void {
  const { header, actions, tools } = card
  const { bar, list } = dock
  const view = frame.ownerDocument.defaultView
  // 没有窗口、这一页没翻开、选项卡行没挂上或还没有宽度（尚未布局）：不量
  if (!view || tools.hidden || tools.parentElement !== bar || !bar.isConnected || bar.clientWidth === 0)
    return
  // 只算操作区里不会自己收起的作者内容；命令条会把放不下的收进「更多」，不算
  const fixed = actions.hidden ? [] : Array.from(actions.children).filter((child): child is HTMLElement => child instanceof HTMLElement && !child.hidden && panelActionsOverflow(child) === undefined)
  let wrapped = false
  // 有这类内容才需要量：选项卡行去掉内边距、各选项卡与其余操作钮，剩下的宽度放不下就要换行
  if (fixed.length > 0) {
    const gapOf = (element: HTMLElement): number => Number.parseFloat(view.getComputedStyle(element).columnGap) || 0
    const widthOf = (nodes: readonly Element[], gap: number): number => nodes.reduce((sum, node) => sum + node.getBoundingClientRect().width, 0) + gap * Math.max(nodes.length - 1, 0)
    const style = view.getComputedStyle(bar)
    const shown = Array.from(tools.children).filter(child => child !== actions && child !== card.subtitle && !(child as HTMLElement).hidden)
    const others = shown.map(child => view.getComputedStyle(child).display === 'contents' ? child.firstElementChild! : child)
    const room = bar.clientWidth - (Number.parseFloat(style.paddingInlineStart) || 0) - (Number.parseFloat(style.paddingInlineEnd) || 0)
      - widthOf(Array.from(list.querySelectorAll(':scope > [data-xh-part="trigger"]')), gapOf(list)) - gapOf(bar)
      - widthOf(others, gapOf(tools)) - (others.length > 0 ? gapOf(tools) : 0)
    wrapped = widthOf(fixed, gapOf(actions)) > room + 0.5
  }
  // 换不换行的状态没变：不动 DOM
  if (header.hasAttribute('data-wrapped') === wrapped)
    return
  header.toggleAttribute('data-wrapped', wrapped)
  placeCard(frame, card, false)
}

/** 操作区里收起来的命令。 */
export function overflowedActions(actions: HTMLElement | undefined): readonly OverflowedCommand[] {
  return actions ? Array.from(actions.children).flatMap(child => panelActionsOverflow(child)?.overflowed() ?? []) : []
}

/** 「更多」菜单的各项：按此刻的布局与能做的事现算。 */
export function menuItems(name: string, state: PanelMenuState, t: DesignerFrameTranslations): MenuNode[] {
  const { abilities, layout } = state
  // 外框还没算出能力：没有菜单项
  if (!abilities)
    return []
  const dock = designerPanelDock(layout, name)
  const floating = Object.hasOwn(layout.floating, name)
  const items: MenuNode[] = []
  const rtl = state.rtl
  // 允许移动、有停靠位且不是窄屏：列出可换去的停靠位（当前所在的不列；已浮出的面板哪边都可以回去，全列）
  if (abilities.movable && dock !== undefined && !state.narrow) {
    const targets: [DesignerLayoutDock, string][] = [['start', rtl ? t.moveRight : t.moveLeft], ['end', rtl ? t.moveLeft : t.moveRight], ['bottom', t.moveBottom]]
    for (const [target, label] of targets) {
      if (target !== dock || floating)
        items.push({ value: `move:${target}`, label })
    }
  }
  // 允许移动、有停靠位且不是浮出：给出在同一栏里前移 / 后移
  if (abilities.movable && dock !== undefined && !floating) {
    const visible = state.plan.docks[dock].map(region => region.name)
    const at = visible.indexOf(name)
    // 不是第一枚选项卡才能前移
    if (at > 0)
      items.push({ value: 'move:up', label: t.moveUp, ...(items.length > 0 ? { separatorBefore: true } : {}) })
    // 不是最后一枚选项卡才能后移
    if (at >= 0 && at < visible.length - 1)
      items.push({ value: 'move:down', label: t.moveDown, ...(items.length > 0 && at === 0 ? { separatorBefore: true } : {}) })
  }
  const separate = items.length > 0
  let first = true
  const push = (item: MenuNode): void => {
    items.push(first && separate ? { ...item, separatorBefore: true } : item)
    first = false
  }
  // 允许浮出且不是窄屏：已浮出给「停靠」，否则给「浮出」
  if (abilities.floatable && !state.narrow)
    push(floating ? { value: 'dock', label: t.dock } : { value: 'float', label: t.float })
  // 停在下栏、下栏能收成一行：收着给「展开」，否则给「收起」
  if (state.foldable && dock === 'bottom' && !floating)
    push(layout.minimized.includes(name) ? { value: 'expand', label: t.expand } : { value: 'minimize', label: t.minimize })
  // 允许关闭：给「隐藏」
  if (abilities.closable)
    push({ value: 'hide', label: t.hide })
  // 操作区放不下的命令排在最前面，与布局的条目之间一条分隔线
  const actions = state.overflowed.map((action): MenuNode => ({ value: `${ACTION_PREFIX}${action.id}`, label: action.label, ...(action.disabled ? { disabled: true } : {}) }))
  // 操作区放不下的命令排在最前，与布局条目之间画分隔线；任何一边为空就直接拼接
  if (actions.length === 0 || items.length === 0)
    return [...actions, ...items]
  return [...actions, { ...items[0]!, separatorBefore: true }, ...items.slice(1)]
}
