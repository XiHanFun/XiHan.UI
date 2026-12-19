// 穿梭框一侧的列表滚下去之后再搜索（React）：这一侧回到第一条匹配，另一侧不动。
// 滚动位置只有真实布局量得出来：条目变少时浏览器会按自己的规矩挪滚动量。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhTransferRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

// 后一半放在目标侧：两侧都长到要滚
const MOVED = ROWS.slice(150).map(row => row.value)

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
  host = null
})

type Side = 'source' | 'target'

/** 某一侧的列表：它自己就是滚动面。 */
function list(side: Side): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='transfer'][data-part='list'][data-side='${side}']`)!
}

/** 某一侧此刻落在滚动面里的各行文字，自上而下。 */
function shownRows(side: Side): string[] {
  const box = list(side).getBoundingClientRect()
  return [...list(side).querySelectorAll<HTMLElement>(`[role='option']`)]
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
  render(<XhTransferRoot collection={ROWS} defaultValue={MOVED} searchable />)
  await vi.waitFor(() => expect(list('source')).not.toBeNull())
}

describe('穿梭框换检索词（React）', () => {
  it('两侧都滚到中间，在来源侧打字、再删掉：来源侧回到第一条，目标侧不动', async () => {
    await mount()
    await vi.waitFor(() => expect(shownRows('source')[0]).toBe('行 1'))
    for (const side of ['source', 'target'] as const)
      list(side).scrollTop = list(side).scrollHeight / 2
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 1'))
    const target = list('target').scrollTop

    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('1')
    await vi.waitFor(() => expect(shownRows('source').slice(0, 3)).toEqual(['行 1', '行 10', '行 11']))
    list('source').scrollTop = list('source').scrollHeight / 2
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 1'))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(shownRows('source').slice(0, 3)).toEqual(['行 1', '行 2', '行 3']))
    expect(list('target').scrollTop).toBe(target)
  })
})
