/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 一栏的面板：左、右、下三栏各一个，停在这一栏里的区都是它的选项卡，同时只翻开一页。
// 选项卡行右侧是翻开的那一页的操作钮；只有一块没标题的区时不画选项卡行，直接放进栏里。

import type { XhTabsElement } from '@xihan-ui/web-components/define'
import type { RegionParts } from './frame-parts'
import type { DesignerLayoutDock } from './layout'
import type { DesignerFrameRegion } from './types'
import { createAuthoredElement, setAttributes, setText } from '@xihan-ui/web-components/authoring'
import { SCOPE } from './frame-parts'

/** 一页选项卡：标签、标签上的文字，以及放这块面板的页面。 */
export interface DockPage {
  readonly trigger: HTMLButtonElement
  readonly label: HTMLElement
  readonly content: HTMLElement
}

/** 一栏的面板：stack 是放进分隔条或抽屉的容器，tabs 是选项卡，bar 是选项卡那一行，list 是其中的选项卡带，pages 按面板 id 记着各页。 */
export interface DockParts {
  readonly stack: HTMLElement
  readonly tabs: XhTabsElement
  readonly root: HTMLElement
  readonly bar: HTMLElement
  readonly list: HTMLElement
  /** 窄屏抽屉的关闭钮，排在选项卡行最后；宽屏藏着。 */
  readonly close: HTMLButtonElement
  readonly pages: Map<string, DockPage>
}

/** 建一栏的面板：选项卡行里依次是选项卡、放不下时的「更多选项卡」钮、各页的操作钮与抽屉的关闭钮，页面排在下面。 */
export function createDockParts(doc: Document, dock: DesignerLayoutDock): DockParts {
  const list = createAuthoredElement(doc, 'div', { 'data-xh-part': 'list' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'indicator' })])
  const more = createAuthoredElement(doc, 'button', { 'data-xh-part': 'overflow-trigger', 'type': 'button' }, [
    createAuthoredElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'tab-more-glyph', 'aria-hidden': 'true' }),
  ])
  const close = createAuthoredElement(doc, 'button', { 'type': 'button', 'data-scope': SCOPE, 'data-part': 'panel-close', 'hidden': '' }) as HTMLButtonElement
  const bar = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'tab-bar' }, [list, more, close])
  const root = createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [bar])
  const tabs = createAuthoredElement(doc, 'xh-tabs', { 'size': 'sm', 'data-scope': SCOPE, 'data-part': 'dock', 'data-dock': dock }, [root]) as XhTabsElement
  const stack = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'stack', 'data-position': dock })
  return { stack, tabs, root, bar, list, close, pages: new Map() }
}

/** 选项卡上的字：标题优先，其次标签，最后区名。 */
export function tabLabelOf(region: DesignerFrameRegion): string {
  return region.title ?? region.label ?? region.name
}

/** 这一栏要不要画选项卡行：只剩一块没有标题的区时不画，其余都画。 */
export function docksTabbed(regions: readonly DesignerFrameRegion[]): boolean {
  return regions.length > 1 || regions[0]?.title !== undefined
}

/** 建一页：标签是一颗按钮，页面里放这块面板；显示哪一页由选项卡按翻开的那一页定，这里不写 hidden（写了选项卡当成作者藏的，不去动它）。 */
function createPage(doc: Document, name: string): DockPage {
  const label = createAuthoredElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'tab-label' })
  const trigger = createAuthoredElement(doc, 'button', { 'data-xh-part': 'trigger', 'type': 'button', 'value': name }, [label]) as HTMLButtonElement
  const content = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content', 'value': name })
  return { trigger, label, content }
}

/** 把 node 放到 parent 里 previous 的后面（previous 为 null 即最前）；已经在那里就不动，免得白白断开重连。 */
function placeAfter(parent: HTMLElement, node: Element, previous: Element | null): void {
  const current = previous === null ? parent.firstElementChild : previous.nextElementSibling
  if (current !== node)
    parent.insertBefore(node, current)
}

/**
 * 按这一轮停在这一栏的面板增删、排好各页，并把面板与它的操作钮放进去。不在这一栏的页撤掉，里面的面板由外框另行安置。
 * 只剩一块没有标题的区时不要选项卡，直接放进 stack。
 */
export function syncDock(dock: DockParts, regions: readonly DesignerFrameRegion[], parts: ReadonlyMap<string, RegionParts>): void {
  const tabbed = docksTabbed(regions)
  const wanted = new Set(tabbed ? regions.map(region => region.name) : [])
  // 不再停在这一栏的页：标签与页面一起撤掉
  for (const [name, page] of [...dock.pages]) {
    // 还停在这一栏的留着
    if (wanted.has(name))
      continue
    page.trigger.remove()
    page.content.remove()
    dock.pages.delete(name)
  }
  // 它们的操作钮也撤下来；换去别的栏的由那一栏放好
  for (const [name, { card }] of parts) {
    if (card?.tools.parentElement === dock.bar && !wanted.has(name))
      card.tools.remove()
  }
  // 不画选项卡行：直接放那一块区，没有就空着
  if (!tabbed) {
    dock.stack.replaceChildren(...regions.map(region => parts.get(region.name)!.element))
    return
  }
  // 选项卡还没放进栏里（刚从单块无标题的样子换过来）
  if (dock.tabs.parentElement !== dock.stack)
    dock.stack.replaceChildren(dock.tabs)
  let trigger: Element | null = null
  let content: Element = dock.bar
  // 按布局里的先后逐页放：缺的页新建，次序不对的挪到上一页后面
  for (const region of regions) {
    let page = dock.pages.get(region.name)
    // 新停进来的面板
    if (!page) {
      page = createPage(dock.stack.ownerDocument, region.name)
      dock.pages.set(region.name, page)
    }
    placeAfter(dock.list, page.trigger, trigger)
    placeAfter(dock.root, page.content, content)
    trigger = page.trigger
    content = page.content
    const { element, card } = parts.get(region.name)!
    // 面板还没在这一页里：搬进来
    if (element.parentElement !== page.content)
      page.content.append(element)
    // 这块面板的操作钮排在选项卡行的后面；没有标题的区没有操作钮
    if (card && card.tools.parentElement !== dock.bar)
      dock.bar.insertBefore(card.tools, dock.close)
  }
}

/** 这一轮怎么画一栏的选项卡。 */
export interface DockPaint {
  readonly regions: readonly DesignerFrameRegion[]
  /** 翻开的那一页。 */
  readonly page: string | undefined
  /** 选项卡行的无障碍名称。 */
  readonly label: string
  readonly dir: 'ltr' | 'rtl'
  /** 收成一行：只剩选项卡，页面不显示。 */
  readonly folded: boolean
  /** 抽屉关闭钮的名字；不在抽屉里时不给，钮藏着。 */
  readonly close: string | undefined
  /** 这块面板能不能隐藏：能的在标签上按 Delete 隐藏。 */
  readonly closable: (name: string) => boolean
}

/** 刷新一栏的选项卡：文字、翻开的那一页、操作钮的显隐与收起状态，变了才写。 */
export function paintDock(dock: DockParts, parts: ReadonlyMap<string, RegionParts>, paint: DockPaint): void {
  // 没画选项卡行（空栏或单块无标题的区）：没有要刷新的
  if (dock.pages.size === 0)
    return
  const collection = paint.regions.map(region => ({ value: region.name, label: tabLabelOf(region), closable: paint.closable(region.name) }))
  // 名字、先后或能不能隐藏变了才换数据
  if (JSON.stringify(collection) !== JSON.stringify(dock.tabs.collection))
    dock.tabs.collection = collection
  // 翻开的页变了才写
  if (dock.tabs.value !== paint.page)
    dock.tabs.value = paint.page
  // 书写方向变了才写
  if (dock.tabs.getAttribute('dir') !== paint.dir)
    dock.tabs.setAttribute('dir', paint.dir)
  // 选项卡行的名字变了才写
  if (dock.list.getAttribute('aria-label') !== paint.label)
    dock.list.setAttribute('aria-label', paint.label)
  // 收起状态变了才写
  if (dock.tabs.hasAttribute('data-folded') !== paint.folded)
    dock.tabs.toggleAttribute('data-folded', paint.folded)
  dock.close.hidden = paint.close === undefined
  // 在抽屉里才有名字
  if (paint.close !== undefined)
    setAttributes(dock.close, { 'aria-label': paint.close })
  // 逐页刷新标签上的字，只露出翻开那一页的操作钮
  for (const region of paint.regions) {
    setText(dock.pages.get(region.name)!.label, tabLabelOf(region))
    const tools = parts.get(region.name)?.card?.tools
    const hidden = region.name !== paint.page
    // 操作钮的显隐变了才写
    if (tools && tools.hidden !== hidden)
      tools.hidden = hidden
  }
}
