// 穿梭框两侧各接一台虚拟滚动：搜索、搬运之后列表跟着换，回到第一条，方向键照常走。
// 虚拟滚动的条数取自面板给出的可见条目，总在面板渲染之后才跟上，渲染当时对不上是常态。
import type { XhTransferElement } from '../../src/elements/transfer'
import type { XhVirtualizerElement } from '../../src/elements/virtualizer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { defineXhElements } from '../../src/define'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

defineXhElements()

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

let host: XhTransferElement | null = null

afterEach(() => {
  host?.remove()
  host = null
})

type Side = 'source' | 'target'

function viewport(side: Side): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='transfer'][data-part='list'][data-side='${side}'] [data-scope='virtualizer'][data-part='viewport']`)!
}

/** 某一侧此刻落在视口里的各行，自上而下。 */
function shown(side: Side): HTMLElement[] {
  const box = viewport(side).getBoundingClientRect()
  return [...viewport(side).querySelectorAll<HTMLElement>(`[role='option']`)].filter((el) => {
    const rect = el.getBoundingClientRect()
    return rect.height > 0 && rect.bottom > box.top + 1 && rect.top < box.bottom - 1
  })
}

function shownRows(side: Side): string[] {
  return shown(side).map(el => el.textContent?.trim() ?? '')
}

/** 只看开头三行：视口里能露出几行随皮肤的列表高度走。 */
function firstRows(side: Side): string[] {
  return shownRows(side).slice(0, 3)
}

function PANEL(side: Side): string {
  return `
  <div data-xh-part="${side}-panel">
    <input data-xh-part="search" />
    <div data-xh-part="list">
      <xh-virtualizer estimate-size="36" viewport-tab-index="-1" style="display: contents">
        <div data-xh-part="root"><div data-xh-part="viewport"><div data-xh-part="content"></div></div></div>
      </xh-virtualizer>
    </div>
  </div>`
}

/** 两侧各一台虚拟滚动，窗口里的条目由这里铺：条目取自元素的 visibleItems，搜索或搬运之后重铺。 */
async function mount(): Promise<void> {
  const transfer = document.createElement('xh-transfer') as XhTransferElement
  host = transfer
  transfer.innerHTML = `<div data-xh-part="root">${PANEL('source')}<button data-xh-part="to-target-trigger"></button>${PANEL('target')}</div>`
  transfer.collection = ROWS
  transfer.defaultValue = ['v300']
  transfer.searchable = true
  const virtualizer = (side: Side): XhVirtualizerElement => transfer.querySelector<XhVirtualizerElement>(`[data-xh-part='${side}-panel'] xh-virtualizer`)!

  const draw = (side: Side): void => {
    const el = virtualizer(side)
    const items = transfer.visibleItems(side)
    el.querySelector(`[data-xh-part='content']`)!.replaceChildren(...el.virtualItems.map((row) => {
      const shell = document.createElement('div')
      shell.dataset.xhPart = 'item'
      shell.setAttribute('value', String(row.index))
      shell.style.blockSize = '36px'
      const item = document.createElement('div')
      item.dataset.xhPart = 'item'
      item.dataset.xhPartOwner = 'transfer'
      item.setAttribute('value', items[row.index]!.value)
      const text = document.createElement('span')
      text.dataset.xhPart = 'item-text'
      text.textContent = items[row.index]!.label
      item.append(text)
      shell.append(item)
      return shell
    }))
    el.requestUpdate()
    transfer.virtualizers = { source: virtualizer('source').collectionVirtualizer!, target: virtualizer('target').collectionVirtualizer! }
  }
  // 条目换了一批：先让虚拟滚动知道新的条数，算好窗口再铺
  const sync = async (): Promise<void> => {
    for (const side of ['source', 'target'] as const) {
      virtualizer(side).count = transfer.visibleItems(side).length
      await virtualizer(side).updateComplete
      draw(side)
    }
  }
  document.body.append(transfer)
  await transfer.updateComplete
  await sync()
  for (const side of ['source', 'target'] as const)
    virtualizer(side).addEventListener('range-change', () => draw(side))
  transfer.addEventListener('input', () => void sync())
  transfer.addEventListener('value-change', () => void sync())
}

describe('虚拟滚动的穿梭框', () => {
  it('滚到中间再搜索、再删掉：列表换成匹配的那批，都回到第一条', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    viewport('source').scrollTop = 3000
    await vi.waitFor(() => expect(shownRows('source')).toContain('行 88'))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('9')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 9', '行 19', '行 29']))
    viewport('source').scrollTop = 600
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 9'))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
  })

  it('搜到一条都没有、再删回来：列表照常回来', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('无')
    await vi.waitFor(() => expect(document.querySelectorAll(`[data-scope='transfer'][data-part='list'][data-side='source'] [role='option']`)).toHaveLength(0))
    await userEvent.keyboard('{Backspace}')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
  })

  it('勾一条搬过去：两侧都换成新的那批', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(shown('source')[1]!)
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='to-target-trigger']`)!)
    // 点击前测试工具可能先把这一行滚到顶，开头是哪一条不作数，只看行 2 走了、后面的接上来
    await vi.waitFor(() => expect(shownRows('source')).not.toContain('行 2'))
    expect(shownRows('source')).toEqual(expect.arrayContaining(['行 3', '行 4', '行 5']))
    await vi.waitFor(() => expect(shownRows('target')).toEqual(['行 2', '行 300']))
  })

  it('搜索之后方向键按匹配的那批走，End 落到最后一条匹配', async () => {
    await mount()
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 1', '行 2', '行 3']))
    await userEvent.click(document.querySelector(`[data-scope='transfer'][data-part='search']`)!)
    await userEvent.keyboard('9')
    await vi.waitFor(() => expect(firstRows('source')).toEqual(['行 9', '行 19', '行 29']))
    await userEvent.click(shown('source')[0]!)
    await userEvent.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('行 19'))
    await userEvent.keyboard('{End}')
    await vi.waitFor(() => expect(document.activeElement?.textContent?.trim()).toBe('行 299'))
    expect(shownRows('source')).toContain('行 299')
  })
})
