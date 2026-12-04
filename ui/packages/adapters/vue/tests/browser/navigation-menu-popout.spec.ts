// 侧向弹出的子级：贴着开关行尾一侧落位，起始缘压在外一层浮面的外缘上（两道描边叠成一道，中间不留缝），
// 首行与开关同高；逐层往外弹；rtl 往左；行尾空间不够翻到另一侧。悬停弹出、指针横着划进子级不收起面板
import type { NavigationMenuNode } from '@xihan-ui/headless'
import type { App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cdp, page, userEvent } from 'vitest/browser'
import { createApp, h, nextTick } from 'vue'
import { XhNavigationMenuRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const collection: NavigationMenuNode[] = [{
  value: 'products',
  label: '产品',
  children: [
    { value: 'overview', label: '产品概览', href: '#overview' },
    {
      value: 'adapters',
      label: '框架适配器',
      children: [
        { value: 'vue', label: 'Vue', href: '#vue' },
        { value: 'ecosystem', label: '生态', children: [{ value: 'router', label: 'Router', href: '#router' }] },
      ],
    },
    { value: 'tools', label: '开发工具', children: [{ value: 'cli', label: '命令行', href: '#cli' }] },
  ],
}]

let app: App | null = null
let host: HTMLElement | null = null

// 视口放宽到三层浮面横着排得下：窄视口里第三层本就该翻面
beforeEach(async () => {
  await page.viewport(1000, 700)
})

afterEach(async () => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
  await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 })
})

async function mountNav(options: { dir?: 'rtl', alignEnd?: boolean } = {}): Promise<void> {
  host = document.createElement('div')
  if (options.dir)
    host.dir = options.dir
  // 贴到视口行尾：子级在行尾那一侧放不下，翻到另一侧
  if (options.alignEnd)
    host.style.cssText = 'position: fixed; inset-block-start: 0; inset-inline-end: 0;'
  document.body.append(host)
  app = createApp({ render: () => h(XhNavigationMenuRoot, { collection, defaultValue: 'products', branchPopout: true }) })
  app.mount(host)
  await nextTick()
  await nextTick()
}

function byValue(part: string, value: string): HTMLElement {
  const el = host!.querySelector<HTMLElement>(`[data-scope='navigation-menu'][data-part='${part}'][data-value='${value}']`)
  if (!el)
    throw new Error(`找不到 ${part}=${value}`)
  return el
}

function panel(): HTMLElement {
  return host!.querySelector<HTMLElement>(`[data-scope='navigation-menu'][data-part='content'][data-state='open']`)!
}

async function openBranch(value: string): Promise<HTMLElement> {
  await userEvent.click(byValue('branch-trigger', value))
  const content = byValue('branch-content', value)
  await vi.waitFor(() => {
    expect(content.hasAttribute('data-positioned')).toBe(true)
    expect(getComputedStyle(content).opacity).toBe('1')
  })
  return content
}

/** 外一层浮面的行尾外缘减去它的描边：子级的起始缘应当落在这里 */
function innerEndEdge(surface: HTMLElement, dir: 'ltr' | 'rtl'): number {
  const rect = surface.getBoundingClientRect()
  const style = getComputedStyle(surface)
  return dir === 'ltr' ? rect.right - Number.parseFloat(style.borderRightWidth) : rect.left + Number.parseFloat(style.borderLeftWidth)
}

function firstRow(content: HTMLElement): HTMLElement {
  return content.querySelector<HTMLElement>(`:scope > [data-part='link'], :scope > [data-part='branch-trigger']`)!
}

describe('navigation-menu 子级侧向弹出的落位', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    it(`${dir}：贴着开关往行尾一侧弹出，起始缘压在面板的描边上、首行与开关同高；再往里一层贴着上一层`, async () => {
      await mountNav(dir === 'rtl' ? { dir } : {})
      const trigger = byValue('branch-trigger', 'adapters')
      const content = await openBranch('adapters')
      const rect = content.getBoundingClientRect()
      expect(content.getAttribute('data-placement')).toBe(dir === 'ltr' ? 'right-start' : 'left-start')
      expect(dir === 'ltr' ? rect.left : rect.right).toBeCloseTo(innerEndEdge(panel(), dir), 0)
      expect(firstRow(content).getBoundingClientRect().top).toBeCloseTo(trigger.getBoundingClientRect().top, 0)
      expect(trigger.hasAttribute('data-in-path')).toBe(true)

      const nested = await openBranch('ecosystem')
      const nestedRect = nested.getBoundingClientRect()
      expect(dir === 'ltr' ? nestedRect.left : nestedRect.right).toBeCloseTo(innerEndEdge(content, dir), 0)
      expect(firstRow(nested).getBoundingClientRect().top).toBeCloseTo(byValue('branch-trigger', 'ecosystem').getBoundingClientRect().top, 0)
    })
  }

  it('行尾空间不够：翻到另一侧，结束缘压在面板的描边上', async () => {
    await mountNav({ alignEnd: true })
    const content = await openBranch('adapters')
    expect(content.getAttribute('data-placement')).toBe('left-start')
    expect(content.getBoundingClientRect().right).toBeCloseTo(innerEndEdge(panel(), 'rtl'), 0)
  })

  it('悬停开关弹出；指针横着进子级、再进下一层，面板与外层子级都开着；悬停面板里另一行收起', async () => {
    await mountNav()
    await userEvent.hover(byValue('branch-trigger', 'adapters'))
    const content = byValue('branch-content', 'adapters')
    await vi.waitFor(() => expect(content.hasAttribute('data-positioned')).toBe(true))
    await userEvent.hover(byValue('branch-trigger', 'ecosystem'))
    const nested = byValue('branch-content', 'ecosystem')
    await vi.waitFor(() => expect(nested.hasAttribute('data-positioned')).toBe(true))
    await userEvent.hover(nested.querySelector<HTMLElement>(`[data-part='link']`)!)
    expect(panel()).not.toBeNull()
    expect(byValue('branch-trigger', 'adapters').getAttribute('aria-expanded')).toBe('true')

    await userEvent.hover(host!.querySelector<HTMLElement>(`[data-part='link'][href='#overview']`)!)
    await vi.waitFor(() => expect(byValue('branch-trigger', 'adapters').getAttribute('aria-expanded')).toBe('false'))
    // 收起的子级淡出播完才落成 visibility: hidden
    await vi.waitFor(() => expect(getComputedStyle(content).visibility).toBe('hidden'))
  })
})

describe('navigation-menu 子级侧向弹出的换枝', () => {
  async function moveTo(x: number, y: number): Promise<void> {
    await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  }

  function center(el: Element): { x: number, y: number } {
    const box = el.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }

  it('直着划到同层另一枝：只等悬停意图就换过去，不等收起延时', async () => {
    await mountNav()
    const adapters = byValue('branch-trigger', 'adapters')
    const tools = byValue('branch-trigger', 'tools')
    const from = center(adapters)
    await moveTo(from.x, from.y)
    await vi.waitFor(() => expect(adapters.getAttribute('aria-expanded')).toBe('true'))
    const to = center(tools)
    await moveTo(from.x, (from.y + to.y) / 2)
    await moveTo(to.x, to.y)
    // 悬停意图 100ms，收起延时 300ms：200ms 时应当已经换过去
    await new Promise(resolve => setTimeout(resolve, 200))
    expect(tools.getAttribute('aria-expanded')).toBe('true')
    expect(adapters.getAttribute('aria-expanded')).toBe('false')
  })

  it('斜着划向子级的下半截、路过下一行：子级留着，指针进得去', async () => {
    await mountNav()
    const adapters = byValue('branch-trigger', 'adapters')
    const tools = byValue('branch-trigger', 'tools')
    // 从行首出发、落到子级第二行的下沿：中途必然先低过这一行的下沿，压进下一行
    const from = { x: adapters.getBoundingClientRect().left + 12, y: center(adapters).y }
    await moveTo(from.x, from.y)
    const content = byValue('branch-content', 'adapters')
    await vi.waitFor(() => expect(content.hasAttribute('data-positioned')).toBe(true))
    const ecosystem = byValue('branch-trigger', 'ecosystem').getBoundingClientRect()
    const target = { x: ecosystem.left + ecosystem.width / 2, y: ecosystem.bottom - 4 }
    // 终点在子级里、路线穿过下一行：沿直线逐帧走过去
    const steps = 12
    let crossed = false
    for (let i = 1; i <= steps; i++) {
      const x = from.x + (target.x - from.x) * i / steps
      const y = from.y + (target.y - from.y) * i / steps
      await moveTo(x, y)
      // 在下一行上多停一会儿：超过悬停意图、不到停滞上限，赶路途中不该换过去
      const over = tools.contains(document.elementFromPoint(x, y))
      await new Promise(resolve => setTimeout(resolve, over && !crossed ? 150 : 30))
      crossed ||= over
    }
    expect(crossed).toBe(true)
    await new Promise(resolve => setTimeout(resolve, 400))
    expect(adapters.getAttribute('aria-expanded')).toBe('true')
    expect(tools.getAttribute('aria-expanded')).toBe('false')
  })

  it('箭头收着指向弹出的那一侧，弹出着掉头朝行首', async () => {
    await mountNav()
    const indicator = byValue('branch-trigger', 'adapters').querySelector<HTMLElement>(`[data-part='branch-indicator']`)!
    expect(getComputedStyle(indicator).rotate).toMatch(/^(none|0deg)$/)
    await openBranch('adapters')
    await vi.waitFor(() => expect(getComputedStyle(indicator).rotate).toBe('180deg'))
  })
})
