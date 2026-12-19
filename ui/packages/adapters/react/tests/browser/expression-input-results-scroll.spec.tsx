// 表达式输入的补全列表滚下去之后再打字（React）：回到第一条匹配，不停在上一批滚到的位置。
// 滚动位置只有真实布局量得出来：条目变少时浏览器会按自己的规矩挪滚动量。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhExpressionInputRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const COMPLETIONS = Array.from({ length: 300 }, (_, index) => ({ label: `row${index + 1}`, kind: 'variable' as const }))

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
  host = null
})

/** 补全列表：它自己就是滚动面。 */
function scroller(): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='expression-input'][data-part='content']`)!
}

function input(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`[data-scope='expression-input'][data-part='input']`)!
}

/** 此刻落在滚动面里的各行文字，自上而下。 */
function shownRows(): string[] {
  const box = scroller().getBoundingClientRect()
  return [...scroller().querySelectorAll<HTMLElement>(`[data-part='item-text']`)]
    .map(el => ({ text: el.textContent?.trim() ?? '', rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.height > 0 && rect.bottom > box.top + 1 && rect.top < box.bottom - 1)
    .map(({ text }) => text)
}

function render(node: ReactNode): void {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  root.render(node)
}

async function mount(): Promise<void> {
  render(<XhExpressionInputRoot label="条件" completions={COMPLETIONS} />)
  await vi.waitFor(() => expect(input()).not.toBeNull())
}

describe('表达式输入换名字（React）', () => {
  it('滚到中间再打字、再删掉，都回到第一条', async () => {
    await mount()
    await userEvent.click(input())
    await userEvent.keyboard('row')
    await vi.waitFor(() => expect(shownRows()[0]).toBe('row1'))
    scroller().scrollTop = scroller().scrollHeight / 2
    await vi.waitFor(() => expect(shownRows()).not.toContain('row1'))
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['row1', 'row10', 'row11']))
    scroller().scrollTop = scroller().scrollHeight / 2
    await vi.waitFor(() => expect(shownRows()).not.toContain('row1'))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownRows().slice(0, 3)).toEqual(['row1', 'row2', 'row3']))
  })

  it('高亮的那条筛完还在：留在视野里，回车接受的就是它', async () => {
    await mount()
    await userEvent.click(input())
    await userEvent.keyboard('row')
    await vi.waitFor(() => expect(shownRows()[0]).toBe('row1'))
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows()).toContain('row300'))
    await userEvent.keyboard('3')
    await vi.waitFor(() => expect(shownRows()).toEqual(expect.arrayContaining(['row39', 'row300'])))
    await userEvent.keyboard('{Enter}')
    await vi.waitFor(() => expect(input().value).toBe('row300'))
  })
})
