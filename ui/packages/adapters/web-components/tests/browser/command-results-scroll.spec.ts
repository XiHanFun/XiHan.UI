// 命令面板的列表滚下去之后再打字：回到第一条匹配，不停在上一批滚到的位置。
// 滚动位置只有真实布局量得出来：列表没有结果时整个藏起，重新露面时浏览器会恢复藏起前滚到的位置。
import type { XhCommandElement } from '../../src/elements/command'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

let host: XhCommandElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

/** 列表的滚动面。 */
function scroller(): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='command'][data-part='list']`)!
}

function input(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`[data-scope='command'][data-part='input']`)!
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

/** remote 时由宿主检索：先清空旧结果，过一会儿再给新的。 */
async function mount(remote: boolean): Promise<void> {
  host = document.createElement('xh-command') as XhCommandElement
  host.collection = ROWS
  host.filter = !remote
  host.defaultOpen = true
  if (remote) {
    host.addEventListener('input-value-change', (event) => {
      const { inputValue } = (event as CustomEvent<{ inputValue: string }>).detail
      host!.collection = []
      setTimeout(() => {
        host!.collection = ROWS.filter(row => row.label.includes(inputValue))
      }, 200)
    })
  }
  document.body.append(host)
  await vi.waitFor(() => expect(shownRows()[0]).toBe('行 1'))
}

describe('命令面板换检索串', () => {
  it('滚到中间再打字、再删掉，都回到第一条', async () => {
    await mount(false)
    await userEvent.click(input())
    await scrollToMiddle()
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 10', '行 11']))
    await scrollToMiddle()
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 2', '行 3']))
  })

  it('宿主先清空旧结果、再给新结果：新结果从第一条看起', async () => {
    await mount(true)
    await userEvent.click(input())
    await scrollToMiddle()
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows()).toEqual([]))
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 10', '行 11']))
  })
})
