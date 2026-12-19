// 长菜单打开时从哪里看起（React）：落焦的那一条总看得见，没有落焦条目就从头看起，不停在上次滚到的位置。
// 焦点域落焦时不滚动，免得带着整个页面跑；所以菜单自己滚，页面不动。只有真实布局量得出来。
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { XhContextMenuRoot, XhMenubarRoot, XhMenuRoot } from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

const ITEMS = Array.from({ length: 120 }, (_, index) => ({ value: `v${index + 1}`, label: `项 ${index + 1}` }))

type Scope = 'menu' | 'menubar' | 'context-menu'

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

function content(scope: Scope): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='${scope}'][data-part='content']`)!
}

/** 菜单里完整落在视野内的各条文字，自上而下。 */
function shownRows(scope: Scope): string[] {
  const box = content(scope).getBoundingClientRect()
  return [...content(scope).querySelectorAll<HTMLElement>(`[role='menuitem']`)]
    .map(el => ({ text: el.textContent?.trim() ?? '', rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.height > 0 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1)
    .map(({ text }) => text)
}

async function closeMenu(scope: Scope): Promise<void> {
  await userEvent.keyboard('{Escape}')
  await vi.waitFor(() => expect(content(scope).getBoundingClientRect().height).toBe(0))
}

async function mount(scope: Scope): Promise<void> {
  const nodes: Record<Scope, ReactNode> = {
    'menu': <XhMenuRoot label="操作" collection={ITEMS} />,
    'menubar': <XhMenubarRoot collection={[{ value: 'file', label: '文件', items: ITEMS }]} />,
    'context-menu': <XhContextMenuRoot collection={ITEMS} trigger="在这里点右键" />,
  }
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  root.render(nodes[scope])
  await vi.waitFor(() => expect(trigger(scope)).not.toBeNull())
}

describe('长菜单打开时从哪里看起（React）', () => {
  it.each(['menu', 'menubar'] as const)('%s 用上方向键打开：焦点在末条，也看得见它，页面不滚', async (scope) => {
    await mount(scope)
    trigger(scope).focus()
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows(scope)).toContain('项 120'))
    expect(document.activeElement?.textContent?.trim()).toBe('项 120')
    expect(window.scrollY).toBe(0)
  })

  it.each(['menu', 'menubar'] as const)('%s 滚到末尾收起，再用下方向键打开：回到第一条', async (scope) => {
    await mount(scope)
    trigger(scope).focus()
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows(scope)).toContain('项 120'))
    await closeMenu(scope)
    await userEvent.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(shownRows(scope)[0]).toBe('项 1'))
    expect(document.activeElement?.textContent?.trim()).toBe('项 1')
  })

  it('右键菜单滚到末尾收起，再点右键打开：没有落焦的条目，从头看起', async () => {
    await mount('context-menu')
    await userEvent.click(trigger('context-menu'), { button: 'right' })
    await vi.waitFor(() => expect(shownRows('context-menu')[0]).toBe('项 1'))
    await userEvent.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(shownRows('context-menu')).toContain('项 120'))
    await closeMenu('context-menu')
    await userEvent.click(trigger('context-menu'), { button: 'right' })
    await vi.waitFor(() => expect(shownRows('context-menu')[0]).toBe('项 1'))
  })
})
