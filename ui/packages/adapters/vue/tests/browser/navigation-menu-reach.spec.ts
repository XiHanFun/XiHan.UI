// 指针与键盘都要够得着面板。入口与面板之间隔着一段空隙，指针从入口划向面板先离开整套导航，
// 等满收起延时之前进了面板即留住；面板装在共享外壳里时外壳在文档序上排在整条列表之后，
// Tab 仍从展开的入口进面板、走完面板到下一项，走出导航的那一下交给浏览器接着走。
// 指针穿过空隙与浏览器默认的 Tab 移动只有真实浏览器跑得出来
import type { App } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cdp, userEvent } from 'vitest/browser'
import { createApp, h, nextTick } from 'vue'
import {
  XhNavigationMenuContent,
  XhNavigationMenuItem,
  XhNavigationMenuLink,
  XhNavigationMenuList,
  XhNavigationMenuRoot,
  XhNavigationMenuTrigger,
  XhNavigationMenuViewport,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ENTRIES = [
  { value: 'products', label: '产品', links: ['云服务器', '对象存储'] },
  { value: 'docs', label: '文档', links: ['快速上手', '接口参考'] },
]

let app: App | null = null

afterEach(async () => {
  app?.unmount()
  app = null
  document.body.innerHTML = ''
  await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 })
})

async function moveTo(x: number, y: number): Promise<void> {
  await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
}

function center(el: Element): { x: number, y: number } {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

/** 列表里两个入口加一条直达链接，面板放在入口隔壁或共享外壳里；导航之后跟一个按钮，Tab 走出导航落在它上面 */
async function mount(options: { viewport: boolean, gap?: string }): Promise<void> {
  const host = document.createElement('div')
  host.style.cssText = 'padding: 40px;'
  document.body.append(host)
  const content = (entry: typeof ENTRIES[number]) => h(XhNavigationMenuContent, { value: entry.value }, () =>
    entry.links.map(link => h(XhNavigationMenuLink, { href: `#${link}` }, () => link)))
  app = createApp({
    render: () => [
      h(XhNavigationMenuRoot, { style: options.gap ? { '--xh-navigation-menu-content-offset': options.gap } : undefined }, () => [
        h(XhNavigationMenuList, null, () => [
          ...ENTRIES.map(entry => h(XhNavigationMenuItem, null, () => [
            h(XhNavigationMenuTrigger, { value: entry.value }, () => entry.label),
            options.viewport ? null : content(entry),
          ])),
          h(XhNavigationMenuItem, null, () => h(XhNavigationMenuLink, { href: '#blog' }, () => '博客')),
        ]),
        options.viewport ? h(XhNavigationMenuViewport, null, () => ENTRIES.map(content)) : null,
      ]),
      h('button', { type: 'button', id: 'after-nav' }, '导航之后'),
    ],
  })
  app.mount(host)
  await nextTick()
  await nextTick()
}

function trigger(value: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='navigation-menu'][data-part='trigger'][data-value='${value}']`)!
}

function link(label: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='navigation-menu'][data-part='link'][href='#${label}']`)!
}

describe('navigationMenu 指针够得着面板', () => {
  it('从入口划向面板要穿过一段空隙：离开导航不当场收起，进了面板就留住；真的离开等满收起延时', async () => {
    await mount({ viewport: false, gap: '12px' })
    const products = trigger('products')
    const start = center(products)
    await moveTo(start.x, start.y)
    await vi.waitFor(() => expect(products.getAttribute('aria-expanded')).toBe('true'))

    // 空隙里的那一点不属于导航的任何部件：指针停在这里即已离开整套导航
    const gapY = products.getBoundingClientRect().bottom + 6
    const root = products.closest('[data-part="root"]')!
    expect(root.contains(document.elementFromPoint(start.x, gapY))).toBe(false)
    await moveTo(start.x, gapY)
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(products.getAttribute('aria-expanded')).toBe('true')

    const inside = center(link('云服务器'))
    await moveTo(inside.x, inside.y)
    await new Promise(resolve => setTimeout(resolve, 500))
    expect(products.getAttribute('aria-expanded')).toBe('true')

    await moveTo(0, 0)
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(products.getAttribute('aria-expanded')).toBe('true')
    await vi.waitFor(() => expect(products.getAttribute('aria-expanded')).toBe('false'))
  })
})

describe('navigationMenu 共享外壳里的 Tab 顺序', () => {
  it('tab 从展开的入口进面板、走完面板到下一个入口；Shift+Tab 从面板开头回到入口', async () => {
    await mount({ viewport: true })
    trigger('products').focus()
    await userEvent.keyboard('{Enter}')
    expect(trigger('products').getAttribute('aria-expanded')).toBe('true')

    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(link('云服务器'))
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(link('对象存储'))
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement).toBe(link('云服务器'))
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement).toBe(trigger('products'))

    await userEvent.keyboard('{Tab}{Tab}{Tab}')
    expect(document.activeElement).toBe(trigger('docs'))
  })

  it('面板之后再没有入口：从列表末尾按 Tab 越过外壳里那张面板，走出导航', async () => {
    await mount({ viewport: true })
    trigger('docs').focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Tab}{Tab}')
    expect(document.activeElement).toBe(link('接口参考'))
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(link('blog'))
    // 文档序里博客之后就是外壳里展开着的那张面板：这一下要越过它
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(document.getElementById('after-nav'))
  })
})
