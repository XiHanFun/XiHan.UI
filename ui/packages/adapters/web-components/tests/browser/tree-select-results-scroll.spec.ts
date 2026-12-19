// 树选择的列表滚下去之后再打字：回到第一条匹配，不停在上一批滚到的位置。
// 滚动位置只有真实布局量得出来：行变少时浏览器会按自己的规矩挪滚动量。
import type { XhTreeSelectElement } from '../../src/elements/tree-select'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

let host: XhTreeSelectElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

/** 列表的滚动面。 */
function scroller(): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='tree-select'][data-part='tree']`)!
}

function input(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`[data-scope='tree-select'][data-part='input']`)!
}

/** 此刻落在滚动面里的各行文字，自上而下。 */
function shownRows(): string[] {
  const box = scroller().getBoundingClientRect()
  return [...scroller().querySelectorAll<HTMLElement>(`[role='option'], [role='treeitem']`)]
    .map(el => ({ text: el.textContent?.trim() ?? '', rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.height > 0 && rect.bottom > box.top + 1 && rect.top < box.bottom - 1)
    .map(({ text }) => text)
}

/** 滚到列表中段，等第一行离开视野。 */
async function scrollToMiddle(): Promise<void> {
  scroller().scrollTop = scroller().scrollHeight / 2
  await vi.waitFor(() => expect(shownRows()).not.toContain('行 1'))
}

async function mount(): Promise<void> {
  host = document.createElement('xh-tree-select') as XhTreeSelectElement
  host.label = '目录'
  host.collection = ROWS
  host.searchable = true
  host.defaultValue = 'v150'
  document.body.append(host)
  await host.updateComplete
}

describe('树选择换检索词', () => {
  it('已选了靠后的一行：滚到中间再打字、再删掉，都回到第一行；下方向键仍落到已选的那一行', async () => {
    await mount()
    await userEvent.click(document.querySelector(`[data-scope='tree-select'][data-part='trigger']`)!)
    await vi.waitFor(() => expect(shownRows().length).toBeGreaterThan(0))
    await userEvent.click(input())
    await scrollToMiddle()
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 10', '行 11']))
    await scrollToMiddle()
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(shownRows()).toContain('行 150'))
    expect(document.activeElement?.textContent?.trim()).toBe('行 150')
  })
})
