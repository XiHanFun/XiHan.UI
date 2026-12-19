import type { CollectionVirtualizer } from '@xihan-ui/headless'
import type { Root } from 'react-dom/client'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  XhListboxContent,
  XhListboxItem,
  XhListboxItemIndicator,
  XhListboxItemText,
  XhListboxRoot,
  XhTransferList,
  XhTransferRoot,
  XhTransferSourcePanel,
  XhTreeSelectContent,
  XhTreeSelectControl,
  XhTreeSelectItem,
  XhTreeSelectPositioner,
  XhTreeSelectRoot,
  XhTreeSelectTree,
  XhTreeSelectTrigger,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const collection = Array.from({ length: 1000 }, (_, index) => ({ value: `item-${index + 1}`, label: `条目 ${index + 1}` }))
let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
afterEach(() => {
  act(() => root?.unmount())
  root = null
  host?.remove()
  host = null
  vi.unstubAllGlobals()
})

describe('collectionVirtualizer 正式接线', () => {
  it('react 只挂窗口条目，End 仍把焦点交给完整集合末项', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    await act(async () => root!.render(
      <XhVirtualizerRoot count={collection.length} estimateSize={36} overscan={0} viewportTabIndex={-1}>
        {({ virtualItems, collectionVirtualizer }) => (
          <XhListboxRoot collection={collection} virtualizer={collectionVirtualizer}>
            <XhListboxContent style={{ overflow: 'visible', maxBlockSize: 'none' }}>
              <XhVirtualizerViewport style={{ blockSize: 144 }}>
                <XhVirtualizerContent>
                  {virtualItems.map(item => (
                    <XhVirtualizerItem key={item.key} value={item.index} style={{ blockSize: 36 }}>
                      <XhListboxItem value={collection[item.index]!.value}>
                        <XhListboxItemText>{collection[item.index]!.label}</XhListboxItemText>
                        <XhListboxItemIndicator />
                      </XhListboxItem>
                    </XhVirtualizerItem>
                  ))}
                </XhVirtualizerContent>
              </XhVirtualizerViewport>
            </XhListboxContent>
          </XhListboxRoot>
        )}
      </XhVirtualizerRoot>,
    ))

    const options = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-scope="listbox"][data-part="item"]')]
    await expect.poll(() => options().length).toBeGreaterThan(0)
    expect(options().length).toBeLessThan(20)
    const content = document.querySelector<HTMLElement>('[data-scope="listbox"][data-part="content"]')!
    act(() => content.focus())
    await expect.poll(() => document.activeElement?.getAttribute('data-value')).toBe('item-1')
    await act(async () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })))
    await expect.poll(() => document.activeElement?.getAttribute('data-value')).toBe('item-1000')
    expect((document.activeElement as HTMLElement).getAttribute('aria-posinset')).toBe('1000')
    expect(options().length).toBeLessThan(20)
  })

  it('tree-select 只挂窗口里的行，End 跨完整可见行把焦点交给末行，自绘条接管视口', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    await act(async () => root!.render(
      <XhVirtualizerRoot count={collection.length} estimateSize={36} overscan={0} viewportTabIndex={-1}>
        {({ virtualItems, collectionVirtualizer }) => (
          <XhTreeSelectRoot collection={collection} virtualizer={collectionVirtualizer} defaultOpen>
            <XhTreeSelectControl><XhTreeSelectTrigger>选择</XhTreeSelectTrigger></XhTreeSelectControl>
            <XhTreeSelectPositioner>
              <XhTreeSelectContent>
                <XhTreeSelectTree style={{ overflow: 'visible', maxBlockSize: 'none' }}>
                  <XhVirtualizerViewport style={{ blockSize: 144 }}>
                    <XhVirtualizerContent>
                      {virtualItems.map(item => (
                        <XhVirtualizerItem key={item.key} value={item.index} style={{ blockSize: 36 }}>
                          <XhTreeSelectItem value={collection[item.index]!.value}>{collection[item.index]!.label}</XhTreeSelectItem>
                        </XhVirtualizerItem>
                      ))}
                    </XhVirtualizerContent>
                  </XhVirtualizerViewport>
                </XhTreeSelectTree>
              </XhTreeSelectContent>
            </XhTreeSelectPositioner>
          </XhTreeSelectRoot>
        )}
      </XhVirtualizerRoot>,
    ))

    const rows = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-scope="tree-select"][data-part="item"]')]
    await expect.poll(() => rows().length).toBeGreaterThan(0)
    expect(rows().length).toBeLessThan(20)
    const tree = document.querySelector<HTMLElement>('[data-scope="tree-select"][data-part="tree"]')!
    act(() => tree.focus())
    await act(async () => tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })))
    await expect.poll(() => document.activeElement?.getAttribute('data-value')).toBe('item-1000')
    expect((document.activeElement as HTMLElement).getAttribute('aria-posinset')).toBe('1000')
    expect(rows().length).toBeLessThan(20)
    const viewport = document.querySelector<HTMLElement>('[data-scope="virtualizer"][data-part="viewport"]')!
    expect(viewport.scrollTop).toBeGreaterThan(0)
    await expect.poll(() => viewport.hasAttribute('data-xh-scrollbar')).toBe(true)

    // 滚轮滚走末行：焦点歇在树本体上，滚动位置不被拽回去；方向键从末行接着走
    viewport.scrollTop = 0
    await expect.poll(() => rows().some(row => row.getAttribute('data-value') === 'item-1')).toBe(true)
    await expect.poll(() => document.activeElement === tree).toBe(true)
    expect(viewport.scrollTop).toBe(0)
    await userEvent.keyboard('{ArrowUp}')
    await expect.poll(() => document.activeElement?.getAttribute('data-value')).toBe('item-999')
  })

  it('transfer 自绘滚动条接管每侧 virtualizer viewport', async () => {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    let viewport: HTMLDivElement | null = null
    const bridge: CollectionVirtualizer = {
      count: 1,
      scrollToIndex: () => {},
      focusIndex: () => {},
      getRenderedItemRoots: () => [],
      getViewportElement: () => viewport,
    }
    await act(async () => root!.render(
      <>
        <div ref={(node) => { viewport = node }} style={{ blockSize: 100, overflow: 'auto' }}>
          <div style={{ blockSize: 1000 }} />
        </div>
        <XhTransferRoot collection={[{ value: 'one', label: '一' }]} virtualizers={{ source: bridge }}>
          <XhTransferSourcePanel><XhTransferList /></XhTransferSourcePanel>
        </XhTransferRoot>
      </>,
    ))
    await expect.poll(() => viewport?.hasAttribute('data-xh-scrollbar')).toBe(true)
    expect(getComputedStyle(viewport!).scrollbarWidth).toBe('none')
  })
})
