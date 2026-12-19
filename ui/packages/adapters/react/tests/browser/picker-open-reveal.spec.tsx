// 选择器打开时露出锚点条目（React）：已选了排在后面的一条，或用上方向键打开落到末条，列表都把它滚进视野。
// 焦点域落焦时不滚动，免得带着整个页面跑；所以列表自己滚，页面不动。只有真实布局量得出来。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhCascaderRoot, XhComboboxRoot, XhSelectRoot, XhTreeSelectRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ROWS = Array.from({ length: 300 }, (_, index) => ({ value: `v${index + 1}`, label: `行 ${index + 1}` }))

// 两层都长到要滚
const NESTED = Array.from({ length: 40 }, (_, p) => ({
  value: `p${p + 1}`,
  label: `省 ${p + 1}`,
  children: Array.from({ length: 40 }, (_, c) => ({ value: `p${p + 1}c${c + 1}`, label: `市 ${p + 1}-${c + 1}` })),
}))

type Scope = 'select' | 'combobox' | 'tree-select' | 'cascader'

let root: Root | null = null
let host: HTMLElement | null = null

afterEach(() => {
  root?.unmount()
  host?.remove()
  root = null
  host = null
})

function trigger(scope: Scope): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='${scope}'][data-part='trigger']`)!
}

/** 浮层里完整落在自己那层滚动面视野内的各行文字；几列各算各的。 */
function shownRows(scope: Scope): string[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-scope='${scope}'][data-part='content'] [role='option'], [data-scope='${scope}'][data-part='content'] [role='treeitem']`)]
    .filter((el) => {
      const rect = el.getBoundingClientRect()
      const box = el.closest<HTMLElement>(`[data-part='list'], [data-part='column'], [data-part='tree'], [data-part='content']`)!.getBoundingClientRect()
      return rect.height > 0 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1
    })
    .map(el => el.textContent?.trim() ?? '')
}

async function render(scope: Scope, node: ReactNode): Promise<void> {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  root.render(node)
  await vi.waitFor(() => expect(trigger(scope)).not.toBeNull())
}

function mount(scope: Scope, value?: string): Promise<void> {
  const nodes: Record<Scope, ReactNode> = {
    'select': <XhSelectRoot label="行" collection={ROWS} defaultValue={value} />,
    'combobox': <XhComboboxRoot label="行" collection={ROWS} defaultValue={value} />,
    'tree-select': <XhTreeSelectRoot label="行" collection={ROWS} defaultValue={value} />,
    'cascader': <XhCascaderRoot label="行" collection={ROWS} defaultValue={value ? [value] : undefined} />,
  }
  return render(scope, nodes[scope])
}

function mountNested(): Promise<void> {
  return render('cascader', <XhCascaderRoot label="地区" collection={NESTED} defaultValue={['p30', 'p30c25']} />)
}

describe('选择器打开时露出锚点条目（React）', () => {
  it.each(['select', 'combobox', 'tree-select', 'cascader'] as const)('%s 已选了第 150 行：点开就看得见它，页面不滚', async (scope) => {
    await mount(scope, 'v150')
    await userEvent.click(trigger(scope))
    await vi.waitFor(() => expect(shownRows(scope)).toContain('行 150'))
    expect(window.scrollY).toBe(0)
  })

  it('打开之后滚到哪儿归用户：收起再打开才重新露出已选的那一条', async () => {
    await mount('select', 'v150')
    await userEvent.click(trigger('select'))
    await vi.waitFor(() => expect(shownRows('select')).toContain('行 150'))
    const list = document.querySelector<HTMLElement>(`[data-scope='select'][data-part='list']`)!
    list.scrollTop = 0
    // 窗口尺寸变化会重新定位，不再拽回已选的那一条
    window.dispatchEvent(new Event('resize'))
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(shownRows('select')).toContain('行 1')

    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(trigger('select').getAttribute('aria-expanded')).toBe('false'))
    await userEvent.click(trigger('select'))
    await vi.waitFor(() => expect(shownRows('select')).toContain('行 150'))
  })

  it('上方向键打开落到末条：焦点在它身上，也看得见它', async () => {
    await mount('select')
    trigger('select').focus()
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows('select')).toContain('行 300'))
    expect(document.activeElement?.textContent?.trim()).toBe('行 300')
  })

  it('级联选择的每一列都露出已选路径上的那一条', async () => {
    await mountNested()
    await userEvent.click(trigger('cascader'))
    await vi.waitFor(() => expect(shownRows('cascader')).toEqual(expect.arrayContaining(['省 30', '市 30-25'])))
  })
})
