// 外框的面板布局在真实 Chromium 里：按住选项卡拖到别的栏并进去、在选项卡之间调先后、拖到画布上浮出；
// 浮出的小窗夹在外框里，挪完停一会儿派发 layout-change；下栏收成选项卡一行时只占那一行的高度。
// 小窗与菜单的宿主不占排版；「更多」菜单选了条目就收起、焦点回到那块面板的「更多」钮；小窗里正文能滚，帮助钮在小窗标题栏上；
// 选项卡行里操作区放不下的钮收进「更多」菜单，收不起来的作者内容另起一行。
import type { DiagnosticRecord } from '@xihan-ui/core'
import type { DesignerFrameEventMap, DesignerLayoutChangeReason, ResolvedDesignerLayout, XhDesignerFrameElement } from '../../src'
import { onDiagnostic, resetDiagnostics, setDiagnosticsConsoleOutput, setDiagnosticsDedupe, setDiagnosticsLevel } from '@xihan-ui/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { createPanelActions, defineDesignerShell } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'
import '../../style.css'

defineDesignerShell()

let frame: XhDesignerFrameElement
let seen: { layout: ResolvedDesignerLayout, reason: DesignerLayoutChangeReason }[]

async function settle(): Promise<void> {
  for (let round = 0; round < 3; round++) {
    await frame.updateComplete
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}

beforeEach(async () => {
  frame = document.createElement('xh-designer-frame')
  frame.style.cssText = 'position:fixed;left:20px;top:20px;width:1100px;height:640px'
  frame.regions = [
    { name: 'toolbar', position: 'top' },
    { name: 'palette', position: 'start', title: '物料' },
    { name: 'outline', position: 'start', title: '结构' },
    { name: 'canvas', position: 'center' },
    { name: 'properties', position: 'end', title: '属性' },
    { name: 'issues', position: 'bottom', title: '问题' },
  ]
  for (const name of ['toolbar', 'palette', 'outline', 'properties', 'issues']) {
    const content = document.createElement('div')
    content.setAttribute('slot', name)
    content.textContent = name
    content.style.cssText = name === 'toolbar' ? 'height:40px' : 'min-height:0'
    frame.append(content)
  }
  frame.append(document.createElement('div'))
  seen = []
  frame.addEventListener('layout-change', event => seen.push((event as DesignerFrameEventMap['layout-change']).detail))
  document.body.prepend(frame)
  await settle()
})

afterEach(() => {
  frame.remove()
})

function region(name: string): HTMLElement {
  return frame.querySelector<HTMLElement>(`[data-part="region"][data-region="${name}"]`)!
}

/** 一块面板在正文上面的那一行。 */
function headerOf(name: string): HTMLElement {
  return region(name).querySelector<HTMLElement>(':scope > [data-part="panel-header"]')!
}

/** 一块面板的选项卡。 */
function tabOf(name: string): HTMLButtonElement {
  return frame.querySelector<HTMLButtonElement>(`[data-part="dock"] [data-xh-part="trigger"][value="${name}"]`)!
}

/** 一块面板在选项卡行里的操作钮。 */
function toolsOf(name: string): HTMLElement {
  return frame.querySelector<HTMLElement>(`[data-part="tab-tools"][data-panel="${name}"]`)!
}

/** 一栏里从前到后的选项卡。 */
function tabsIn(dock: string): (string | null)[] {
  return Array.from(frame.querySelectorAll(`[data-part="dock"][data-dock="${dock}"] [data-xh-part="list"] > [data-xh-part="trigger"]`), node => node.getAttribute('value'))
}

/** 一栏的选项卡行。 */
function barOf(dock: string): HTMLElement {
  return frame.querySelector<HTMLElement>(`[data-part="dock"][data-dock="${dock}"] [data-part="tab-bar"]`)!
}

function pointer(target: EventTarget, type: string, x: number, y: number): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y }))
}

/** 按住一枚选项卡拖到 (x, y)，不松手。 */
async function holdTab(name: string, x: number, y: number): Promise<void> {
  const box = tabOf(name).getBoundingClientRect()
  const startX = box.left + box.width / 2
  const startY = box.top + box.height / 2
  pointer(tabOf(name), 'pointerdown', startX, startY)
  pointer(document, 'pointermove', startX + 12, startY + 12)
  pointer(document, 'pointermove', (startX + x) / 2, (startY + y) / 2)
  pointer(document, 'pointermove', x, y)
  await new Promise(resolve => requestAnimationFrame(resolve))
  pointer(document, 'pointermove', x, y)
}

/** 按住一枚选项卡拖到 (x, y) 松手。 */
async function dragTab(name: string, x: number, y: number): Promise<void> {
  await holdTab(name, x, y)
  pointer(document, 'pointerup', x, y)
  await settle()
}

function stackOf(name: string): string | null {
  return region(name).closest('[data-part="stack"]')?.getAttribute('data-position') ?? null
}

describe('<xh-designer-frame> 面板布局（Chromium）', () => {
  it('把右栏的选项卡拖到左栏的正文上：并进左栏的选项卡、排在最后并翻到它，派发 move；右栏空了就不出', async () => {
    const start = region('palette').getBoundingClientRect()
    const x = start.left + start.width / 2
    const y = start.top + start.height / 2
    await holdTab('properties', x, y)
    const line = frame.querySelector<HTMLElement>('[data-part="drop-line"]')!
    const box = line.getBoundingClientRect()
    // 框住的是整栏
    expect([frame.hasAttribute('data-panel-drag'), line.hidden, line.getAttribute('data-kind'), box.width >= start.width - 1]).toEqual([true, false, 'dock', true])
    pointer(document, 'pointerup', x, y)
    await settle()
    expect([stackOf('properties'), tabsIn('start'), tabOf('properties').getAttribute('aria-selected')]).toEqual(['start', ['palette', 'outline', 'properties'], 'true'])
    expect(seen.map(change => [change.reason, change.layout.docks.start, change.layout.active.start])).toEqual([['move', ['palette', 'outline', 'properties'], 'properties']])
    expect(frame.querySelector('[data-part="stack"][data-position="end"]')).toBeNull()
    expect([frame.hasAttribute('data-panel-drag'), line.hidden]).toEqual([false, true])
  })

  it('拖到两枚选项卡之间：插入线竖在那里，松手插进去；在同一栏里拖是调先后', async () => {
    const bar = barOf('start').getBoundingClientRect()
    const gap = tabOf('outline').getBoundingClientRect()
    await holdTab('properties', gap.left + 2, bar.top + bar.height / 2)
    const line = frame.querySelector<HTMLElement>('[data-part="drop-line"]')!
    const box = line.getBoundingClientRect()
    expect([line.hidden, line.getAttribute('data-kind'), Math.abs(box.left + box.width / 2 - gap.left) < 4, Math.round(box.height)]).toEqual([false, 'tab', true, Math.round(bar.height)])
    pointer(document, 'pointerup', gap.left + 2, bar.top + bar.height / 2)
    await settle()
    expect([seen.at(-1)!.layout.docks.start, tabsIn('start')]).toEqual([['palette', 'properties', 'outline'], ['palette', 'properties', 'outline']])

    const first = tabOf('palette').getBoundingClientRect()
    await dragTab('outline', first.left + 2, first.top + first.height / 2)
    expect([seen.at(-1)!.reason, tabsIn('start')]).toEqual(['move', ['outline', 'palette', 'properties']])
  })

  it('拖到画布上松手：在松手处浮出成小窗，卡片搬进小窗，小窗的位置按外框算', async () => {
    const canvas = region('canvas').getBoundingClientRect()
    const x = canvas.left + canvas.width / 2
    const y = canvas.top + canvas.height / 2
    await dragTab('properties', x, y)
    const float = frame.querySelector<HTMLElement>('xh-floating-panel[data-part="float"][data-region="properties"]')!
    expect(float).not.toBeNull()
    const change = seen.at(-1)!
    expect(change.reason).toBe('float')
    const rect = change.layout.floating.properties!
    const content = float.querySelector('[data-xh-part="content"]')!.getBoundingClientRect()
    const box = frame.getBoundingClientRect()
    expect([Math.round(content.left - box.left), Math.round(content.top - box.top)]).toEqual([rect.x, rect.y])
    expect(content.left).toBeLessThan(x)
    expect(content.top).toBeLessThan(y)
    expect(region('properties').closest('xh-floating-panel')).toBe(float)
  })

  it('锁住、关不掉也挪不动的面板没有「更多」钮，收起只有下栏有；浮出后这几颗钮在小窗的标题栏上', async () => {
    frame.regions = [
      { name: 'canvas', position: 'center' },
      { name: 'palette', position: 'start', title: '物料', minimizable: false, closable: false, movable: false, floatable: false },
      { name: 'outline', position: 'end', title: '结构' },
      { name: 'issues', position: 'bottom', title: '问题' },
    ]
    frame.layoutPolicy = { panels: { outline: 'locked' } }
    await settle()
    const shown = (name: string): string[] => Array.from(toolsOf(name).querySelectorAll<HTMLElement>(':scope > button'))
      .filter(button => button.checkVisibility())
      .map(button => button.dataset.part!)
    expect([shown('palette'), shown('outline'), shown('issues')]).toEqual([[], [], ['panel-minimize', 'panel-menu-trigger']])
    frame.floatPanel('issues', { x: 100, y: 100, width: 260, height: 200 })
    await settle()
    expect([toolsOf('issues'), barOf('bottom')]).toEqual([null, null])
  })

  it('浮出的小窗挪出外框时夹回框内，松手时派发一次 float', async () => {
    frame.floatPanel('properties', { x: 100, y: 100, width: 260, height: 200 })
    await settle()
    seen.length = 0
    const float = frame.querySelector<HTMLElement>('xh-floating-panel[data-part="float"]')!
    const handle = float.querySelector<HTMLElement>('[data-xh-part="drag-trigger"]')!.getBoundingClientRect()
    const x = handle.left + handle.width / 2
    const y = handle.top + handle.height / 2
    pointer(float.querySelector('[data-xh-part="drag-trigger"]')!, 'pointerdown', x, y)
    pointer(document, 'pointermove', x - 50, y - 50)
    pointer(document, 'pointermove', x - 600, y - 600)
    pointer(document, 'pointerup', x - 600, y - 600)
    await settle()
    const box = frame.getBoundingClientRect()
    const content = float.querySelector('[data-xh-part="content"]')!.getBoundingClientRect()
    expect([Math.round(content.left), Math.round(content.top)]).toEqual([Math.round(box.left), Math.round(box.top)])
    expect(seen.map(change => [change.reason, change.layout.floating.properties])).toEqual([['float', { x: 0, y: 0, width: 260, height: 200 }]])
    await new Promise(resolve => setTimeout(resolve, 400))
    expect(seen).toHaveLength(1)
  })

  it('拖着小窗的标题栏：空栏那一侧出停靠条，松在上面吸回那一栏，派发 dock；松在另一栏的正文上并进那一栏', async () => {
    const rect = { x: 400, y: 200, width: 260, height: 200 }
    /** 按住小窗标题栏拖到 (x, y)，不松手。 */
    const hold = async (x: () => number, y: () => number): Promise<void> => {
      const trigger = frame.querySelector<HTMLElement>('xh-floating-panel[data-part="float"] [data-xh-part="drag-trigger"]')!
      const handle = trigger.getBoundingClientRect()
      const startX = handle.left + handle.width / 2
      const startY = handle.top + handle.height / 2
      pointer(trigger, 'pointerdown', startX, startY)
      pointer(document, 'pointermove', startX - 20, startY)
      pointer(document, 'pointermove', startX - 40, startY)
      await new Promise(resolve => requestAnimationFrame(resolve))
      pointer(document, 'pointermove', x(), y())
    }
    frame.floatPanel('properties', rect)
    await settle()
    seen.length = 0
    const strip = frame.querySelector<HTMLElement>('[data-part="drop-edge"][data-dock="end"]')!
    const edge = (): DOMRect => strip.getBoundingClientRect()
    await hold(() => edge().left + edge().width / 2, () => edge().top + edge().height / 2)
    expect([frame.hasAttribute('data-panel-drag'), strip.hasAttribute('data-active')]).toEqual([true, true])
    pointer(document, 'pointerup', edge().left + edge().width / 2, edge().top + edge().height / 2)
    await settle()
    expect(frame.hasAttribute('data-panel-drag')).toBe(false)
    expect(seen.map(change => [change.reason, change.layout.docks.end, change.layout.floating])).toEqual([['dock', ['properties'], {}]])
    expect([frame.querySelector('xh-floating-panel[data-part="float"]'), stackOf('properties')]).toEqual([null, 'end'])

    frame.floatPanel('properties', rect)
    await settle()
    const start = region('palette').getBoundingClientRect()
    await hold(() => start.left + 40, () => start.top + 200)
    pointer(document, 'pointerup', start.left + 40, start.top + 200)
    await settle()
    expect([seen.at(-1)!.reason, tabsIn('start'), seen.at(-1)!.layout.active.start]).toEqual(['dock', ['palette', 'outline', 'properties'], 'properties'])
  })

  it('同一栏的面板只翻开一页，翻开的那页占满选项卡行以下；点选项卡换页，按 Delete 隐藏那一块', async () => {
    const dock = frame.querySelector('[data-part="dock"][data-dock="start"]')!.getBoundingClientRect()
    const bar = barOf('start').getBoundingClientRect()
    const full = (name: string): boolean => {
      const box = region(name).getBoundingClientRect()
      return region(name).checkVisibility() && Math.abs(box.top - bar.bottom) <= 1 && Math.abs(box.bottom - dock.bottom) <= 2
    }
    // 内容比一栏高时在面板里面滚，不把别的撑走
    frame.querySelector<HTMLElement>('[slot="palette"]')!.style.cssText = 'flex:none;height:2000px'
    await settle()
    const body = region('palette').querySelector(':scope > [data-part="panel-body"]')!
    expect([full('palette'), region('outline').checkVisibility(), body.scrollHeight > body.clientHeight]).toEqual([true, false, true])
    await userEvent.click(tabOf('outline'))
    await settle()
    expect([region('palette').checkVisibility(), full('outline'), seen.map(change => change.reason)]).toEqual([false, true, ['activate']])
    tabOf('outline').focus()
    await userEvent.keyboard('{Delete}')
    await settle()
    expect([tabsIn('start'), full('palette'), frame.resolvedLayout.hidden]).toEqual([['palette'], true, ['outline']])
  })

  it('收起、更多与小窗的停靠各画各的图形；下栏收起后收起钮换成朝上的图形', async () => {
    const glyph = (element: Element): string => {
      const style = getComputedStyle(element, '::before')
      return style.getPropertyValue('mask-image') || style.getPropertyValue('-webkit-mask-image')
    }
    const button = (part: string): HTMLElement => toolsOf('issues').querySelector<HTMLElement>(`[data-part="${part}"]`)!
    const [minimize, menu] = ['panel-minimize', 'panel-menu-trigger'].map(part => glyph(button(part)))
    expect(new Set([minimize, menu, 'none', '']).size).toBe(4)
    frame.setPanelMinimized('issues', true)
    await settle()
    const folded = glyph(button('panel-minimize'))
    expect([folded === minimize, folded === menu]).toEqual([false, false])
    frame.floatPanel('properties', { x: 200, y: 200, width: 260, height: 200 })
    await settle()
    const dock = frame.querySelector<HTMLElement>('xh-floating-panel[data-part="float"] [data-part="float-dock"]')!
    expect([glyph(dock) === menu, glyph(dock) === minimize, glyph(dock) === folded]).toEqual([false, false, false])
  })

  it('下栏收起：只剩选项卡那一行高，画布多出来；点选项卡展开，高度回到原来的', async () => {
    const before = { canvas: region('canvas').getBoundingClientRect().height, dock: frame.querySelector('[data-part="dock"][data-dock="bottom"]')!.getBoundingClientRect().height }
    frame.setPanelMinimized('issues', true)
    await settle()
    const dock = (): number => frame.querySelector('[data-part="dock"][data-dock="bottom"]')!.getBoundingClientRect().height
    const bar = barOf('bottom').getBoundingClientRect().height
    expect(dock()).toBeLessThan(bar + 8)
    expect(dock()).toBeGreaterThanOrEqual(bar - 1)
    expect(region('issues').checkVisibility()).toBe(false)
    expect(region('canvas').getBoundingClientRect().height).toBeGreaterThan(before.canvas + 40)
    await userEvent.click(tabOf('issues'))
    await settle()
    expect([Math.round(dock()), region('issues').checkVisibility(), frame.resolvedLayout.minimized]).toEqual([Math.round(before.dock), true, []])
  })
})

/** 一块面板的「更多」钮。 */
function menuTriggerOf(name: string): HTMLButtonElement {
  return toolsOf(name).querySelector<HTMLButtonElement>('[data-part="panel-menu-trigger"]')!
}

/** 此刻开着的面板菜单。 */
function openMenus(): HTMLElement[] {
  return Array.from(frame.querySelectorAll<HTMLElement & { open?: boolean }>('[data-part="menus"] > xh-menu')).filter(menu => menu.open === true)
}

describe('<xh-designer-frame> 小窗与面板菜单（Chromium）', () => {
  it('小窗与菜单的宿主不占排版：往里放一块升级前那样的静态大块，画布的位置与大小不变', async () => {
    const before = region('canvas').getBoundingClientRect()
    for (const part of ['floats', 'menus']) {
      const block = document.createElement('div')
      block.style.cssText = 'width:1200px;height:520px'
      frame.querySelector(`[data-part="${part}"]`)!.append(block)
      const after = region('canvas').getBoundingClientRect()
      expect([after.left, after.top, after.width, after.height]).toEqual([before.left, before.top, before.width, before.height])
      block.remove()
    }
  })

  it('键盘在「更多」菜单里选「移到右侧」：面板挪到右栏，菜单收起，焦点回到挪过去的那块面板的「更多」钮', async () => {
    menuTriggerOf('palette').focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(openMenus()).toHaveLength(1)
    const first = document.activeElement as HTMLElement
    expect(first.textContent).toBe('Move to right side')
    await userEvent.keyboard('{Enter}')
    await settle()
    expect(stackOf('palette')).toBe('end')
    expect(openMenus()).toEqual([])
    expect(document.activeElement).toBe(menuTriggerOf('palette'))
    expect(menuTriggerOf('palette').getAttribute('aria-expanded')).not.toBe('true')
  })

  it('窄屏抽屉里用「更多」菜单隐藏最后一块面板：抽屉随之收起，菜单收起，不报 core.layer.dispose-not-top', async () => {
    const records: DiagnosticRecord[] = []
    resetDiagnostics()
    setDiagnosticsLevel('warn')
    setDiagnosticsDedupe(false)
    setDiagnosticsConsoleOutput(false)
    const off = onDiagnostic(record => void records.push(record))
    await page.viewport(375, 700)
    try {
      frame.style.cssText = 'position:fixed;inset:0'
      frame.setPanelVisible('outline', false)
      await settle()
      expect(frame.narrow).toBe(true)
      frame.openDrawer = 'start'
      await settle()
      await userEvent.click(menuTriggerOf('palette'))
      await settle()
      const hide = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(item => item.textContent === 'Hide')!
      await userEvent.click(hide)
      for (let round = 0; round < 30; round++)
        await new Promise(resolve => requestAnimationFrame(resolve))
      expect(frame.resolvedLayout.hidden).toContain('palette')
      expect(frame.openDrawer).toBeUndefined()
      expect(openMenus()).toEqual([])
      expect(records.map(record => record.code)).not.toContain('core.layer.dispose-not-top')
    }
    finally {
      off()
      resetDiagnostics()
      await page.viewport(1280, 800)
    }
  })

  it('浮出的小窗：缺省大小有下限；帮助钮在小窗的标题栏上，正文上面没有空着的一行；内容比小窗高时正文能滚；吸回后帮助钮回到选项卡行', async () => {
    frame.regions = frame.regions!.map(item => item.name === 'outline' ? { ...item, help: '页面上的元素' } : item)
    frame.querySelector<HTMLElement>('[slot="outline"]')!.style.cssText = 'flex:none;height:900px'
    await settle()
    frame.floatPanel('outline')
    await settle()
    const float = frame.querySelector<HTMLElement>('xh-floating-panel[data-region="outline"]')!
    const content = float.querySelector<HTMLElement>('[data-part="content"]')!.getBoundingClientRect()
    expect(content.width).toBeGreaterThanOrEqual(280)
    expect(content.height).toBeGreaterThanOrEqual(240)
    expect(float.querySelector('[data-xh-part="header"] [data-part="panel-help-tip"], [data-part="header"] [data-part="panel-help-tip"]')).not.toBeNull()
    expect(headerOf('outline').hidden).toBe(true)
    const body = region('outline').querySelector<HTMLElement>(':scope > [data-part="panel-body"]')!
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(content.bottom + 1)
    body.scrollTop = 120
    expect(body.scrollTop).toBeGreaterThan(0)
    frame.dockPanel('outline')
    await settle()
    expect(toolsOf('outline').querySelector('[data-part="panel-help-tip"]')).not.toBeNull()
    expect([toolsOf('outline').checkVisibility(), headerOf('outline').hidden]).toEqual([true, true])
  })
})

/** 画布区此刻的宽高（取整）。 */
function canvasSize(): [number, number] {
  const box = region('canvas').getBoundingClientRect()
  return [Math.round(box.width), Math.round(box.height)]
}

describe('<xh-designer-frame> 方法改布局之后（Chromium）', () => {
  const changes: [string, () => void][] = [
    ['翻页', () => frame.activatePanel('outline')],
    ['换栏', () => frame.movePanel('palette', 'end')],
    ['收起', () => frame.setPanelMinimized('issues', true)],
    ['全部隐藏', () => frame.toggleAllPanels()],
    ['还原显隐', () => frame.restorePanels()],
    ['恢复默认', () => frame.resetLayout()],
  ]

  it('换栏、翻页、收起、全部显隐、还原与恢复默认之后，焦点仍在原来持有它的元素上：画布里的与挪走的面板里的都是', async () => {
    const inCanvas = document.createElement('button')
    inCanvas.textContent = '画布'
    region('canvas').querySelector(':scope > div:not([data-scope])')!.append(inCanvas)
    const inPalette = document.createElement('button')
    inPalette.textContent = '物料'
    frame.querySelector('[slot="palette"]')!.append(inPalette)
    await settle()
    for (const [label, change] of changes) {
      inCanvas.focus()
      change()
      await settle()
      expect([label, document.activeElement]).toEqual([label, inCanvas])
    }
    inPalette.focus()
    frame.movePanel('palette', 'end')
    await settle()
    expect(document.activeElement).toBe(inPalette)
  })

  it('layout-change 之后排下的更新里量到的画布就是排好以后的大小，不是新分隔条接线前的半成品', async () => {
    const measured: [number, number][] = []
    frame.addEventListener('layout-change', () => queueMicrotask(() => void measured.push(canvasSize())))
    for (const [label, change] of changes) {
      measured.length = 0
      change()
      await settle()
      expect([label, measured]).toEqual([label, [canvasSize()]])
    }
  })
})

describe('<xh-designer-frame> 选项卡行的操作区（Chromium）', () => {
  it('左栏窄时操作区放不下的钮收进「更多」菜单、排在最前，命令条自己的「更多」不出现，选项卡的字不被挤没；选了就执行', async () => {
    const ran: string[] = []
    const icon = { name: 'dot', viewBox: '0 0 24 24', nodes: [{ tag: 'circle' as const, attrs: { cx: '12', cy: '12', r: '6' } }] }
    const ids = ['a', 'b', 'c', 'd', 'e', 'f']
    const commands = new Map(ids.map(id => [id, { id, label: `操作 ${id}`, icon, run: () => void ran.push(id) }]))
    const actions = createPanelActions<undefined>(document, 'palette')
    frame.append(actions.element)
    actions.update(ids, commands, undefined, '物料操作')
    await settle()
    await settle()
    const label = tabOf('palette').querySelector<HTMLElement>('[data-part="tab-label"]')!
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth + 1)
    const bar = barOf('start').getBoundingClientRect()
    const buttons = Array.from(toolsOf('palette').querySelectorAll<HTMLButtonElement>('[data-part="panel-actions"] button[value]'))
    const hidden = buttons.filter(button => button.hidden).map(button => button.value)
    expect(hidden.length).toBeGreaterThan(0)
    expect(buttons.filter(button => !button.hidden).every(button => button.getBoundingClientRect().right <= bar.right + 1)).toBe(true)
    const own = toolsOf('palette').querySelector<HTMLElement>('[data-part="panel-actions"] [data-part="overflow-trigger"]')
    expect(own === null || own.getBoundingClientRect().width === 0).toBe(true)
    await userEvent.click(menuTriggerOf('palette'))
    await settle()
    const items = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(item => item.checkVisibility())
    expect(items().slice(0, hidden.length).map(item => item.textContent)).toEqual(hidden.map(id => `操作 ${id}`))
    await userEvent.click(items()[0]!)
    await settle()
    expect(ran).toEqual([hidden[0]])
    actions.element.remove()
  })

  it('操作区里不会自己收起的作者内容放不下时排到选项卡行下面一行，不压选项卡与操作钮；栏宽够了回到同一行', async () => {
    const filter = document.createElement('div')
    filter.slot = 'palette-actions'
    filter.style.cssText = 'display:flex;flex:none;width:150px;height:24px'
    const toggle = document.createElement('button')
    toggle.textContent = '0 个警告'
    toggle.style.cssText = 'flex:1'
    filter.append(toggle)
    frame.append(filter)
    await settle()
    await settle()
    const box = (element: Element): DOMRect => element.getBoundingClientRect()
    const menu = menuTriggerOf('palette')
    const bar = barOf('start')
    expect(box(filter).right).toBeLessThanOrEqual(box(bar).right + 0.5)
    expect([box(filter).top >= box(bar).bottom - 0.5, headerOf('palette').contains(filter)]).toEqual([true, true])
    for (const button of [menu, toggle, tabOf('palette'), tabOf('outline')]) {
      const rect = box(button)
      expect(button.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))).toBe(true)
    }
    // 键盘顺序与看到的一致：选项卡行的钮在前，下面一行的操作区在后
    expect(menu.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    frame.style.width = '2400px'
    await settle()
    await settle()
    expect([bar.contains(filter), box(filter).top < box(menu).bottom, box(filter).right <= box(menu).left + 0.5]).toEqual([true, true, true])
    filter.remove()
  })
})
