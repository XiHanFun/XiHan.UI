// 提及的列表滚下去之后再打字（React）：回到第一条匹配，不停在上一批滚到的位置。
// 滚动位置只有真实布局量得出来：候选变少时浏览器会按自己的规矩挪滚动量。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhMentionRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
  host = null
})

/** 列表的滚动面。 */
function scroller(): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='mention'][data-part='content']`)!
}

function input(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`[data-scope='mention'][data-part='input']`)!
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

function render(node: ReactNode): void {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  root.render(node)
}

/** 宿主按查询串筛候选。 */
function Host(): ReactNode {
  const [query, setQuery] = useState('')
  return <XhMentionRoot label="正文" collection={ROWS.filter(row => row.label.includes(query))} onQueryChange={details => setQuery(details.query ?? '')} />
}

async function mount(): Promise<void> {
  render(<Host />)
  await vi.waitFor(() => expect(input()).not.toBeNull())
}

describe('提及换查询串（React）', () => {
  it('滚到中间再打字、再删掉，都回到第一条', async () => {
    await mount()
    await userEvent.click(input())
    await userEvent.keyboard('@')
    await vi.waitFor(() => expect(shownRows()[0]).toBe('行 1'))
    await scrollToMiddle()
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 10', '行 11']))
    await scrollToMiddle()
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['行 1', '行 2', '行 3']))
  })

  it('高亮的那条筛完还在：留在视野里，回车插入的就是它', async () => {
    await mount()
    await userEvent.click(input())
    await userEvent.keyboard('@')
    await vi.waitFor(() => expect(shownRows()[0]).toBe('行 1'))
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows()).toContain('行 300'))
    await userEvent.keyboard('3')
    await vi.waitFor(() => expect(shownRows()).toEqual(expect.arrayContaining(['行 293', '行 300'])))
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(input().value.trim()).toBe('@行 300'))
  })
})
