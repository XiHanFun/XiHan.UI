// @vitest-environment jsdom

// 外框：作者内容按 slot 进区、没写 slot 的进中间区，按布局搭分隔条，隐藏再显示时内容还在，
// 同一栏的面板并成选项卡（翻页、记住翻开的页），中间一列几个区上下排开（等分、恢复与按比例重分），分隔条的文案，恢复大小与 layout-change；
// 选项卡行的操作钮、「更多」菜单（换栏、调先后、浮出、隐藏）、下栏收成一行，浮出与吸回，全部显隐、还原与恢复默认，画布浮动件，宿主的缺省布局与管控。
import type { DesignerFrameEventMap, DesignerFrameRegion, DesignerLayoutChangeReason, ResolvedDesignerLayout, XhDesignerFrameElement } from '../src'
import { afterEach, describe, expect, it } from 'vitest'
import { defineDesignerShell, DESIGNER_FRAME_REGIONS, forwardFrameSlots } from '../src'

defineDesignerShell()

let frame: XhDesignerFrameElement

afterEach(() => {
  frame?.remove()
})

async function mount(setup: (element: XhDesignerFrameElement) => void = () => {}): Promise<Record<string, HTMLElement>> {
  frame = document.createElement('xh-designer-frame')
  const content: Record<string, HTMLElement> = {}
  for (const name of ['toolbar', 'palette', 'properties', 'issues']) {
    content[name] = document.createElement('div')
    content[name].setAttribute('slot', name)
    frame.append(content[name])
  }
  content.canvas = document.createElement('div')
  frame.append(content.canvas)
  setup(frame)
  document.body.append(frame)
  await frame.updateComplete
  return content
}

function region(name: string): HTMLElement | null {
  return frame.querySelector<HTMLElement>(`[data-part="region"][data-region="${name}"]`)
}

/** 一块面板的选项卡；不在选项卡里（隐藏、浮出或没画选项卡行）为 null。 */
function tab(name: string): HTMLButtonElement | null {
  return frame.querySelector<HTMLButtonElement>(`[data-part="tab-bar"] > [data-xh-part="list"] > [value="${name}"]`)
}

/** 一块面板停靠时排在选项卡行行尾的操作钮。 */
function tools(name: string): HTMLElement | null {
  return frame.querySelector<HTMLElement>(`[data-part="tab-bar"] > [data-part="tab-tools"][data-panel="${name}"]`)
}

/** 一栏里各选项卡的面板 id，按先后。 */
function tabNames(dock: string): (string | null)[] {
  return Array.from(frame.querySelectorAll(`[data-part="dock"][data-dock="${dock}"] [data-xh-part="trigger"][value]`), node => node.getAttribute('value'))
}

function splitter(orientation: string): HTMLElement | null {
  return frame.querySelector<HTMLElement>(`[data-part="splitter"][data-orientation="${orientation}"]`)
}

/** 记下派发的 layout-change。 */
function record(): { layout: ResolvedDesignerLayout, reason: DesignerLayoutChangeReason }[] {
  const seen: { layout: ResolvedDesignerLayout, reason: DesignerLayoutChangeReason }[] = []
  frame.addEventListener('layout-change', event => seen.push((event as DesignerFrameEventMap['layout-change']).detail))
  return seen
}

/** 带标题的一套区：三栏里各一块面板。 */
const CARDS: readonly DesignerFrameRegion[] = [
  { name: 'toolbar', position: 'top' },
  { name: 'palette', position: 'start', title: '物料' },
  { name: 'canvas', position: 'center' },
  { name: 'properties', position: 'end', title: '属性' },
  { name: 'issues', position: 'bottom', title: '问题' },
]

async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve))
  await frame.updateComplete
}

describe('<xh-designer-frame>', () => {
  it('作者内容按 slot 进区，没写 slot 的进中间区；中间一行与中间一列各一条分隔条', async () => {
    const content = await mount()
    for (const name of ['toolbar', 'palette', 'canvas', 'properties', 'issues'])
      expect(content[name]!.parentElement).toBe(region(name))
    expect(region('toolbar')!.parentElement!.getAttribute('data-part')).toBe('top')
    const row = splitter('horizontal')!
    expect(row.getAttribute('default-sizes')).toBe('18,58,24')
    expect(Array.from(row.querySelectorAll(':scope > div > [data-xh-part="panel"]'), panel => panel.getAttribute('index'))).toEqual(['0', '1', '2'])
    const column = splitter('vertical')!
    expect(column.getAttribute('default-sizes')).toBe('72,28')
    expect(row.contains(column)).toBe(true)
    expect(region('canvas')!.closest('[data-part="stack"]')!.getAttribute('data-position')).toBe('center')
  })

  it('状态栏按段放内容：只写区名的进缺省段，有内容才显示；不登记状态栏就不显示。外框没有顶栏，写 slot="header" 的内容收进停放处', async () => {
    await mount()
    expect(DESIGNER_FRAME_REGIONS.map(item => item.name)).toEqual(['menubar', 'toolbar', 'palette', 'canvas', 'properties', 'issues', 'status'])
    expect(frame.querySelector(':scope > [data-part="header"]')).toBeNull()
    const status = frame.querySelector<HTMLElement>(':scope > [data-part="status"]')!
    expect([status.hidden, frame.showsPanel('status')]).toEqual([true, false])

    const insert = document.createElement('div')
    insert.slot = 'header'
    const selection = document.createElement('span')
    selection.slot = 'status'
    const zoom = document.createElement('span')
    zoom.slot = 'status-end'
    frame.append(insert, selection, zoom)
    await settle()
    const zone = (element: Element): string | null => element.parentElement!.getAttribute('data-zone')
    expect([selection, zoom].map(zone)).toEqual(['start', 'end'])
    expect([status.hidden, region('status')!.parentElement, insert.parentElement]).toEqual([false, status, frame.querySelector('[data-part="parked"]')])

    frame.regions = DESIGNER_FRAME_REGIONS.filter(item => item.name !== 'status')
    await frame.updateComplete
    expect([status.hidden, frame.showsPanel('status'), selection.parentElement]).toEqual([true, false, frame.querySelector('[data-part="parked"]')])
  })

  it('菜单栏在工具栏上面一条，分两段：只写区名的进缺省段（菜单栏本身），menubar-end 放宿主的内容；两段都空时收起，不登记菜单栏区时内容收进停放处', async () => {
    await mount()
    const strip = frame.querySelector<HTMLElement>(':scope > [data-part="menubar"]')!
    expect([strip.nextElementSibling, strip.hidden, frame.showsPanel('menubar')]).toEqual([frame.querySelector(':scope > [data-part="top"]'), true, false])

    const bar = document.createElement('div')
    bar.slot = 'menubar'
    const title = document.createElement('span')
    title.slot = 'menubar-end'
    frame.append(bar, title)
    await settle()
    const zone = (element: Element): string | null => element.parentElement!.getAttribute('data-zone')
    expect([zone(bar), zone(title)]).toEqual(['start', 'end'])
    expect([strip.hidden, frame.showsPanel('menubar'), region('menubar')!.parentElement, region('menubar')!.getAttribute('data-position')]).toEqual([false, true, strip, 'menubar'])

    frame.regions = DESIGNER_FRAME_REGIONS.filter(item => item.name !== 'menubar')
    await frame.updateComplete
    const parked = frame.querySelector('[data-part="parked"]')
    expect([strip.hidden, frame.showsPanel('menubar'), bar.parentElement, title.parentElement]).toEqual([true, false, parked, parked])
  })

  it('forwardFrameSlots：宿主上 slot 在名单里的直接子元素搬进外框，后来加的跟着搬，别的不动；停止后不再搬', async () => {
    const host = document.createElement('div')
    frame = document.createElement('xh-designer-frame')
    const title = document.createElement('span')
    title.slot = 'menubar-end'
    const other = document.createElement('span')
    other.slot = 'status'
    host.append(frame, title, other)
    document.body.append(host)
    const stop = forwardFrameSlots(host, frame, ['menubar-end'])
    await settle()
    const zone = (element: Element): string | null => element.parentElement!.getAttribute('data-zone')
    expect([zone(title), title.closest('[data-region]')!.getAttribute('data-region'), other.parentElement]).toEqual(['end', 'menubar', host])
    const state = document.createElement('span')
    state.slot = 'menubar-end'
    host.append(state)
    await settle()
    expect([zone(state), frame.showsPanel('menubar')]).toEqual(['end', true])
    stop()
    const late = document.createElement('span')
    late.slot = 'menubar-end'
    host.append(late)
    await settle()
    expect(late.parentElement).toBe(host)
    host.remove()
  })

  it('closable：菜单栏最右端一颗关闭钮，排在行尾一段后面，名字是 Close，点了派发 close；缺省不显示，只有它时菜单栏也显示', async () => {
    await mount()
    const close = (): HTMLButtonElement | null => frame.querySelector<HTMLButtonElement>('[data-part="menubar-close"]')
    expect([close()?.hidden ?? true, frame.showsPanel('menubar')]).toEqual([true, false])
    frame.closable = true
    await settle()
    expect([close()!.hidden, close()!.getAttribute('aria-label'), frame.showsPanel('menubar')]).toEqual([false, 'Close', true])
    expect([close()!.closest('[data-region]')!.getAttribute('data-region'), close()!.previousElementSibling?.getAttribute('data-zone')]).toEqual(['menubar', 'end'])
    const seen: Event[] = []
    frame.addEventListener('close', event => seen.push(event))
    close()!.click()
    expect(seen.map(event => event.type)).toEqual(['close'])
    frame.closable = false
    await settle()
    expect([close()!.hidden, frame.showsPanel('menubar')]).toEqual([true, false])
  })

  it('forwardFrameSlots 转来的 menubar-center 进菜单栏正中一段；转来的内容在同一段里排在设计器自己放的前面，后转来的也一样', async () => {
    const host = document.createElement('div')
    frame = document.createElement('xh-designer-frame')
    const item = (text: string): HTMLSpanElement => Object.assign(document.createElement('span'), { slot: 'status-end', textContent: text })
    const zoom = item('zoom')
    frame.append(zoom)
    const title = document.createElement('span')
    title.slot = 'menubar-center'
    const saved = item('saved')
    host.append(frame, title, saved)
    document.body.append(host)
    forwardFrameSlots(host, frame, ['menubar-center', 'status-end'])
    await settle()
    const zone = (element: Element): string | null => element.parentElement!.getAttribute('data-zone')
    expect([zone(title), title.closest('[data-region]')!.getAttribute('data-region')]).toEqual(['center', 'menubar'])
    const order = (): string[] => [...zoom.parentElement!.children].map(node => node.textContent!)
    expect(order()).toEqual(['saved', 'zoom'])
    host.append(item('online'))
    frame.append(item('own'))
    await settle()
    expect(order()).toEqual(['saved', 'online', 'zoom', 'own'])
    host.remove()
  })

  it('三栏的面板是选项卡：标题写在选项卡上，副标题、操作区、帮助与「更多」排在选项卡行的行尾；焦点在选项卡上按 Delete 隐藏这块并派发 layout-change', async () => {
    const content = await mount((element) => {
      element.regions = [
        { name: 'toolbar', position: 'top' },
        { name: 'palette', position: 'start', title: '物料' },
        { name: 'canvas', position: 'center' },
        { name: 'properties', position: 'end', title: '属性', subtitle: '审批', help: '选中节点或连线，在这里编辑它们的属性', closable: false },
        { name: 'issues', position: 'bottom', title: '问题' },
      ]
    })
    const list = tab('properties')!.parentElement!
    expect([tab('properties')!.textContent, tab('properties')!.getAttribute('aria-selected'), list.getAttribute('role'), list.getAttribute('aria-label')]).toEqual(['属性', 'true', 'tablist', 'Panels: right side'])
    const page = region('properties')!.parentElement!
    expect([page.getAttribute('role'), page.getAttribute('aria-labelledby')]).toEqual(['tabpanel', tab('properties')!.id])
    expect(content.properties!.parentElement!.getAttribute('data-part')).toBe('panel-body')
    const row = tools('properties')!
    expect(row.querySelector('[data-part="panel-subtitle"]')!.textContent).toBe('审批')
    const help = row.querySelector<HTMLElement>('[data-part="panel-help-tip"] > button')!
    expect([help.getAttribute('aria-label'), row.querySelector('[data-xh-part="content"]')!.textContent]).toEqual(['About 属性', '选中节点或连线，在这里编辑它们的属性'])
    // 只有下栏有收起钮
    expect([row, tools('issues')!].map(item => item.querySelector<HTMLElement>('[data-part="panel-minimize"]')!.hidden)).toEqual([true, false])
    const more = row.querySelector<HTMLElement>('[data-part="panel-menu-trigger"]')!
    expect([more.hidden, more.getAttribute('aria-label'), more.getAttribute('aria-haspopup')]).toEqual([false, 'More actions for 属性', 'menu'])

    const palette = tools('palette')!
    expect(['panel-subtitle', 'panel-help-tip', 'panel-actions'].map(part => palette.querySelector<HTMLElement>(`[data-part="${part}"]`)!.hidden)).toEqual([true, true, true])
    const counts = document.createElement('span')
    counts.slot = 'issues-actions'
    frame.append(counts)
    await settle()
    expect([counts.parentElement!.getAttribute('data-part'), tools('issues')!.contains(counts), counts.parentElement!.hidden]).toEqual(['panel-actions', true, false])

    const seen = record()
    // 不能隐藏的面板按 Delete 不动
    for (const name of ['properties', 'palette']) {
      tab(name)!.focus()
      await settle()
      tab(name)!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }))
      await settle()
    }
    expect(seen.map(change => [change.reason, change.layout.hidden])).toEqual([['toggle', ['palette']]])
    expect([frame.layout, region('palette'), tab('palette')]).toEqual([seen[0]!.layout, null, null])

    // 「面板」菜单的数据：三栏里没写 closable: false 的面板，名字取标题；togglePanel 与按 Delete 同一条路
    expect(frame.panelEntries().map(entry => [entry.name, entry.label, entry.shown, entry.dock])).toEqual([['palette', '物料', false, 'start'], ['issues', '问题', true, 'bottom']])
    frame.togglePanel('palette')
    await frame.updateComplete
    frame.togglePanel('issues')
    await frame.updateComplete
    expect(seen.slice(1).map(change => change.layout.hidden)).toEqual([[], ['issues']])
    expect([region('palette') !== null, region('issues')]).toEqual([true, null])
  })

  it('同一栏的面板并成一排选项卡，同时只翻开一页；点选项卡翻页并派发 layout-change，只露出这一页的操作钮，别的页内容还在', async () => {
    const content = await mount(element => element.regions = [...CARDS, { name: 'outline', position: 'start', title: '结构', help: '结构树' }])
    const outline = document.createElement('div')
    outline.slot = 'outline'
    frame.append(outline)
    await settle()
    expect(tabNames('start')).toEqual(['palette', 'outline'])
    const shown = (): boolean[] => ['palette', 'outline'].map(name => region(name)!.parentElement!.hidden === true)
    const toolsHidden = (): boolean[] => ['palette', 'outline'].map(name => tools(name)!.hidden === true)
    expect([shown(), toolsHidden()]).toEqual([[false, true], [false, true]])
    const seen = record()
    tab('outline')!.click()
    await settle()
    expect([shown(), toolsHidden(), tab('outline')!.getAttribute('aria-selected')]).toEqual([[true, false], [true, false], 'true'])
    expect(seen.map(change => [change.reason, change.layout.active])).toEqual([['activate', { start: 'outline' }]])
    expect([content.palette!.isConnected, outline.closest('[data-region]')]).toEqual([true, region('outline')])
    // 翻着的页再点一次不派发
    tab('outline')!.click()
    await settle()
    expect(seen).toHaveLength(1)
    // 隐藏翻开的那一页：翻到相邻的一页；再显示时翻到它
    frame.setPanelVisible('outline', false)
    await settle()
    expect([tabNames('start'), region('palette')!.parentElement!.hidden]).toEqual([['palette'], false])
    frame.setPanelVisible('outline', true)
    await settle()
    expect([tabNames('start'), shown()]).toEqual([['palette', 'outline'], [true, false]])
  })

  it('翻页不重建结构：分隔条与面板还是原来的节点；宿主只改别的字段、没写翻开哪一页时留在此刻这一页', async () => {
    await mount(element => element.regions = [...CARDS, { name: 'outline', position: 'start', title: '结构' }])
    const nodes = (): Element[] => [splitter('horizontal')!, region('palette')!, region('outline')!, tab('palette')!]
    const before = nodes()
    frame.activatePanel('outline')
    await settle()
    expect(nodes()).toEqual(before)
    frame.layout = { version: 1, sizes: { start: 25 } }
    await settle()
    expect([frame.resolvedLayout.active.start, tab('outline')!.getAttribute('aria-selected')]).toEqual(['outline', 'true'])
    // 写了就照它的
    frame.layout = { version: 1, active: { start: 'palette' } }
    await settle()
    expect([frame.resolvedLayout.active.start, tab('palette')!.getAttribute('aria-selected')]).toEqual(['palette', 'true'])
  })

  it('没给 layout 时按缺省布局全部显示，togglePanel 隐藏一块并派发改完的整份布局', async () => {
    await mount()
    expect(frame.panelEntries().map(entry => [entry.name, entry.label, entry.shown])).toEqual([['palette', 'palette', true], ['properties', 'properties', true], ['issues', 'issues', true]])
    const seen = record()
    frame.togglePanel('properties')
    await frame.updateComplete
    expect(seen).toEqual([{
      reason: 'toggle',
      layout: { version: 1, docks: { start: ['palette'], end: ['properties'], bottom: ['issues'] }, active: {}, hidden: ['properties'], minimized: [], floating: {}, sizes: {}, collapsed: [] },
    }])
  })

  it('宿主赋了 layout、regions 或管控，外框还没更新时 resolvedLayout、showsPanel 与 panelEntries 已经按新的算', async () => {
    await mount()
    frame.layout = { version: 1, hidden: ['palette'] }
    expect(frame.resolvedLayout.hidden).toEqual(['palette'])
    expect(frame.showsPanel('palette')).toBe(false)
    expect(frame.panelEntries().find(entry => entry.name === 'palette')!.shown).toBe(false)
    frame.layoutPolicy = { panels: { properties: 'hidden' } }
    expect(frame.panelEntries().map(entry => entry.name)).toEqual(['palette', 'issues'])
    frame.regions = DESIGNER_FRAME_REGIONS.filter(item => item.name !== 'issues')
    expect(frame.resolvedLayout.docks.bottom).toEqual([])
    await frame.updateComplete
    expect([frame.showsPanel('palette'), frame.resolvedLayout.hidden]).toEqual([false, ['palette']])
  })

  it('面板去掉标题再加回来：操作区里的作者内容先收进停放处，再回到选项卡行里', async () => {
    await mount(element => element.regions = CARDS)
    const counts = document.createElement('span')
    counts.slot = 'issues-actions'
    frame.append(counts)
    await settle()
    expect(counts.parentElement!.getAttribute('data-part')).toBe('panel-actions')

    frame.regions = CARDS.map(({ name, position }) => ({ name, position }))
    await frame.updateComplete
    expect([counts.parentElement, counts.isConnected]).toEqual([frame.querySelector('[data-part="parked"]'), true])

    frame.regions = CARDS
    await settle()
    const actions = tools('issues')!.querySelector<HTMLElement>('[data-part="panel-actions"]')!
    expect([counts.parentElement, counts.isConnected, actions.hidden]).toEqual([actions, true, false])
  })

  it('只有一块没标题的区时不画选项卡行；后来加了标题就换成选项卡，已经搬进去的内容挪进正文；画布区的作者内容可以放进四角与右侧的浮动条', async () => {
    const content = await mount()
    expect([region('properties')!.hasAttribute('data-card'), region('properties')!.parentElement!.getAttribute('data-part'), tab('properties')]).toEqual([false, 'stack', null])
    frame.regions = [
      { name: 'toolbar', position: 'top' },
      { name: 'palette', position: 'start' },
      { name: 'canvas', position: 'center' },
      { name: 'properties', position: 'end', title: '属性' },
      { name: 'issues', position: 'bottom' },
    ]
    await frame.updateComplete
    expect([region('properties')!.hasAttribute('data-card'), tab('properties')!.textContent]).toEqual([true, '属性'])
    expect(content.properties!.parentElement!.getAttribute('data-part')).toBe('panel-body')

    const minimap = document.createElement('div')
    minimap.slot = 'canvas-bottom-end'
    const pager = document.createElement('div')
    pager.slot = 'canvas-end'
    frame.append(minimap, pager)
    await new Promise(resolve => setTimeout(resolve))
    expect([minimap.parentElement!.getAttribute('data-overlay'), pager.parentElement!.getAttribute('data-overlay')]).toEqual(['bottom-end', 'end'])
    expect(minimap.parentElement!.parentElement).toBe(region('canvas'))
    expect(content.canvas!.parentElement).toBe(region('canvas'))
  })

  it('三栏在分隔条上可以收起：分隔条的面板配置写着 collapsible', async () => {
    await mount()
    const panels = (orientation: string): unknown => JSON.parse(splitter(orientation)!.getAttribute('panels')!)
    expect(panels('horizontal')).toEqual([{ id: 'start', min: 10, collapsible: true }, { id: 'center', min: 20 }, { id: 'end', min: 10, collapsible: true }])
    expect(panels('vertical')).toEqual([{ id: 'center', min: 20 }, { id: 'bottom', min: 10, collapsible: true }])
  })

  it('隐藏的面板不在文档里，再显示时内容还在；工具栏与中间区总是显示', async () => {
    const content = await mount(element => element.layout = { version: 1, hidden: ['properties', 'issues'] })
    expect([frame.showsPanel('palette'), frame.showsPanel('properties'), frame.showsPanel('canvas'), frame.showsPanel('toolbar'), frame.showsPanel('unknown')]).toEqual([true, false, true, true, false])
    expect(frame.querySelector<HTMLElement>('[data-part="top"]')!.hidden).toBe(false)
    expect(region('properties')).toBeNull()
    expect(splitter('vertical')).toBeNull()
    expect(splitter('horizontal')!.getAttribute('default-sizes')).toBe('18,82')

    frame.layout = { version: 1, hidden: ['palette', 'properties', 'issues'] }
    await frame.updateComplete
    expect(splitter('horizontal')).toBeNull()
    expect(frame.querySelector('[data-part="body"] > [data-part="main"]')).not.toBeNull()

    frame.layout = undefined
    await frame.updateComplete
    expect(content.properties!.parentElement).toBe(region('properties'))
    expect(region('properties')!.isConnected).toBe(true)
  })

  it('产品登记自己的区：同一栏的几块面板按登记的先后排成选项卡，没标题的取标签再取区名；栏宽取登记的最大的，分隔条按栏命名', async () => {
    await mount((element) => {
      element.regions = [
        { name: 'toolbar', position: 'top' },
        { name: 'pages', position: 'top' },
        { name: 'canvas', position: 'center' },
        { name: 'properties', position: 'end', size: 30, label: '属性' },
        { name: 'minimap', position: 'end', size: 20 },
      ]
      element.translations = { layout: '布局', resize: label => `调整「${label}」`, resizeRight: '调整右栏的宽度' }
    })
    expect(Array.from(frame.querySelectorAll('[data-part="top"] > [data-region]'), node => node.getAttribute('data-region'))).toEqual(['toolbar', 'pages'])
    expect([tabNames('end'), ['properties', 'minimap'].map(name => tab(name)!.textContent)]).toEqual([['properties', 'minimap'], ['属性', 'minimap']])
    expect(splitter('horizontal')!.getAttribute('default-sizes')).toBe('70,30')
    expect(frame.querySelector('[data-xh-part="resize-trigger"], [data-part="resize-trigger"]')!.getAttribute('aria-label')).toBe('调整右栏的宽度')
    expect(region('palette')).toBeNull()
  })

  it('同一页两个外框：选项卡的 id 不重，各自的页按自己的选项卡命名', async () => {
    const regions = [
      { name: 'canvas', position: 'center' as const },
      { name: 'palette', position: 'start' as const, title: '物料' },
      { name: 'outline', position: 'start' as const, title: '结构' },
    ]
    const frames = [document.createElement('xh-designer-frame'), document.createElement('xh-designer-frame')]
    for (const element of frames) {
      element.regions = regions
      document.body.append(element)
    }
    await Promise.all(frames.map(element => element.updateComplete))
    try {
      const ids = frames.flatMap(element => Array.from(element.querySelectorAll('[role="tabpanel"][aria-labelledby]'), node => node.getAttribute('aria-labelledby')!))
      expect(ids).toHaveLength(4)
      expect(new Set(ids).size).toBe(4)
      const title = document.getElementById(frames[1]!.querySelector('[data-region="outline"]')!.parentElement!.getAttribute('aria-labelledby')!)!
      expect([title.textContent, frames[1]!.contains(title)]).toEqual(['结构', true])
    }
    finally {
      for (const element of frames)
        element.remove()
    }
  })

  it('中间一列几个区上下排开，之间有分隔条：缺省等分，layout.sizes.panels 恢复，少了一个后其余按比例重分，拖动松手后派发 layout-change', async () => {
    const regions = [
      { name: 'canvas', position: 'center' as const, label: '画布' },
      { name: 'preview', position: 'center' as const },
      { name: 'data', position: 'center' as const },
      { name: 'properties', position: 'end' as const },
    ]
    await mount(element => element.regions = regions)
    const stack = (): HTMLElement | null => frame.querySelector('[data-part="stack"][data-position="center"] [data-part="splitter"]')
    expect([stack()!.getAttribute('data-orientation'), stack()!.getAttribute('default-sizes')]).toEqual(['vertical', '33.333,33.333,33.333'])
    const panels = Array.from(stack()!.querySelectorAll(':scope > div > [data-xh-part="panel"]'), panel => panel.querySelector('[data-part="region"]')!.getAttribute('data-region'))
    expect(panels).toEqual(['canvas', 'preview', 'data'])
    expect(Array.from(stack()!.querySelectorAll('[data-xh-part="resize-trigger"]'), trigger => trigger.getAttribute('aria-label'))).toEqual(['Resize 画布', 'Resize preview'])

    frame.layout = { version: 1, sizes: { panels: { canvas: 50, preview: 25 } } }
    await frame.updateComplete
    expect(stack()!.getAttribute('default-sizes')).toBe('46.154,23.077,30.769')
    // layout 是整份：没写份额的按等分算
    frame.layout = { version: 1, sizes: { panels: { data: 25 } } }
    await frame.updateComplete
    expect(stack()!.getAttribute('default-sizes')).toBe('36.364,36.364,27.273')
    frame.regions = regions.filter(item => item.name !== 'preview')
    await frame.updateComplete
    expect(stack()!.getAttribute('default-sizes')).toBe('66.667,33.333')
    frame.regions = regions.filter(item => item.name !== 'preview' && item.name !== 'data')
    await frame.updateComplete
    expect([stack(), region('canvas')!.parentElement!.getAttribute('data-part')]).toEqual([null, 'stack'])

    frame.regions = regions
    frame.layout = undefined
    await frame.updateComplete
    const seen = record()
    // 按着分隔条拖：拖动中不派发，松手才派发
    stack()!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    stack()!.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [20, 30, 50] }, bubbles: true }))
    expect(seen).toEqual([])
    stack()!.dispatchEvent(new CustomEvent('sizes-change-end', { detail: { sizes: [20, 30, 50], index: 0 }, bubbles: true }))
    splitter('horizontal')!.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [70, 30] }, bubbles: true }))
    splitter('horizontal')!.dispatchEvent(new CustomEvent('sizes-change-end', { detail: { sizes: [70, 30], index: 0 }, bubbles: true }))
    expect(seen.map(change => [change.reason, change.layout.sizes])).toEqual([
      ['resize', { panels: { canvas: 20, preview: 30, data: 50 } }],
      ['resize', { panels: { canvas: 20, preview: 30, data: 50 }, end: 30 }],
    ])
  })

  it('回填中间各区的份额：过期 id 与无效值忽略，合计不是 100 的按比例归一，归一后低于 10% 的定在下限', async () => {
    await mount((element) => {
      element.regions = [
        { name: 'canvas', position: 'center' },
        { name: 'preview', position: 'center' },
        { name: 'data', position: 'center' },
        { name: 'properties', position: 'end' },
      ]
      element.layout = { version: 1, sizes: { end: Number.NaN, panels: { canvas: 1000, preview: 1, properties: 50, ghost: 50, data: -5 } } }
    })
    const stack = frame.querySelector('[data-part="stack"][data-position="center"] [data-part="splitter"]')!
    expect(stack.getAttribute('default-sizes')).toBe('80,10,10')
    expect(splitter('horizontal')!.getAttribute('default-sizes')).toBe('80,20')
    const seen = record()
    stack.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [70, 15, 15] }, bubbles: true }))
    stack.dispatchEvent(new CustomEvent('sizes-change-end', { detail: { sizes: [70, 15, 15], index: 0 }, bubbles: true }))
    expect(seen.map(change => change.layout.sizes)).toEqual([{ panels: { canvas: 70, preview: 15, data: 15 } }])
  })

  it('分隔条跟着外框的文字方向，外框的 dir 变了就重排', async () => {
    await mount(element => element.setAttribute('dir', 'rtl'))
    const dirs = (): (string | null)[] => Array.from(frame.querySelectorAll('xh-splitter'), splitter => splitter.getAttribute('dir'))
    expect(dirs()).toEqual(['rtl', 'rtl'])
    frame.setAttribute('dir', 'ltr')
    await settle()
    expect(dirs()).toEqual(['ltr', 'ltr'])
  })

  it('layout.sizes 恢复各栏的大小（夹在下限与中间区之间），不是指针拖动（方向键）调的大小当场派发', async () => {
    await mount(element => element.layout = { version: 1, sizes: { start: 25, end: 90 } })
    const row = splitter('horizontal')!
    expect(row.getAttribute('default-sizes')).toBe('25,20,55')
    const seen = record()
    row.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [20, 55, 25] }, bubbles: true }))
    row.dispatchEvent(new CustomEvent('sizes-change-end', { detail: { sizes: [20, 55, 25], index: 0 }, bubbles: true }))
    splitter('vertical')!.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [60, 40] }, bubbles: true }))
    splitter('vertical')!.dispatchEvent(new CustomEvent('sizes-change-end', { detail: { sizes: [60, 40], index: 0 }, bubbles: true }))
    expect(seen.map(change => change.layout.sizes)).toEqual([
      { start: 20, end: 25 },
      { start: 20, end: 25, bottom: 40 },
    ])
  })

  it('在分隔条上收起一栏当场派发，记着收起前的大小', async () => {
    await mount()
    const seen = record()
    const row = splitter('horizontal')!
    row.dispatchEvent(new CustomEvent('sizes-change', { detail: { sizes: [0, 76, 24] }, bubbles: true }))
    expect(seen.map(change => [change.reason, change.layout.collapsed, change.layout.sizes])).toEqual([['resize', ['start'], { start: 18, end: 24 }]])
    expect(frame.panelEntries().find(entry => entry.name === 'palette')!.shown).toBe(false)
    frame.togglePanel('palette')
    await frame.updateComplete
    expect(seen.at(-1)!.layout.collapsed).toEqual([])
  })
})

describe('<xh-designer-frame> 选项卡行与布局', () => {
  /** 这块面板的「更多」菜单：宿主放在外框的 menus 里，锚在它的「更多」钮上。 */
  function menuOf(name: string): HTMLElement & { collection?: { value: string, label: string }[], open?: boolean } {
    const trigger = tools(name)!.querySelector('[data-part="panel-menu-trigger"]')
    return Array.from(frame.querySelectorAll<HTMLElement & { anchor?: Element | null }>('[data-part="menus"] > xh-menu')).find(menu => menu.anchor === trigger)!
  }

  async function openMenu(name: string): Promise<string[]> {
    tools(name)!.querySelector<HTMLElement>('[data-part="panel-menu-trigger"]')!.click()
    await frame.updateComplete
    return menuOf(name).collection!.map(item => item.value)
  }

  function choose(name: string, value: string): void {
    menuOf(name).dispatchEvent(new CustomEvent('item-select', { detail: { value }, bubbles: true }))
  }

  it('下栏的收起钮把整栏收成选项卡一行：页面不显示，再点展开；点选项卡也展开并翻到那一页；改完派发 layout-change 并播报', async () => {
    await mount(element => element.regions = [...CARDS, { name: 'log', position: 'bottom', title: '日志' }])
    const seen = record()
    const dock = (): HTMLElement => frame.querySelector<HTMLElement>('[data-part="dock"][data-dock="bottom"]')!
    const minimize = tools('issues')!.querySelector<HTMLElement>('[data-part="panel-minimize"]')!
    expect([minimize.getAttribute('aria-label'), minimize.getAttribute('aria-expanded')]).toEqual(['Collapse 问题', 'true'])
    minimize.click()
    await settle()
    expect([dock().hasAttribute('data-folded'), minimize.getAttribute('aria-expanded'), minimize.getAttribute('data-state'), minimize.getAttribute('aria-label')]).toEqual([true, 'false', 'closed', 'Expand 问题'])
    expect(seen.map(change => [change.reason, change.layout.minimized])).toEqual([['minimize', ['issues', 'log']]])
    await new Promise(resolve => setTimeout(resolve, 80))
    expect([document.querySelector('[data-xh-announcer]')!.parentElement, document.querySelector('[data-xh-announcer]')!.textContent]).toEqual([document.body, '问题 collapsed'])
    minimize.click()
    await settle()
    expect([dock().hasAttribute('data-folded'), seen.at(-1)!.layout.minimized]).toEqual([false, []])

    minimize.click()
    await settle()
    // 点翻开着的那一枚也展开
    tab('issues')!.click()
    await settle()
    expect([dock().hasAttribute('data-folded'), seen.at(-1)!.layout.minimized, seen.at(-1)!.layout.active.bottom]).toEqual([false, [], 'issues'])
    minimize.click()
    await settle()
    tab('log')!.click()
    await settle()
    expect([dock().hasAttribute('data-folded'), seen.at(-1)!.layout.active.bottom]).toEqual([false, 'log'])
    // 停在左右两栏的没有收起
    frame.setPanelMinimized('palette', true)
    expect(frame.resolvedLayout.minimized).toEqual([])
  })

  it('右键选项卡：翻到那一页并打开它的「更多」菜单；整份锁定时照浏览器的来', async () => {
    await mount(element => element.regions = [...CARDS, { name: 'outline', position: 'end', title: '结构' }])
    const press = (): MouseEvent => {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
      tab('outline')!.dispatchEvent(event)
      return event
    }
    const event = press()
    await settle()
    expect([event.defaultPrevented, frame.resolvedLayout.active.end, menuOf('outline').open]).toEqual([true, 'outline', true])
    menuOf('outline').open = false
    frame.layoutPolicy = { locked: true }
    await settle()
    expect(press().defaultPrevented).toBe(false)
  })

  it('「更多」菜单按此刻的布局列出能做的事：换栏、调先后、浮出、隐藏，下栏还有收起；选了就照做', async () => {
    await mount(element => element.regions = [...CARDS, { name: 'outline', position: 'end', title: '结构' }])
    expect(await openMenu('properties')).toEqual(['move:start', 'move:bottom', 'move:down', 'float', 'hide'])
    expect(await openMenu('outline')).toEqual(['move:start', 'move:bottom', 'move:up', 'float', 'hide'])
    expect(await openMenu('issues')).toEqual(['move:start', 'move:end', 'float', 'minimize', 'hide'])
    const seen = record()
    choose('outline', 'move:up')
    await frame.updateComplete
    expect(seen.at(-1)!.layout.docks.end).toEqual(['outline', 'properties'])
    choose('outline', 'move:start')
    await frame.updateComplete
    expect(seen.at(-1)!.layout.docks).toEqual({ start: ['palette', 'outline'], end: ['properties'], bottom: ['issues'] })
    expect([region('outline')!.closest('[data-part="stack"]')!.getAttribute('data-position'), tabNames('start'), seen.at(-1)!.layout.active.start]).toEqual(['start', ['palette', 'outline'], 'outline'])
    await new Promise(resolve => setTimeout(resolve, 80))
    expect(document.querySelector('[data-xh-announcer]')!.textContent).toBe('结构 moved to left side, position 2')
    choose('outline', 'hide')
    await frame.updateComplete
    expect([seen.at(-1)!.layout.hidden, region('outline')]).toEqual([['outline'], null])
  })

  it('从右往左写时左右两栏对调叫法', async () => {
    await mount((element) => {
      element.regions = CARDS
      element.setAttribute('dir', 'rtl')
    })
    tools('properties')!.querySelector<HTMLElement>('[data-part="panel-menu-trigger"]')!.click()
    expect(menuOf('properties').collection!.find(item => item.value === 'move:start')!.label).toBe('Move to right side')
  })

  it('浮出：面板搬进小窗，选项卡撤掉，标题、停靠与关闭在小窗的标题栏上；停靠钮吸回原来的栏', async () => {
    await mount(element => element.regions = CARDS)
    const seen = record()
    frame.floatPanel('properties', { x: 40, y: 30, width: 280, height: 200 })
    await frame.updateComplete
    const float = frame.querySelector<HTMLElement & { open?: boolean }>('xh-floating-panel[data-part="float"][data-region="properties"]')!
    expect(float).not.toBeNull()
    expect(region('properties')!.closest('xh-floating-panel')).toBe(float)
    expect([region('properties')!.hasAttribute('data-floating'), float.open, tab('properties'), tools('properties')]).toEqual([true, true, null, null])
    expect(float.querySelector('[data-xh-part="title"]')!.textContent).toBe('属性')
    expect(seen.map(change => [change.reason, change.layout.floating])).toEqual([['float', { properties: { x: 40, y: 30, width: 280, height: 200 } }]])
    // 浮着的面板不在栏里，右栏没有别的面板就不出
    expect(frame.querySelector('[data-part="stack"][data-position="end"]')).toBeNull()
    expect(frame.panelEntries().find(entry => entry.name === 'properties')).toMatchObject({ shown: true, floating: true, dock: 'end' })

    const dock = float.querySelector<HTMLElement>('[data-part="float-dock"]')!
    expect(dock.getAttribute('aria-label')).toBe('Dock 属性')
    dock.click()
    await frame.updateComplete
    expect([seen.at(-1)!.reason, seen.at(-1)!.layout.floating]).toEqual(['dock', {}])
    expect(frame.querySelector('xh-floating-panel[data-part="float"]')).toBeNull()
    expect([region('properties')!.closest('[data-part="stack"]')!.getAttribute('data-position'), tab('properties')!.getAttribute('aria-selected'), tools('properties') !== null]).toEqual(['end', 'true', true])
  })

  it('全部显隐：有面板显示着就全部隐藏，再按一次放回；还原只管显隐，恢复默认连位置一起复原', async () => {
    await mount((element) => {
      element.regions = [...CARDS, { name: 'outline', position: 'start', title: '结构', defaultHidden: true }]
      element.layout = { version: 1, hidden: ['issues'], docks: { end: ['palette', 'properties'] } }
    })
    const seen = record()
    frame.toggleAllPanels()
    await frame.updateComplete
    expect(seen.at(-1)!.layout.hidden).toEqual(['issues', 'palette', 'properties', 'outline'])
    expect(frame.querySelector('[data-part="splitter"]')).toBeNull()
    frame.toggleAllPanels()
    await frame.updateComplete
    expect(seen.at(-1)!.layout.hidden).toEqual(['issues'])
    frame.restorePanels()
    await frame.updateComplete
    expect([seen.at(-1)!.layout.hidden, seen.at(-1)!.layout.docks.end]).toEqual([['outline'], ['palette', 'properties']])
    frame.resetLayout()
    await frame.updateComplete
    expect([seen.at(-1)!.reason, seen.at(-1)!.layout.docks]).toEqual(['reset', { start: ['palette', 'outline'], end: ['properties'], bottom: ['issues'] }])
  })

  it('宿主的缺省布局：没存过布局时用它，恢复默认也回到它', async () => {
    await mount((element) => {
      element.regions = CARDS
      element.defaultLayout = { version: 1, hidden: ['issues'], docks: { start: ['properties'] } }
    })
    expect([region('issues'), region('properties')!.closest('[data-part="stack"]')!.getAttribute('data-position')]).toEqual([null, 'start'])
    frame.layout = { version: 1, hidden: [] }
    await frame.updateComplete
    expect(region('issues')).not.toBeNull()
    const seen = record()
    frame.resetLayout()
    await frame.updateComplete
    expect(seen.at(-1)!.layout).toMatchObject({ hidden: ['issues'], docks: { start: ['properties', 'palette'], end: [] } })
  })

  it('宿主管控：整份锁定时没有收起与更多，各种改法都不动，翻页照常但不派发；藏掉的面板不存在，锁定的面板固定', async () => {
    await mount((element) => {
      element.regions = [...CARDS, { name: 'outline', position: 'start', title: '结构' }]
      element.layoutPolicy = { locked: true }
    })
    expect(['panel-minimize', 'panel-menu-trigger'].map(part => tools('issues')!.querySelector<HTMLElement>(`[data-part="${part}"]`)!.hidden)).toEqual([true, true])
    const seen = record()
    tab('outline')!.click()
    await settle()
    expect([seen, tab('outline')!.getAttribute('aria-selected'), region('outline')!.parentElement!.hidden]).toEqual([[], 'true', false])
    // 宿主这时整份重写布局：翻开的页不变
    frame.layout = { version: 1, active: { start: 'palette' } }
    await settle()
    expect(tab('outline')!.getAttribute('aria-selected')).toBe('true')
    frame.layout = undefined
    frame.regions = CARDS
    frame.setPanelVisible('palette', false)
    frame.movePanel('palette', 'end')
    frame.setPanelMinimized('palette', true)
    frame.floatPanel('palette')
    frame.toggleAllPanels()
    frame.resetLayout()
    await frame.updateComplete
    expect(seen).toEqual([])
    expect(frame.panelEntries().every(entry => entry.locked)).toBe(true)

    frame.layoutPolicy = { panels: { issues: 'hidden', palette: 'locked' } }
    await frame.updateComplete
    expect([region('issues'), frame.panelEntries().map(entry => [entry.name, entry.locked])]).toEqual([null, [['palette', true], ['properties', false]]])
    expect(['palette', 'properties'].map(name => tools(name)!.querySelector<HTMLElement>('[data-part="panel-menu-trigger"]')!.hidden)).toEqual([true, false])
    frame.layout = { version: 1, hidden: ['issues'] }
    await frame.updateComplete
    expect(region('issues')).toBeNull()
  })

  it('画布浮动件按 anchor 放进画布的角上，作者在那个角的内容不动；隐藏时收起，进面板菜单', async () => {
    await mount((element) => {
      element.regions = [...CARDS, { name: 'minimap', position: 'overlay', anchor: 'bottom-end', label: '小地图' }]
    })
    const map = document.createElement('div')
    map.slot = 'minimap'
    const note = document.createElement('div')
    note.slot = 'canvas-bottom-end'
    frame.append(map, note)
    await settle()
    const overlay = region('minimap')!
    expect([overlay.parentElement!.getAttribute('data-overlay'), map.parentElement, note.parentElement]).toEqual(['bottom-end', overlay, overlay.parentElement])
    expect(frame.panelEntries().find(entry => entry.name === 'minimap')).toMatchObject({ label: '小地图', shown: true, minimized: false, floating: false })
    frame.togglePanel('minimap')
    await frame.updateComplete
    expect([overlay.hidden, overlay.isConnected, frame.showsPanel('minimap')]).toEqual([true, true, false])
  })

  it('revealPanel：隐藏的面板返回 false；收起的栏放回并翻到它那一页，下栏收成一行时展开', async () => {
    await mount((element) => {
      element.regions = [...CARDS, { name: 'outline', position: 'start', title: '结构' }, { name: 'log', position: 'bottom', title: '日志', defaultHidden: true }]
      element.layout = { version: 1, hidden: ['log'], minimized: ['issues'], collapsed: ['start'] }
    })
    expect(frame.revealPanel('log')).toBe(false)
    const seen = record()
    expect(frame.revealPanel('outline')).toBe(true)
    expect(frame.revealPanel('issues')).toBe(true)
    await frame.updateComplete
    expect([seen.at(-1)!.layout.collapsed, seen.at(-1)!.layout.active.start, seen.at(-1)!.layout.minimized]).toEqual([[], 'outline', []])
  })
})
