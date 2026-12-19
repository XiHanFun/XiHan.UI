// 虚拟化的组合框滚下去之后再打字：列表回到第一条匹配，不停在上一批候选滚到的位置。
// 滚动位置只有真实布局量得出来：候选变少时浏览器会把滚动量夹到新的末端。
import type { VirtualizerItemState } from '@xihan-ui/headless'
import type { XhComboboxElement } from '../../src/elements/combobox'
import type { XhVirtualizerElement } from '../../src/elements/virtualizer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

const CITIES = Array.from({ length: 1000 }, (_, index) => ({ value: `city-${index + 1}`, label: `城市 ${index + 1}` }))

let host: HTMLElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

function viewport(): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='virtualizer'][data-part='viewport']`)!
}

/** 此刻落在视口里的候选文字，自上而下。 */
function shownItems(): string[] {
  const box = viewport().getBoundingClientRect()
  return [...viewport().querySelectorAll<HTMLElement>(`[role='option']`)]
    .map(el => ({ text: el.textContent?.trim() ?? '', rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.bottom > box.top + 1 && rect.top < box.bottom - 1)
    .sort((a, b) => a.rect.top - b.rect.top)
    .map(({ text }) => text)
}

/** 宿主按输入串筛候选，并按虚拟器给的窗口铺节点。 */
async function mount(): Promise<HTMLInputElement> {
  host = document.createElement('div')
  host.innerHTML = `
    <xh-combobox open-on-click>
      <div data-xh-part="root">
        <div data-xh-part="control"><input data-xh-part="input"></div>
        <div data-xh-part="positioner"><div data-xh-part="content" style="overflow: visible; max-block-size: none">
          <xh-virtualizer count="1000" estimate-size="36" viewport-tab-index="-1">
            <div data-xh-part="root"><div data-xh-part="viewport" style="block-size: 240px"><div data-xh-part="content"></div></div></div>
          </xh-virtualizer>
        </div></div>
      </div>
    </xh-combobox>`
  const combobox = host.querySelector<XhComboboxElement>('xh-combobox')!
  const virtualizer = host.querySelector<XhVirtualizerElement>('xh-virtualizer')!
  const content = virtualizer.querySelector<HTMLElement>('[data-xh-part="content"]')!
  let filtered = CITIES
  const render = (items: readonly VirtualizerItemState[]): void => {
    content.replaceChildren(...items.map((item) => {
      const shell = document.createElement('div')
      shell.dataset.xhPart = 'item'
      shell.setAttribute('value', String(item.index))
      shell.style.blockSize = '36px'
      const option = document.createElement('div')
      option.dataset.xhPart = 'item'
      option.dataset.xhPartOwner = 'combobox'
      option.setAttribute('value', filtered[item.index]!.value)
      option.textContent = filtered[item.index]!.label
      shell.append(option)
      return shell
    }))
    virtualizer.requestUpdate()
    combobox.virtualizer = virtualizer.collectionVirtualizer ?? undefined
    combobox.requestUpdate()
  }
  document.body.append(host)
  combobox.collection = filtered
  virtualizer.addEventListener('range-change', event => render((event as CustomEvent<{ virtualItems: readonly VirtualizerItemState[] }>).detail.virtualItems))
  combobox.addEventListener('input-value-change', async (event) => {
    const { inputValue } = (event as CustomEvent<{ inputValue: string }>).detail
    filtered = CITIES.filter(city => city.label.includes(inputValue))
    combobox.collection = filtered
    virtualizer.count = filtered.length
    await virtualizer.updateComplete
    render(virtualizer.virtualItems)
  })
  await virtualizer.updateComplete
  render(virtualizer.virtualItems)
  await combobox.updateComplete
  return host.querySelector<HTMLInputElement>(`[data-scope='combobox'][data-part='input']`)!
}

describe('虚拟化的组合框筛选', () => {
  it('滚到中间再打字、再删掉，都回到第一条', async () => {
    const input = await mount()
    await userEvent.click(input)
    await vi.waitFor(() => expect(shownItems()[0]).toBe('城市 1'))
    viewport().scrollTop = 18000
    await vi.waitFor(() => expect(shownItems()[0]).toBe('城市 501'))
    await userEvent.keyboard('7')
    await vi.waitFor(() => expect(shownItems().slice(0, 3)).toEqual(['城市 7', '城市 17', '城市 27']))
    viewport().scrollTop = 3600
    await vi.waitFor(() => expect(shownItems()[0]).toBe('城市 557'))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownItems().slice(0, 3)).toEqual(['城市 1', '城市 2', '城市 3']))
  })
})
