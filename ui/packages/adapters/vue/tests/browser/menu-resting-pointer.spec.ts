import type { App } from 'vue'
// 鼠标停在菜单上、改用方向键走：菜单滚动后指针下换了一条，浏览器会替停着的鼠标补发 pointerenter。
// 真实滚动与补发的事件 jsdom 里没有，只能在浏览器里核对。
import { afterEach, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, h } from 'vue'
import { XhMenuRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let app: App | null = null

afterEach(() => {
  app?.unmount()
  app = null
  document.body.innerHTML = ''
})

const COUNT = 30

/** 打开一张只露出几条、其余要滚动才看得到的菜单，鼠标停在中央。第 8 条起带子菜单。 */
async function openWithPointerInside(withSubmenus: boolean): Promise<HTMLElement> {
  const collection = Array.from({ length: COUNT }, (_, index) => ({
    value: `v${index + 1}`,
    label: `第 ${index + 1} 条`,
    ...(withSubmenus && index >= 7 ? { children: [{ value: `c${index + 1}`, label: '子项' }] } : {}),
  }))
  const host = document.body.appendChild(document.createElement('div'))
  app = createApp({ render: () => h(XhMenuRoot, { collection }, { trigger: () => '菜单' }) })
  app.mount(host)
  await userEvent.click(host.querySelector('[data-part="trigger"]')!)
  const content = document.querySelector<HTMLElement>('[data-scope="menu"][data-part="content"]')!
  content.style.maxBlockSize = '200px'
  content.style.overflow = 'auto'
  await expect.poll(() => content.getAnimations().length).toBe(0)
  await userEvent.hover(content)
  await expect.poll(focusedIndex).toBeGreaterThan(0)
  return content
}

/** 焦点在第几条上；不在条目上为 0 */
function focusedIndex(): number {
  return Number(/第 (\d+) 条/.exec(document.activeElement?.textContent ?? '')?.[1] ?? 0)
}

/** 等两帧：滚动后浏览器在随后的帧里才补发指针事件 */
async function settle(): Promise<void> {
  for (let i = 0; i < 2; i++)
    await new Promise(resolve => requestAnimationFrame(resolve))
  await new Promise(resolve => setTimeout(resolve, 80))
}

it('鼠标停在菜单上时方向键一路往下，焦点不被指针下的条目抢回；鼠标真的动了才跟过去', async () => {
  const content = await openWithPointerInside(false)
  const start = focusedIndex()
  for (let step = 1; step <= 12; step++) {
    await userEvent.keyboard('{ArrowDown}')
    await settle()
    expect(focusedIndex()).toBe(start + step)
  }
  expect(content.scrollTop).toBeGreaterThan(0)

  const rect = content.getBoundingClientRect()
  await userEvent.hover(content, { position: { x: rect.width / 2 + 3, y: rect.height / 2 } })
  await expect.poll(focusedIndex).toBeLessThan(start + 12)
})

it('子菜单入口滚到停着的鼠标下面：不自己弹开，也不抢焦点', async () => {
  await openWithPointerInside(true)
  const start = focusedIndex()
  for (let step = 1; step <= 12; step++) {
    await userEvent.keyboard('{ArrowDown}')
    await settle()
  }
  // 超过悬停打开的延时再看
  await new Promise(resolve => setTimeout(resolve, 400))
  expect(document.querySelectorAll('[data-scope="menu"][data-part="content"][data-state="open"]')).toHaveLength(1)
  expect(focusedIndex()).toBe(start + 12)
})
