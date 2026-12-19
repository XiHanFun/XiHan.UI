// 标准结构的虚拟化开关：一万条选项只写 virtual，浮层里只铺滚到的那一屏，键盘仍跨完整 collection。
//
// 只有真实浏览器量得出来：视口要靠浮层外壳的高度上限收住才会滚，jsdom 不排版，内核会以为一屏装得下全部。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h, nextTick, ref } from 'vue'
import { XhSelectRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const OPTIONS = Array.from({ length: 10_000 }, (_, index) => ({ value: `option-${index + 1}`, label: `选项 ${index + 1}` }))

/** 窗口里能铺的上限：浮层一屏十来条，加上前后的预渲染，远小于一万。 */
const WINDOW_LIMIT = 60

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

function items(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-scope="select"][data-part="item"]')]
}

function highlighted(): string | null {
  const el = items().find(item => item.hasAttribute('data-highlighted'))
  return el?.getAttribute('data-value') ?? el?.getAttribute('value') ?? null
}

async function frames(count = 2): Promise<void> {
  await nextTick()
  for (let i = 0; i < count; i++)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
}

describe('选择器的 virtual 开关', () => {
  it('一万条只铺一屏；视口被浮层收住、由它来滚；End 跨完整 collection 选到末项', async () => {
    const value = ref<string[] | null>(null)
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({
      render: () => h(XhSelectRoot, {
        'collection': OPTIONS,
        'virtual': true,
        'label': '长列表',
        'placeholder': '请选择',
        'onUpdate:value': (next: string[]) => {
          value.value = next
        },
      }),
    })
    app.mount(host)
    // 挂载即展开：虚拟化那一块还在路上，展开那一刻的落焦会扑空，要靠它到了之后补回来
    document.querySelector<HTMLElement>('[data-scope="select"][data-part="trigger"]')!.click()
    await expect.poll(() => items().length).toBeGreaterThan(0)
    await frames()

    expect(items().length).toBeLessThanOrEqual(WINDOW_LIMIT)
    const viewport = document.querySelector<HTMLElement>('[data-scope="select"][data-part="content"] > [data-scope="virtualizer"][data-part="viewport"]')!
    expect(viewport).not.toBeNull()
    // 视口被浮层的高度上限收住，撑出总长的是里面的内容层
    expect(viewport.clientHeight).toBeGreaterThan(0)
    expect(viewport.clientHeight).toBeLessThan(600)
    expect(viewport.scrollHeight).toBeGreaterThan(OPTIONS.length * 20)
    // 列表仍是 listbox，条目照旧在它里面
    expect(document.querySelector('[data-scope="select"][data-part="list"]')!.getAttribute('role')).toBe('listbox')

    // 键盘跨完整 collection：End 把末项滚进窗口并高亮，回车选中
    // 虚拟化那一块到了才补落焦：等焦点进了浮层再按键，之前按下的键本来就落空
    await expect.poll(() => document.querySelector('[data-scope="select"][data-part="content"]')!.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{End}')
    await expect.poll(highlighted).toBe('option-10000')
    expect(items().length).toBeLessThanOrEqual(WINDOW_LIMIT)
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => value.value).toEqual(['option-10000'])
    expect(document.querySelector('[data-scope="select"][data-part="value-text"]')!.textContent).toBe('选项 10000')
  })

  it('lazyMount：第一次展开才铺列表，虚拟化那一块随之加载，焦点照样落进列表', async () => {
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({ render: () => h(XhSelectRoot, { collection: OPTIONS, virtual: true, lazyMount: true, placeholder: '请选择' }) })
    app.mount(host)
    await frames()
    expect(items()).toEqual([])
    document.querySelector<HTMLElement>('[data-scope="select"][data-part="trigger"]')!.click()
    await expect.poll(() => items().length).toBeGreaterThan(0)
    expect(items().length).toBeLessThanOrEqual(WINDOW_LIMIT)
    await expect.poll(() => document.querySelector('[data-scope="select"][data-part="content"]')!.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{End}')
    await expect.poll(highlighted).toBe('option-10000')
  })

  it('滚轮把焦点条目滚出窗口：焦点交给列表本体、不滚回去，方向键从原来那一条接着走', async () => {
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({ render: () => h(XhSelectRoot, { collection: OPTIONS, virtual: true, defaultValue: ['option-3'] }) })
    app.mount(host)
    document.querySelector<HTMLElement>('[data-scope="select"][data-part="trigger"]')!.click()
    await expect.poll(() => document.activeElement?.getAttribute('data-value') ?? document.activeElement?.getAttribute('value')).toBe('option-3')
    const viewport = document.querySelector<HTMLElement>('[data-scope="select"][data-part="content"] > [data-scope="virtualizer"][data-part="viewport"]')!
    const list = document.querySelector('[data-scope="select"][data-part="list"]')!

    // 滚轮滚走：焦点行离开窗口，焦点歇在列表本体上，滚动位置不被拽回去
    viewport.scrollTop = 20_000
    await expect.poll(() => items().some(item => (item.getAttribute('data-value') ?? item.getAttribute('value')) === 'option-3')).toBe(false)
    await expect.poll(() => document.activeElement === list).toBe(true)
    await frames()
    expect(viewport.scrollTop).toBe(20_000)

    // 方向键从原来那一行接着走：下一条滚回窗口并拿到焦点
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(highlighted).toBe('option-4')
    await expect.poll(() => document.activeElement?.getAttribute('data-value') ?? document.activeElement?.getAttribute('value')).toBe('option-4')
  })

  it('没开 virtual 时照旧铺全部条目', async () => {
    host = document.createElement('div')
    document.body.append(host)
    app = createApp({ render: () => h(XhSelectRoot, { collection: OPTIONS.slice(0, 200), placeholder: '请选择' }) })
    app.mount(host)
    await frames()
    document.querySelector<HTMLElement>('[data-scope="select"][data-part="trigger"]')!.click()
    await expect.poll(() => items().length).toBe(200)
    expect(document.querySelector('[data-scope="virtualizer"]')).toBeNull()
  })
})
