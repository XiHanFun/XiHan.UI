// 虚拟化的组合框滚下去之后再打字（React）：列表回到第一条匹配，不停在上一批候选滚到的位置。
// 滚动位置只有真实布局量得出来：候选变少时浏览器会把滚动量夹到新的末端。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  XhComboboxContent,
  XhComboboxControl,
  XhComboboxInput,
  XhComboboxItem,
  XhComboboxPositioner,
  XhComboboxRoot,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const CITIES = Array.from({ length: 1000 }, (_, index) => ({ value: `city-${index + 1}`, label: `城市 ${index + 1}` }))

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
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

/** 宿主按输入串筛候选。 */
function Host(): ReactNode {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => CITIES.filter(city => city.label.includes(query)), [query])
  return (
    <XhVirtualizerRoot count={filtered.length} estimateSize={36} viewportTabIndex={-1}>
      {({ virtualItems, collectionVirtualizer }) => (
        <XhComboboxRoot collection={filtered} virtualizer={collectionVirtualizer} inputValue={query} onInputValueChange={details => setQuery(details.inputValue)} openOnClick>
          <XhComboboxControl><XhComboboxInput /></XhComboboxControl>
          <XhComboboxPositioner>
            <XhComboboxContent style={{ overflow: 'visible', maxBlockSize: 'none' }}>
              <XhVirtualizerViewport style={{ blockSize: 240 }}>
                <XhVirtualizerContent>
                  {virtualItems.map(item => (
                    <XhVirtualizerItem key={item.key} value={item.index} style={{ blockSize: 36 }}>
                      <XhComboboxItem value={filtered[item.index]!.value}>{filtered[item.index]!.label}</XhComboboxItem>
                    </XhVirtualizerItem>
                  ))}
                </XhVirtualizerContent>
              </XhVirtualizerViewport>
            </XhComboboxContent>
          </XhComboboxPositioner>
        </XhComboboxRoot>
      )}
    </XhVirtualizerRoot>
  )
}

describe('虚拟化的组合框筛选（React）', () => {
  it('滚到中间再打字、再删掉，都回到第一条', async () => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    root.render(<Host />)
    const input = await vi.waitFor(() => {
      const el = document.querySelector<HTMLInputElement>(`[data-scope='combobox'][data-part='input']`)
      expect(el).not.toBeNull()
      return el!
    })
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
